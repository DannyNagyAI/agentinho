import { useEffect, useRef } from 'react';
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
export function BlocklyEditor({ toolbox, initialState, onChange, label }: Props) {
  const host = useRef<HTMLDivElement>(null);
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
      ws.dispose();
    };
    // initialState/toolbox läses bara vid montering – se kommentaren ovan.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={host} className="blockly-host" role="region" aria-label={label} />;
}
