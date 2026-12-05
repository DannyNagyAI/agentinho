import * as Blockly from 'blockly/core';
import * as Sv from 'blockly/msg/sv';
import { BLOCK, type ToolboxBlock } from './types';

/** Färger på pennan. Alla har god kontrast mot vit bakgrund. */
export const PEN_COLORS: [string, string][] = [
  ['mörkblå', '#1d3557'],
  ['röd', '#c62828'],
  ['grön', '#1e7b4a'],
  ['lila', '#6a1b9a'],
  ['orange', '#b35400'],
  ['rosa', '#c2185b'],
  ['svart', '#111111'],
];

/** Blockfärger med vit text – minst 4.5:1 i kontrast (WCAG AA). */
const COLOUR = {
  start: '#8a4b00',
  move: '#2f5fb3',
  turn: '#5b3fa8',
  loop: '#a3367a',
  pen: '#1e6b45',
};

let defined = false;

export function defineBlocks(): void {
  if (defined) return;
  defined = true;
  Blockly.setLocale(Sv as unknown as Record<string, string>);

  Blockly.common.defineBlocksWithJsonArray([
    {
      type: BLOCK.start,
      message0: 'när jag trycker Boop!',
      nextStatement: null,
      colour: COLOUR.start,
      tooltip: 'Programmet börjar här. Bara block som sitter fast under det här blocket körs.',
    },
    {
      type: BLOCK.forward,
      message0: 'gå fram %1 steg',
      args0: [{ type: 'field_number', name: 'N', value: 100, min: -1000, max: 1000, precision: 1 }],
      previousStatement: null,
      nextStatement: null,
      colour: COLOUR.move,
      tooltip: 'Sigge går framåt så många steg. Med pennan nere blir det en linje.',
    },
    {
      type: BLOCK.turnRight,
      message0: 'sväng höger %1 grader',
      args0: [{ type: 'field_number', name: 'DEG', value: 90, min: -360, max: 360, precision: 0.01 }],
      previousStatement: null,
      nextStatement: null,
      colour: COLOUR.turn,
      tooltip: 'Sigge vrider sig åt höger (medurs).',
    },
    {
      type: BLOCK.turnLeft,
      message0: 'sväng vänster %1 grader',
      args0: [{ type: 'field_number', name: 'DEG', value: 90, min: -360, max: 360, precision: 0.01 }],
      previousStatement: null,
      nextStatement: null,
      colour: COLOUR.turn,
      tooltip: 'Sigge vrider sig åt vänster (moturs).',
    },
    {
      type: BLOCK.repeat,
      message0: 'upprepa %1 gånger',
      args0: [{ type: 'field_number', name: 'TIMES', value: 4, min: 0, max: 360, precision: 1 }],
      message1: '%1',
      args1: [{ type: 'input_statement', name: 'DO' }],
      previousStatement: null,
      nextStatement: null,
      colour: COLOUR.loop,
      tooltip: 'Allt som ligger inuti görs så många gånger.',
    },
    {
      type: BLOCK.penUp,
      message0: 'penna upp',
      previousStatement: null,
      nextStatement: null,
      colour: COLOUR.pen,
      tooltip: 'Sigge lyfter pennan och ritar inte när hon går.',
    },
    {
      type: BLOCK.penDown,
      message0: 'penna ner',
      previousStatement: null,
      nextStatement: null,
      colour: COLOUR.pen,
      tooltip: 'Sigge sätter ner pennan och ritar när hon går.',
    },
    {
      type: BLOCK.color,
      message0: 'välj färg %1',
      args0: [{ type: 'field_dropdown', name: 'COLOR', options: PEN_COLORS }],
      previousStatement: null,
      nextStatement: null,
      colour: COLOUR.pen,
      tooltip: 'Byter färg på pennan.',
    },
  ]);
}

export function toolboxFor(blocks: ToolboxBlock[]): Blockly.utils.toolbox.ToolboxDefinition {
  return {
    kind: 'flyoutToolbox',
    contents: blocks.map((b) => ({ kind: 'block', type: BLOCK[b] })),
  };
}

let theme: Blockly.Theme | null = null;

export function byggaTheme(): Blockly.Theme {
  theme ??= Blockly.Theme.defineTheme('bygga', {
    name: 'bygga',
    base: Blockly.Themes.Classic,
    fontStyle: { family: 'Lexend, system-ui, sans-serif', weight: '500', size: 13 },
    componentStyles: {
      workspaceBackgroundColour: '#ffffff',
      toolboxBackgroundColour: '#f3eee6',
      flyoutBackgroundColour: '#f3eee6',
      flyoutOpacity: 1,
      scrollbarColour: '#8a8577',
      insertionMarkerColour: '#1b1b2f',
      insertionMarkerOpacity: 0.3,
      cursorColour: '#1b1b2f',
    },
  });
  return theme;
}
