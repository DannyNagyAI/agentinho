import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as Blockly from 'blockly/core';
import { byggaTheme, defineBlocks, toolboxFor } from './blocks';
import { confetti } from '../fun/confetti';
import { sound } from '../fun/sound';
import { BLOCK, type ToolboxBlock, type WorkspaceState } from './types';

interface Props {
  toolbox: ToolboxBlock[];
  initialState: WorkspaceState;
  onChange: (state: WorkspaceState) => void;
  label: string;
}

/**
 * Blockly-arbetsytan. Komponenten monteras om (via React-`key`) när nivån byts
 * eller när eleven börjar om, så att den alltid startar från `initialState`.
 */
export interface BlocklyEditorHandle {
  /** Lyser upp blocket som körs just nu (null = inget). */
  highlight(id: string | null): void;
  /** Gör arbetsytan skrivskyddad under uppspelning (så att programmet inte ändras mitt i). */
  setLocked(locked: boolean): void;
}

export const BlocklyEditor = forwardRef<BlocklyEditorHandle, Props>(function BlocklyEditor(
  { toolbox, initialState, onChange, label },
  ref,
) {
  const host = useRef<HTMLDivElement>(null);
  const wsRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const lastHighlight = useRef<string | null>(null);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [locked, setLockedState] = useState(false);

  useImperativeHandle(ref, () => ({
    highlight(id) {
      const ws = wsRef.current;
      if (!ws) return;
      try {
        if (lastHighlight.current) ws.highlightBlock(lastHighlight.current, false);
        if (id && ws.getBlockById(id)) ws.highlightBlock(id, true);
        lastHighlight.current = id;
      } catch {
        /* blocket kan ha tagits bort */
      }
    },
    setLocked(isLocked) {
      host.current?.classList.toggle('locked', isLocked);
      setLockedState(isLocked);
    },
  }));
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!host.current) return;
    defineBlocks();
    // Smal blockyta (telefon, iPad på höjden): blocklistan längs nederkanten och mindre block,
    // så att programmet får hela bredden.
    const narrow = host.current.clientWidth > 0 && host.current.clientWidth < 560;
    let phone = false;
    try {
      phone = window.matchMedia('(max-width: 640px)').matches;
    } catch {
      /* ignorera */
    }
    // Blockly gör rullningslisterna 25 px breda på pekskärmar – det äter upp en liten yta.
    if (narrow || phone) Blockly.Scrollbar.scrollbarThickness = 10;
    const ws = Blockly.inject(host.current, {
      toolbox: toolboxFor(toolbox),
      horizontalLayout: narrow || phone,
      toolboxPosition: narrow || phone ? 'end' : 'start',
      renderer: 'zelos',
      theme: byggaTheme(),
      // På telefon: ingen soptunna (dra blocket tillbaka till listan för att ta bort det) – där sitter Ångra/Gör om.
      trashcan: !phone,
      sounds: false,
      // Lokala filer – inga anrop till tredje part (Blockly hämtar annars från static.blockly.com).
      media: `${import.meta.env.BASE_URL}blockly-media/`,
      move: { scrollbars: true, drag: true, wheel: false },
      zoom: { controls: !phone, pinch: true, wheel: false, startScale: phone ? 0.68 : 0.85, maxScale: 1.6, minScale: 0.5, scaleSpeed: 1.15 },
      grid: { spacing: 24, length: 2, colour: '#e6e1d8', snap: false },
    });

    wsRef.current = ws;
    try {
      Blockly.serialization.workspaces.load(initialState, ws);
    } catch {
      // Trasigt sparat tillstånd – börja med tom yta hellre än att krascha.
    }

    // Block som inte sitter fast under startblocket blir grå (körs inte).
    ws.addChangeListener(Blockly.Events.disableOrphans);
    // Liten gnista och ett klick när ett block fäster – det ska kännas att det satt.
    let ready = false;
    window.setTimeout(() => (ready = true), 0);
    ws.addChangeListener((e: Blockly.Events.Abstract) => {
      if (!ready || e.type !== Blockly.Events.BLOCK_MOVE) return;
      const m = e as Blockly.Events.BlockMove;
      if (!m.newParentId || m.oldParentId === m.newParentId || !m.blockId) return;
      const svg = ws.getBlockById(m.blockId) as Blockly.BlockSvg | null;
      const r = svg?.getSvgRoot().getBoundingClientRect();
      if (!r) return;
      sound.snap();
      confetti({ x: r.left + 18, y: r.top + 4, count: 10, spread: 160, power: 260, stars: true });
    });
    ws.addChangeListener((e: Blockly.Events.Abstract) => {
      if (e.isUiEvent) return;
      setCanUndo(ws.getUndoStack().length > 0);
      setCanRedo(ws.getRedoStack().length > 0);
      onChangeRef.current(Blockly.serialization.workspaces.save(ws) as WorkspaceState);
    });

    // Tryck på ett block i listan = fäst det sist i programmet. Mycket lättare än att dra på telefon och iPad.
    const flyoutWs = ws.getFlyout()?.getWorkspace();
    flyoutWs?.addChangeListener((e: Blockly.Events.Abstract) => {
      if (e.type !== Blockly.Events.CLICK) return;
      const id = (e as Blockly.Events.Click).blockId;
      if (!id || host.current?.classList.contains('locked')) return;
      try {
        appendToProgram(ws, flyoutWs.getBlockById(id)?.getRootBlock() ?? null);
      } catch {
        /* om något går fel här kan eleven fortfarande dra blocket */
      }
    });

    const ro = new ResizeObserver(() => Blockly.svgResize(ws));
    ro.observe(host.current);

    return () => {
      ro.disconnect();
      wsRef.current = null;
      ws.dispose();
    };
    // initialState/toolbox läses bara vid montering – se kommentaren ovan.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const undo = (redo: boolean) => {
    const ws = wsRef.current;
    if (!ws || locked) return;
    ws.undo(redo);
    setCanUndo(ws.getUndoStack().length > 0);
    setCanRedo(ws.getRedoStack().length > 0);
  };

  return (
    <div className="editor-wrap">
      <div className="editor-tools" role="toolbar" aria-label="Ändra programmet">
        <button type="button" className="tool-button" onClick={() => undo(false)} disabled={!canUndo || locked} title="Ångra (Ctrl + Z)" aria-label="Ångra">
          <span aria-hidden="true">↶</span> <span className="tool-text">Ångra</span>
        </button>
        <button type="button" className="tool-button" onClick={() => undo(true)} disabled={!canRedo || locked} title="Gör om (Ctrl + Y)" aria-label="Gör om">
          <span aria-hidden="true">↷</span> <span className="tool-text">Gör om</span>
        </button>
      </div>
      <div ref={host} className="blockly-host" role="region" aria-label={label} />
    </div>
  );
});

/** Lägger en kopia av `template` sist i kedjan under startblocket. */
function appendToProgram(ws: Blockly.WorkspaceSvg, template: Blockly.Block | null) {
  if (!template) return;
  const start = ws.getTopBlocks(true).find((b) => b.type === BLOCK.start);
  if (!start) return;
  let last: Blockly.Block = start;
  while (last.getNextBlock()) last = last.getNextBlock()!;
  const json = Blockly.serialization.blocks.save(template, { addCoordinates: false, saveIds: false });
  if (!json) return;
  Blockly.Events.setGroup(true);
  try {
    const block = Blockly.serialization.blocks.append(json, ws, { recordUndo: true }) as Blockly.BlockSvg;
    if (last.nextConnection && block.previousConnection) last.nextConnection.connect(block.previousConnection);
    block.select();
    ws.scrollBoundsIntoView(block.getBoundingRectangle());
  } finally {
    Blockly.Events.setGroup(false);
  }
}
