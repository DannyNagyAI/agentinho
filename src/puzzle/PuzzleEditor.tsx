import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { PEN_COLORS } from '../blockly/colors';
import { programToState, stateToProgram } from '../blockly/generator';
import type { ToolboxBlock, WorkspaceState } from '../blockly/types';
import type { Command, Program } from '../engine/commands';
import { sound } from '../fun/sound';
import { load, save } from '../lib/storage';
import { count, ensureIds, find, getList, insert, isInside, move, newId, nudge, remove, ROOT, update, type Place } from './tree';

export interface PuzzleEditorHandle {
  /** Lyser upp biten som körs just nu (null = ingen). */
  highlight(id: string | null): void;
  /** Låser programmet under uppspelning. */
  setLocked(locked: boolean): void;
}

interface Props {
  toolbox: ToolboxBlock[];
  initialState: WorkspaceState;
  onChange: (state: WorkspaceState) => void;
  label: string;
  /** Visa tipset "Tryck på talet" – bara när eleven faktiskt behöver ändra ett tal. */
  valueHint?: boolean;
  /** Bitar som är nya på den här nivån: de hamnar först i lådan med en "Ny!"-etikett. */
  newPieces?: ToolboxBlock[];
  /** Eleven drar i ett tal (true) eller har släppt (false). Medan man drar ritas bilden om direkt. */
  onScrub?: (active: boolean) => void;
}

/** Hur mycket talet ändras när man drar i det: så här många pixlar per steg, och så här stora steg. */
const SCRUB: Record<string, { px: number; step: number }> = {
  forward: { px: 4, step: 5 },
  turn: { px: 3, step: 1 },
  repeat: { px: 16, step: 1 },
};

interface Scrub {
  id: string;
  key: string;
  op: string;
  x: number;
  start: number;
  last: number;
  min: number;
  max: number;
  base: Program;
  active: boolean;
}

type Kind = 'move' | 'turn' | 'loop' | 'pen';

interface PieceDef {
  kind: Kind;
  icon: string;
  /** Text före talet. */
  text: string;
  /** Text efter talet. */
  unit?: string;
  make: () => Command;
}

const MAX_PIECES = 60;
const VALUE_HINT_KEY = 'hint.valueDone';

function lastValuePiece(program: Program): string | null {
  for (let i = program.length - 1; i >= 0; i--) {
    const c = program[i];
    if (c.op === 'repeat') {
      const inner = lastValuePiece(c.body);
      if (inner) return inner;
    }
    if (valueOf(c) !== null) return c.id ?? null;
  }
  return null;
}

/** Bitarna i lådan. Texterna är korta och konkreta – samma ord som i uppgifterna. */
export const PIECES: Record<ToolboxBlock, PieceDef> = {
  forward: { kind: 'move', icon: '↑', text: 'gå fram', unit: 'steg', make: () => ({ op: 'forward', n: 100 }) },
  turnRight: { kind: 'turn', icon: '↻', text: 'sväng höger', unit: 'grader', make: () => ({ op: 'turn', dir: 'right', deg: 90 }) },
  turnLeft: { kind: 'turn', icon: '↺', text: 'sväng vänster', unit: 'grader', make: () => ({ op: 'turn', dir: 'left', deg: 90 }) },
  repeat: { kind: 'loop', icon: '🔁', text: 'upprepa', unit: 'gånger', make: () => ({ op: 'repeat', n: 4, body: [] }) },
  penUp: { kind: 'pen', icon: '✏️', text: 'penna upp', make: () => ({ op: 'penUp' }) },
  penDown: { kind: 'pen', icon: '✏️', text: 'penna ner', make: () => ({ op: 'penDown' }) },
  color: { kind: 'pen', icon: '🎨', text: 'byt färg', make: () => ({ op: 'color', color: PEN_COLORS[1][1] }) },
};

function defOf(c: Command): PieceDef {
  switch (c.op) {
    case 'forward':
      return PIECES.forward;
    case 'turn':
      return c.dir === 'right' ? PIECES.turnRight : PIECES.turnLeft;
    case 'repeat':
      return PIECES.repeat;
    case 'penUp':
      return PIECES.penUp;
    case 'penDown':
      return PIECES.penDown;
    case 'color':
      return PIECES.color;
  }
}

interface NumberSpec {
  key: 'n' | 'deg';
  min: number;
  max: number;
  step: number;
  chips: number[];
  what: string;
}

function numberSpec(c: Command): NumberSpec | null {
  if (c.op === 'forward') return { key: 'n', min: 1, max: 400, step: 10, chips: [25, 50, 100, 140, 150, 200], what: 'Hur långt ska Sigge gå?' };
  if (c.op === 'turn') return { key: 'deg', min: 0, max: 360, step: 1, chips: [30, 45, 60, 72, 90, 120, 144, 180], what: 'Hur mycket ska Sigge svänga?' };
  if (c.op === 'repeat') return { key: 'n', min: 1, max: 100, step: 1, chips: [2, 3, 4, 5, 6, 8, 10], what: 'Hur många gånger?' };
  return null;
}

function valueOf(c: Command): number | null {
  if (c.op === 'forward' || c.op === 'repeat') return c.n;
  if (c.op === 'turn') return c.deg;
  return null;
}

function colorName(hex: string): string {
  return PEN_COLORS.find(([, h]) => h.toLowerCase() === hex.toLowerCase())?.[0] ?? 'egen färg';
}

/** Hur biten läses upp av skärmläsare, t.ex. "gå fram 100 steg". */
export function describe(c: Command): string {
  const d = defOf(c);
  if (c.op === 'color') return `${d.text}: ${colorName(c.color)}`;
  const v = valueOf(c);
  return v === null ? d.text : `${d.text} ${v} ${d.unit ?? ''}`.trim();
}

type Drag = { from: { op: ToolboxBlock } | { id: string }; x: number; y: number; over: Place | null; overTray: boolean; label: string; kind: Kind };

/** Skrollar bara inuti programrutan – sidan ska aldrig hoppa när man lägger en bit. */
function revealIn(box: HTMLElement | null, el: Element | null | undefined, smooth = false) {
  if (!box || !el) return;
  const b = box.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const pad = 12;
  let d = 0;
  if (r.bottom > b.bottom - pad) d = r.bottom - b.bottom + pad;
  else if (r.top < b.top + pad) d = r.top - b.top - pad;
  if (d) box.scrollBy({ top: d, behavior: smooth ? 'smooth' : 'auto' });
}

function reduceMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/**
 * Pusselredigeraren: stora bitar som släpps på plats. Tryck på en bit i lådan så hamnar den
 * där det lysande hålet är. Bitar kan också dras. Allt går med tangentbord.
 * Programmet är data (Command[]) – inget körs med eval.
 */
export const PuzzleEditor = forwardRef<PuzzleEditorHandle, Props>(function PuzzleEditor({ toolbox, initialState, onChange, label, valueHint = true, newPieces = [], onScrub }, ref) {
  const [program, setProgram] = useState<Program>(() => ensureIds(stateToProgram(initialState)));
  const [past, setPast] = useState<Program[]>([]);
  const [future, setFuture] = useState<Program[]>([]);
  const [active, setActive] = useState<Place>(() => ({ list: ROOT, index: Number.MAX_SAFE_INTEGER }));
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [running, setRunning] = useState<string | null>(null);
  const [dropped, setDropped] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [full, setFull] = useState(false);
  const [hintDone, setHintDone] = useState(() => load<boolean>(VALUE_HINT_KEY, false));
  const openEditor = (id: string | null) => {
    setEditing(id);
    if (id && !hintDone) {
      setHintDone(true);
      save(VALUE_HINT_KEY, true);
    }
  };
  const root = useRef<HTMLDivElement>(null);
  const listBox = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const justDragged = useRef(false);
  const dragging = useRef(false);

  // Webbläsaren måste veta redan när fingret sätts ned att vi kanske vill stoppa skrollningen,
  // därför sitter lyssnaren alltid på redigeraren (inte bara under ett drag).
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const block = (ev: TouchEvent) => {
      if (dragging.current) ev.preventDefault();
    };
    el.addEventListener('touchmove', block, { passive: false });
    return () => el.removeEventListener('touchmove', block);
  }, []);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const onScrubRef = useRef(onScrub);
  onScrubRef.current = onScrub;

  // Dra i ett tal: fingret (eller musen) åt höger gör talet större, åt vänster mindre.
  // Ett vanligt tryck öppnar fortfarande väljaren.
  const scrub = useRef<Scrub | null>(null);
  const justScrubbed = useRef(false);
  const [scrubbing, setScrubbing] = useState<string | null>(null);
  const startScrub = (e: ReactPointerEvent, c: Command, value: number, spec: NumberSpec) => {
    if (locked || e.button > 0) return;
    scrub.current = { id: c.id!, key: spec.key, op: c.op, x: e.clientX, start: value, last: value, min: spec.min, max: spec.max, base: program, active: false };
    const moveTo = (ev: PointerEvent) => {
      const s = scrub.current;
      if (!s) return;
      const dx = ev.clientX - s.x;
      if (!s.active) {
        if (Math.abs(dx) < 8) return;
        s.active = true;
        s.x = ev.clientX;
        dragging.current = true;
        setScrubbing(s.id);
        setEditing(null);
        onScrubRef.current?.(true);
        return;
      }
      const cfg = SCRUB[s.op] ?? { px: 6, step: 1 };
      const v = Math.max(s.min, Math.min(s.max, s.start + Math.round(dx / cfg.px) * cfg.step));
      if (v === s.last) return;
      s.last = v;
      setProgram(update(s.base, s.id, { [s.key]: v } as Partial<Command>));
    };
    const end = () => {
      window.removeEventListener('pointermove', moveTo);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      const s = scrub.current;
      scrub.current = null;
      if (!s?.active) return;
      dragging.current = false;
      justScrubbed.current = true;
      window.setTimeout(() => (justScrubbed.current = false), 50);
      setScrubbing(null);
      if (s.last !== s.start) {
        setPast((p) => [...p.slice(-49), s.base]);
        setFuture([]);
        sound.snap();
      }
      if (!hintDone) {
        setHintDone(true);
        save(VALUE_HINT_KEY, true);
      }
      onScrubRef.current?.(false);
    };
    window.addEventListener('pointermove', moveTo);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  };

  // Finns det fler bitar att svepa fram i lådan? Då tonas kanten ut, så att man ser att det finns mer.
  const trayRef = useRef<HTMLDivElement>(null);
  const [trayMore, setTrayMore] = useState(false);
  const checkTray = useCallback(() => {
    const t = trayRef.current;
    if (t) setTrayMore(t.scrollWidth - t.scrollLeft - t.clientWidth > 8);
  }, []);
  useEffect(() => {
    checkTray();
    window.addEventListener('resize', checkTray);
    return () => window.removeEventListener('resize', checkTray);
  }, [checkTray, toolbox]);

  useImperativeHandle(ref, () => ({
    highlight: (id) => setRunning(id),
    setLocked: (l) => {
      setLocked(l);
      if (l) {
        setEditing(null);
        setSelected(null);
      }
    },
  }));

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    onChangeRef.current(programToState(program));
  }, [program]);

  // Biten som körs ska synas, även om programmet är långt.
  useEffect(() => {
    if (!running) return;
    revealIn(listBox.current, root.current?.querySelector(`[data-piece="${CSS.escape(running)}"] .piece-row`), !reduceMotion());
  }, [running]);

  const commit = useCallback(
    (next: Program) => {
      setPast((p) => [...p.slice(-49), program]);
      setFuture([]);
      setProgram(next);
    },
    [program],
  );

  /** Platsen där nästa bit hamnar, rättad om listan har ändrats. */
  const place = (p: Place, prog: Program): Place => {
    const list = getList(prog, p.list);
    if (!list) return { list: ROOT, index: prog.length };
    return { list: p.list, index: Math.min(p.index, list.length) };
  };
  const activePlace = place(active, program);

  const celebrate = (id: string) => {
    setDropped(id);
    sound.snap();
    window.setTimeout(() => setDropped((d) => (d === id ? null : d)), 700);
    requestAnimationFrame(() => {
      const el = root.current?.querySelector(`[data-piece="${CSS.escape(id)}"]`);
      // Visa alltid hålet där nästa bit hamnar (och biten man nyss lade).
      revealIn(listBox.current, root.current?.querySelector('.slot.active') ?? el);
    });
  };

  const add = (op: ToolboxBlock, at: Place = activePlace) => {
    if (locked) return;
    if (count(program) >= MAX_PIECES) {
      setFull(true);
      return;
    }
    const cmd = { ...PIECES[op].make(), id: newId() } as Command;
    commit(insert(program, at, cmd));
    // En ny loop är tom – nästa bit hamnar inuti den. Annars: precis efter biten.
    setActive(cmd.op === 'repeat' ? { list: cmd.id!, index: 0 } : { list: at.list, index: at.index + 1 });
    setSelected(null);
    setEditing(null);
    celebrate(cmd.id!);
  };

  const removePiece = (id: string) => {
    if (locked) return;
    const at = find(program, id);
    commit(remove(program, id));
    setFull(false);
    if (at) setActive(at);
    setSelected(null);
    setEditing(null);
    sound.pop();
  };

  const change = (id: string, patch: Partial<Command>) => {
    if (locked) return;
    commit(update(program, id, patch));
  };

  const nudgePiece = (id: string, delta: -1 | 1) => {
    if (locked) return;
    const next = nudge(program, id, delta);
    if (next !== program) {
      commit(next);
      sound.pop();
    }
    requestAnimationFrame(() => (root.current?.querySelector(`[data-piece="${CSS.escape(id)}"] .piece-main`) as HTMLElement | null)?.focus());
  };

  const undo = (redo: boolean) => {
    if (locked) return;
    const from = redo ? future : past;
    if (!from.length) return;
    const prev = from[from.length - 1];
    if (redo) {
      setFuture(from.slice(0, -1));
      setPast((p) => [...p, program]);
    } else {
      setPast(from.slice(0, -1));
      setFuture((f) => [...f, program]);
    }
    setProgram(prev);
    setEditing(null);
    setSelected(null);
    setFull(false);
    sound.pop();
  };

  // Ctrl/Cmd + Z och Y
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || !root.current?.contains(document.activeElement)) return;
      const k = e.key.toLowerCase();
      if (k === 'z' || k === 'y') {
        e.preventDefault();
        undo(k === 'y' || (k === 'z' && e.shiftKey));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // ---------- Dra och släpp ----------
  const hitTest = (x: number, y: number): { over: Place | null; overTray: boolean } => {
    const el = document.elementFromPoint(x, y);
    if (!el || !root.current?.contains(el)) return { over: null, overTray: false };
    if (el.closest('.puzzle-tray')) return { over: null, overTray: true };
    let listEl = el.closest('[data-list]') as HTMLElement | null;
    if (!listEl && el.closest('.puzzle-program')) listEl = root.current.querySelector(`[data-list="${ROOT}"]`);
    if (!listEl) return { over: null, overTray: false };
    const pieces = Array.from(listEl.children).filter((c) => (c as HTMLElement).dataset.piece) as HTMLElement[];
    let index = pieces.length;
    for (let i = 0; i < pieces.length; i++) {
      const r = pieces[i].getBoundingClientRect();
      // En loop: släpp ovanför om man är på dess övre halva av huvudet.
      const head = pieces[i].querySelector('.piece-row')?.getBoundingClientRect() ?? r;
      if (y < head.top + head.height / 2) {
        index = i;
        break;
      }
    }
    return { over: { list: listEl.dataset.list!, index }, overTray: false };
  };

  /**
   * Dra en bit. Med mus/penna börjar draget direkt när man rör sig. På pekskärm i programmet
   * håller man kvar fingret en kort stund (då kan man fortfarande skrolla med en vanlig svepning).
   */
  const startDrag = (e: ReactPointerEvent, from: Drag['from'], cmd: Command, hold = false) => {
    if (locked || e.button > 0) return;
    const sx = e.clientX;
    const sy = e.clientY;
    let started = false;
    let cancelled = false;
    let holdTimer = 0;
    const d = defOf(cmd);
    const label = describe(cmd);
    const begin = (x: number, y: number) => {
      started = true;
      dragging.current = true;
      setEditing(null);
      setSelected(null);
      try {
        navigator.vibrate?.(12);
      } catch {
        /* inte alla enheter kan vibrera */
      }
      sound.pop();
      setDrag({ from, x, y, over: null, overTray: false, label, kind: d.kind });
    };
    const cleanup = () => {
      window.clearTimeout(holdTimer);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      dragging.current = false;
    };
    if (hold) holdTimer = window.setTimeout(() => !cancelled && begin(sx, sy), 220);
    const onMove = (ev: PointerEvent) => {
      if (!started) {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 8) return;
        if (hold) {
          // Fingret rörde sig innan det höll still – det var en skrollning, inget drag.
          cancelled = true;
          cleanup();
          return;
        }
        begin(ev.clientX, ev.clientY);
      }
      ev.preventDefault();
      // Skrolla programmet när man drar nära kanten
      const box = listBox.current?.getBoundingClientRect();
      if (box && listBox.current) {
        if (ev.clientY < box.top + 40) listBox.current.scrollTop -= 10;
        else if (ev.clientY > box.bottom - 40) listBox.current.scrollTop += 10;
      }
      const hit = hitTest(ev.clientX, ev.clientY);
      const over = hit.over && 'id' in from && isInside(program, hit.over.list, from.id) ? null : hit.over;
      setDrag({ from, x: ev.clientX, y: ev.clientY, over, overTray: hit.overTray, label, kind: d.kind });
    };
    const onUp = (ev: PointerEvent) => {
      cleanup();
      if (!started) return;
      justDragged.current = true;
      window.setTimeout(() => (justDragged.current = false), 0);
      const hit = hitTest(ev.clientX, ev.clientY);
      setDrag(null);
      if ('op' in from) {
        if (hit.over) add(from.op, hit.over);
      } else if (hit.overTray) {
        removePiece(from.id);
      } else if (hit.over && !isInside(program, hit.over.list, from.id)) {
        const next = move(program, from.id, hit.over);
        if (next !== program) {
          commit(next);
          celebrate(from.id);
        }
      }
    };
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  // ---------- Rendering ----------
  const slot = (list: string, index: number, empty: boolean) => {
    const isActive = activePlace.list === list && activePlace.index === index;
    if (drag) return null;
    if (isActive) {
      return (
        <li className="slot active" key={`slot-${list}`}>
          <span aria-hidden="true">＋</span> {empty && list !== ROOT ? 'Lägg bitar i loopen' : 'Nästa bit hamnar här'}
        </li>
      );
    }
    // Bara i slutet av en lista: en liten knapp för att välja var nästa bit ska hamna.
    if (index !== (getList(program, list)?.length ?? 0)) return null;
    return (
      <li className="slot" key={`slot-${list}`}>
        <button type="button" className="slot-button" onClick={() => setActive({ list, index })} disabled={locked}>
          <span aria-hidden="true">＋</span> {list === ROOT ? 'Lägg här i stället' : 'Lägg i loopen'}
        </button>
      </li>
    );
  };

  const dropLine = (list: string, index: number) =>
    drag?.over && drag.over.list === list && drag.over.index === index ? <li className="drop-line" key={`drop-${list}`} aria-hidden="true" /> : null;

  const renderList = (items: Program, list: string) => {
    const out = [];
    for (let i = 0; i <= items.length; i++) {
      out.push(dropLine(list, i));
      // Ett aktivt hål mitt i listan ritas före biten.
      if (activePlace.list === list && activePlace.index === i && i < items.length) out.push(slot(list, i, false));
      if (i < items.length) out.push(renderPiece(items[i]));
    }
    out.push(slot(list, items.length, items.length === 0));
    return (
      <ol className={`piece-list${list === ROOT ? ' root' : ''}`} data-list={list}>
        {out}
      </ol>
    );
  };

  const renderPiece = (c: Command) => {
    const id = c.id!;
    const d = defOf(c);
    const v = valueOf(c);
    const isSel = selected === id;
    const isEdit = editing === id;
    const spec = numberSpec(c);
    const classes = ['piece', d.kind, running === id ? 'running' : '', dropped === id ? 'drop-in' : '', isSel ? 'selected' : '', drag && 'id' in drag.from && drag.from.id === id ? 'dragging' : '']
      .filter(Boolean)
      .join(' ');
    return (
      <li key={id} className={classes} data-piece={id}>
        <div className="piece-row">
          <span className="grip" aria-hidden="true" onPointerDown={(e) => startDrag(e, { id }, c)} title="Dra för att flytta">
            ⠿
          </span>
          <button
            type="button"
            className="piece-main"
            aria-expanded={isSel}
            aria-label={`${describe(c)}. Tryck för att flytta eller ta bort.`}
            onPointerDown={(e) => startDrag(e, { id }, c, e.pointerType === 'touch')}
            onClick={() => !justDragged.current && setSelected(isSel ? null : id)}
            disabled={locked}
          >
            <span className="piece-icon" aria-hidden="true">
              {d.icon}
            </span>
            <span className="piece-text">{d.text}</span>
          </button>
          {v !== null && (
            <button
              type="button"
              className={`piece-value${hintId === id ? ' hint' : ''}${scrubbing === id ? ' scrubbing' : ''}`}
              aria-expanded={isEdit}
              aria-label={`${d.text}: ${v} ${d.unit}. Ändra talet.`}
              title="Tryck för att välja – eller dra åt sidan"
              onPointerDown={(e) => spec && startScrub(e, c, v, spec)}
              onClick={() => !justScrubbed.current && openEditor(isEdit ? null : id)}
              disabled={locked}
            >
              {v}
              {c.op === 'turn' ? '°' : ''}
              <span className="caret" aria-hidden="true">
                ▾
              </span>
            </button>
          )}
          {v !== null && d.unit && c.op !== 'turn' && (
            <span className="piece-unit" aria-hidden="true">
              {d.unit}
            </span>
          )}
          {hintId === id && !isEdit && (
            <span className="value-hint" aria-hidden="true">
              👆 Tryck eller dra i talet
            </span>
          )}
          {c.op === 'color' && (
            <button type="button" className="piece-value swatch-button" aria-expanded={isEdit} aria-label={`Färg: ${colorName(c.color)}. Byt färg.`} onClick={() => openEditor(isEdit ? null : id)} disabled={locked}>
              <span className="swatch" style={{ background: c.color }} aria-hidden="true" />
            </button>
          )}
          <button type="button" className="piece-remove" aria-label={`Ta bort ${describe(c)}`} title="Ta bort" onClick={() => removePiece(id)} disabled={locked}>
            ✕
          </button>
        </div>

        {isSel && !locked && (
          <div className="piece-actions" role="group" aria-label={`Flytta ${describe(c)}`}>
            <button type="button" className="button small" onClick={() => nudgePiece(id, -1)}>
              <span aria-hidden="true">↑</span> Flytta upp
            </button>
            <button type="button" className="button small" onClick={() => nudgePiece(id, 1)}>
              <span aria-hidden="true">↓</span> Flytta ner
            </button>
            <button type="button" className="button small ghost" onClick={() => setSelected(null)}>
              Klar
            </button>
          </div>
        )}

        {isEdit && spec && v !== null && !locked && (
          <NumberPicker cmd={c} spec={spec} value={v} onPick={(n) => change(id, { [spec.key]: n } as Partial<Command>)} onDone={() => setEditing(null)} />
        )}
        {isEdit && c.op === 'color' && !locked && (
          <div className="piece-editor" role="group" aria-label="Välj färg">
            <div className="chip-row">
              {PEN_COLORS.map(([name, hex]) => (
                <button
                  key={hex}
                  type="button"
                  className="color-chip"
                  aria-pressed={c.color.toLowerCase() === hex.toLowerCase()}
                  aria-label={name}
                  title={name}
                  style={{ background: hex }}
                  onClick={() => {
                    change(id, { color: hex });
                    setEditing(null);
                  }}
                />
              ))}
            </div>
          </div>
        )}

        {c.op === 'repeat' && (
          <div className="loop-body">
            {renderList(c.body, id)}
            <div className="loop-foot" aria-hidden="true" />
          </div>
        )}
      </li>
    );
  };

  const n = count(program);
  // Visa en gång var man ändrar talen: på den senast lagda biten med ett tal.
  const hintId = valueHint && !hintDone && !locked && !drag && !scrubbing && n >= 3 ? lastValuePiece(program) : null;

  return (
    <div ref={root} className={`puzzle${locked ? ' locked' : ''}${drag ? ' is-dragging' : ''}`}>
      <div className="puzzle-program" ref={listBox} role="region" aria-label={label}>
        <div className="piece start" aria-hidden="true">
          <span className="piece-icon">🏁</span> när jag trycker på <b>▶ Kör</b>
        </div>
        {renderList(program, ROOT)}
      </div>

      <div className={`puzzle-tray${drag?.overTray && 'id' in drag.from ? ' trash' : ''}`} role="group" aria-label="Bitar – tryck för att lägga till">
        <div className="tray-head">
          <p className="tray-title">{drag && 'id' in drag.from ? 'Släpp här för att ta bort' : 'Tryck på en bit:'}</p>
          <p className="puzzle-count" aria-live="polite">
          {n === 0 ? 'Inga bitar än' : n === 1 ? '1 bit' : `${n} bitar`}
        </p>
          <div className="editor-tools" role="toolbar" aria-label="Ändra programmet">
          <button type="button" className="tool-button" onClick={() => undo(false)} disabled={!past.length || locked} title="Ångra (Ctrl + Z)" aria-label="Ångra">
            <UndoIcon /> <span className="tool-text">Ångra</span>
          </button>
          <button type="button" className="tool-button" onClick={() => undo(true)} disabled={!future.length || locked} title="Gör om (Ctrl + Y)" aria-label="Gör om">
            <UndoIcon redo /> <span className="tool-text">Gör om</span>
          </button>
        </div>
        </div>
        <div className={`tray-pieces${trayMore ? ' more' : ''}`} ref={trayRef} onScroll={checkTray}>
          {[...toolbox.filter((o) => newPieces.includes(o)), ...toolbox.filter((o) => !newPieces.includes(o))].map((op) => {
            const d = PIECES[op];
            const isNew = newPieces.includes(op);
            const sample = d.make();
            const v = valueOf(sample);
            return (
              <button
                key={op}
                type="button"
                className={`piece tray-piece ${d.kind}${isNew ? ' is-new' : ''}`}
                data-op={op}
                onPointerDown={(e) => startDrag(e, { op }, sample)}
                onClick={() => !justDragged.current && add(op)}
                disabled={locked}
                aria-label={`Lägg till ${describe(sample)}`}
              >
                <span className="piece-icon" aria-hidden="true">
                  {d.icon}
                </span>
                <span className="piece-text">{d.text}</span>
                {v !== null && <span className="piece-value fake">{v}</span>}
                {isNew && (
                  <span className="new-tag" aria-hidden="true">
                    Ny!
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {full && <p className="muted small">Max {MAX_PIECES} bitar. Prova att använda ”upprepa” i stället.</p>}
      </div>

      {drag && (
        <div className={`piece ghost ${drag.kind}`} style={{ left: drag.x, top: drag.y }} aria-hidden="true">
          {drag.label}
        </div>
      )}
    </div>
  );
});

/** Bild av en sväng: var Sigge tittar nu (streckat) och efter svängen (pil), med bågen emellan. */
export function AngleDial({ deg, dir, size = 120, labels = true }: { deg: number; dir: 'right' | 'left'; size?: number; labels?: boolean }) {
  const c = size / 2;
  const r = size / 2 - (labels ? 8 : 2);
  const a = Math.max(0, Math.min(360, deg));
  const sign = dir === 'right' ? 1 : -1;
  const pt = (ang: number, rr: number) => [c + rr * Math.cos((ang * Math.PI) / 180), c + rr * Math.sin((ang * Math.PI) / 180)];
  const start = -90;
  const end = -90 + sign * a;
  const ar = r * 0.55;
  const [sx, sy] = pt(start, ar);
  const [ex, ey] = pt(end, ar);
  const large = a > 180 ? 1 : 0;
  const sweep = sign > 0 ? 1 : 0;
  const wedge = a >= 359.5 ? `M ${c} ${c - ar} A ${ar} ${ar} 0 1 1 ${c - 0.01} ${c - ar} Z` : `M ${c} ${c} L ${sx} ${sy} A ${ar} ${ar} 0 ${large} ${sweep} ${ex} ${ey} Z`;
  const [tx, ty] = pt(end, r);
  const head = (ang: number) => {
    const [hx, hy] = pt(ang, r);
    const [lx, ly] = pt(ang - 150, r * 0.22);
    const [rx, ry] = pt(ang + 150, r * 0.22);
    return `M ${hx} ${hy} L ${hx + lx - c} ${hy + ly - c} L ${hx + rx - c} ${hy + ry - c} Z`;
  };
  const w = labels ? 3 : 2;
  return (
    <svg className="angle-dial" width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      {labels && <circle cx={c} cy={c} r={r} fill="#fff" stroke="#e6dcf5" strokeWidth="2" />}
      <path d={wedge} fill="rgba(255, 138, 61, 0.35)" stroke="#ff8a3d" strokeWidth={w * 0.7} />
      <line x1={c} y1={c} x2={c} y2={c - r} stroke="#9a93a8" strokeWidth={w} strokeDasharray={labels ? '5 4' : '3 2'} strokeLinecap="round" />
      <line x1={c} y1={c} x2={tx} y2={ty} stroke="#5b3fa8" strokeWidth={w + 0.5} strokeLinecap="round" />
      <path d={head(end)} fill="#5b3fa8" />
      <circle cx={c} cy={c} r={labels ? 6 : 2.5} fill="#2f7d4a" />
    </svg>
  );
}

/** Snabbval för längd: en stapel som visar hur långt. */
function LengthBar({ n }: { n: number }) {
  return <span className="length-bar" style={{ width: `${Math.max(6, Math.min(60, n * 0.28))}px` }} aria-hidden="true" />;
}

function NumberPicker({ cmd, spec, value, onPick, onDone }: { cmd: Command; spec: NumberSpec; value: number; onPick: (n: number) => void; onDone: () => void }) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const valueRef = useRef(value);
  valueRef.current = value;
  const clamp = (n: number) => Math.max(spec.min, Math.min(spec.max, Math.round(n)));
  const set = (n: number) => {
    const c = clamp(n);
    setText(String(c));
    if (c !== valueRef.current) {
      valueRef.current = c;
      onPick(c);
    }
  };
  // Håll inne − eller + så räknar det snabbare och snabbare.
  const repeat = useRef<number | undefined>(undefined);
  const stopRepeat = () => window.clearTimeout(repeat.current);
  useEffect(() => stopRepeat, []);
  const press = (delta: number) => {
    set(valueRef.current + delta);
    let wait = 380;
    const tick = () => {
      set(valueRef.current + delta);
      wait = Math.max(50, wait * 0.8);
      repeat.current = window.setTimeout(tick, wait);
    };
    repeat.current = window.setTimeout(tick, wait);
  };
  const isTurn = cmd.op === 'turn';
  const unit = isTurn ? '°' : cmd.op === 'repeat' ? ' ggr' : '';
  const stepButton = (delta: number) => (
    <button
      type="button"
      className="candy-round"
      onPointerDown={(e) => {
        e.preventDefault();
        press(delta);
      }}
      onPointerUp={stopRepeat}
      onPointerLeave={stopRepeat}
      onPointerCancel={stopRepeat}
      // Tangentbord och skärmläsare skickar ett klick utan pekare (detail === 0).
      onClick={(e) => e.detail === 0 && set(valueRef.current + delta)}
      aria-label={delta < 0 ? `Minska med ${-delta}` : `Öka med ${delta}`}
      disabled={delta < 0 ? value <= spec.min : value >= spec.max}
    >
      {delta < 0 ? '−' : '+'}
    </button>
  );
  return (
    <div
      className={`piece-editor picker ${cmd.op}`}
      role="group"
      aria-label={spec.what}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onDone();
        }
      }}
    >
      <p className="picker-label">{spec.what}</p>
      <div className="picker-main">
        {isTurn && cmd.op === 'turn' && <AngleDial deg={value} dir={cmd.dir} size={120} />}
        <div className="stepper">
          {stepButton(-spec.step)}
          <label className="picker-value">
            <input
              type="number"
              inputMode="numeric"
              min={spec.min}
              max={spec.max}
              value={text}
              aria-label={spec.what}
              onChange={(e) => {
                setText(e.target.value);
                const n = Number(e.target.value);
                if (e.target.value !== '' && Number.isFinite(n)) {
                  valueRef.current = clamp(n);
                  onPick(clamp(n));
                }
              }}
              onBlur={() => setText(String(value))}
              onKeyDown={(e) => e.key === 'Enter' && onDone()}
            />
            <span aria-hidden="true">{unit || (cmd.op === 'forward' ? 'steg' : '')}</span>
          </label>
          {stepButton(spec.step)}
        </div>
      </div>
      {isTurn && cmd.op === 'turn' && (
        <p className="picker-explain">
          Sigge vrider sig <strong>{value}°</strong> åt {cmd.dir === 'right' ? 'höger' : 'vänster'}.{' '}
          {value === 90 ? 'Ett rätt hörn, som i en kvadrat.' : value === 180 ? 'Hon vänder helt om.' : value === 360 ? 'Ett helt varv – hon tittar åt samma håll igen.' : ''}
        </p>
      )}
      <div className="picker-chips">
        {spec.chips.map((c) => (
          <button key={c} type="button" className="candy-chip" aria-pressed={c === value} onClick={() => set(c)}>
            {cmd.op === 'turn' && <AngleDial deg={c} dir={cmd.dir} size={26} labels={false} />}
            {cmd.op === 'forward' && <LengthBar n={c} />}
            <span>
              {c}
              {isTurn ? '°' : cmd.op === 'repeat' ? '×' : ''}
            </span>
          </button>
        ))}
      </div>
      <button type="button" className="button primary picker-done" onClick={onDone}>
        Klar ✓
      </button>
    </div>
  );
}

/** Ångra/gör om som en egen bild – tecknen ↶ ↷ ser olika ut på olika enheter. */
function UndoIcon({ redo = false }: { redo?: boolean }) {
  return (
    <svg className="tool-icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style={redo ? { transform: 'scaleX(-1)' } : undefined}>
      <path d="M9 14 4 9l5-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
