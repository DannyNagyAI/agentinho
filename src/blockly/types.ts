/** Blocktyper i Blockly. Namnen är interna – etiketterna på svenska finns i blocks.ts. */
export const BLOCK = {
  start: 'bygga_start',
  forward: 'bygga_forward',
  turnRight: 'bygga_turn_right',
  turnLeft: 'bygga_turn_left',
  repeat: 'bygga_repeat',
  penUp: 'bygga_pen_up',
  penDown: 'bygga_pen_down',
  color: 'bygga_color',
} as const;

/** Namn på block som används i /content (t.ex. nivåernas "toolbox"). */
export type ToolboxBlock = Exclude<keyof typeof BLOCK, 'start'>;

export const TOOLBOX_BLOCKS: ToolboxBlock[] = ['forward', 'turnRight', 'turnLeft', 'repeat', 'penUp', 'penDown', 'color'];

/** Minimal beskrivning av Blocklys JSON-serialisering (det vi läser och skriver). */
export interface SerializedBlock {
  type: string;
  id?: string;
  x?: number;
  y?: number;
  deletable?: boolean;
  enabled?: boolean;
  disabledReasons?: string[];
  fields?: Record<string, unknown>;
  inputs?: Record<string, { block?: SerializedBlock; shadow?: SerializedBlock }>;
  next?: { block?: SerializedBlock };
}

export interface WorkspaceState {
  blocks?: { languageVersion: number; blocks: SerializedBlock[] };
  [key: string]: unknown;
}
