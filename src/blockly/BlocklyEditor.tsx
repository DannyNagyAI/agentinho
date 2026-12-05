import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import * as Blockly from 'blockly/core';
import { byggaTheme, defineBlocks, toolboxFor } from './blocks';
import type { ToolboxBlock, WorkspaceState } from './types';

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
    setLocked(locked) {
      host.current?.classList.toggle('locked', locked);
    },
  }));
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!host.current) return;
    defineBlocks();
    const ws = Blockly.inject(host.current, {
      toolbox: toolboxFor(toolbox),
      renderer: 'zelos',
      theme: byggaTheme(),
      trashcan: true,
      sounds: false,
      // Lokala filer – inga anrop till tredje part (Blockly hämtar annars från static.blockly.com).
      media: `${import.meta.env.BASE_URL}blockly-media/`,
      move: { scrollbars: true, drag: true, wheel: false },
      zoom: { controls: true, wheel: false, startScale: 0.85, maxScale: 1.6, minScale: 0.5, scaleSpeed: 1.15 },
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
    ws.addChangeListener((e: Blockly.Events.Abstract) => {
      if (e.isUiEvent) return;
      onChangeRef.current(Blockly.serialization.workspaces.save(ws) as WorkspaceState);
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

  return <div ref={host} className="blockly-host" role="region" aria-label={label} />;
});
