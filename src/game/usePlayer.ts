import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { BlocklyEditorHandle } from '../blockly/BlocklyEditor';
import type { Program } from '../engine/commands';
import { run, type RunResult, type StartPosition } from '../engine/interpreter';
import { sound } from '../fun/sound';
import { getSettings } from '../fun/settings';
import type { StageHandle } from './Stage';

export interface StepInfo {
  index: number;
  total: number;
  label: string;
}

interface Options {
  stage: RefObject<StageHandle | null>;
  editor: RefObject<BlocklyEditorHandle | null>;
  boopButton: RefObject<HTMLButtonElement | null>;
  getProgram: () => Program;
  start: StartPosition;
  onStart?: () => void;
  onFinished: (result: RunResult, program: Program) => void;
}

/** Startar om studs-animationen på knappen (utan att tappa fokus). */
export function bounce(el: HTMLElement | null) {
  if (!el || !getSettings().effects) return;
  el.classList.remove('boing');
  void el.offsetWidth;
  el.classList.add('boing');
}

/**
 * Gemensam logik för att köra ett program: Boop! (allt), Steg (ett block i taget),
 * Stoppa, markering av blocket som körs och kortkommandot Ctrl/Cmd + Enter.
 */
export function usePlayer({ stage, editor, boopButton, getProgram, start, onStart, onFinished }: Options) {
  const [running, setRunning] = useState(false);
  const [stepping, setStepping] = useState(false);
  const [stepInfo, setStepInfo] = useState<StepInfo | null>(null);
  const finished = useRef(onFinished);
  finished.current = onFinished;

  const begin = useCallback(
    (asSteps: boolean) => {
      const program = getProgram();
      const result = run(program, start);
      onStart?.();
      setRunning(true);
      setStepping(asSteps);
      stage.current?.play(
        result,
        () => {
          setRunning(false);
          setStepping(false);
          setStepInfo(null);
          editor.current?.highlight(null);
          finished.current(result, program);
        },
        {
          stepping: asSteps,
          onStep: (index, step, total) => {
            editor.current?.highlight(step?.id ?? null);
            setStepInfo(step ? { index, total, label: step.label } : null);
          },
        },
      );
    },
    [getProgram, start, stage, editor, onStart],
  );

  const boop = useCallback(() => {
    if (running && stepping) {
      setStepping(false);
      stage.current?.runRest();
      return;
    }
    if (running) {
      stage.current?.stop();
      editor.current?.highlight(null);
      setRunning(false);
      setStepping(false);
      setStepInfo(null);
      return;
    }
    sound.boop();
    bounce(boopButton.current);
    begin(false);
  }, [running, stepping, stage, editor, boopButton, begin]);

  const step = useCallback(() => {
    if (running && stepping) {
      sound.pop();
      stage.current?.stepOnce();
      return;
    }
    if (running) return;
    sound.pop();
    begin(true);
  }, [running, stepping, stage, begin]);

  // Programmet låses medan det körs: annars kan eleven ändra ett tal mitt i, och då stämmer
  // bilden inte med programmet (och dra-i-talet skulle avbryta uppspelningen).
  useEffect(() => {
    editor.current?.setLocked(running);
  }, [running, editor]);

  // Ctrl/Cmd + Enter = Boop!
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        boop();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [boop]);

  return { running, stepping, stepInfo, boop, step };
}
