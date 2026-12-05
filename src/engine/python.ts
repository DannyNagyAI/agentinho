import type { Command, Program } from './commands';

/**
 * Visar elevens program som Python (turtle-modulen). Endast för visning –
 * texten körs aldrig.
 */
function num(n: number): string {
  if (Number.isInteger(n)) return String(n);
  return String(Math.round(n * 100) / 100);
}

function line(c: Command, indent: string, depth: number): string[] {
  switch (c.op) {
    case 'forward':
      return [`${indent}forward(${num(c.n)})`];
    case 'turn':
      return [`${indent}${c.dir === 'right' ? 'right' : 'left'}(${num(c.deg)})`];
    case 'penUp':
      return [`${indent}penup()`];
    case 'penDown':
      return [`${indent}pendown()`];
    case 'color':
      return [`${indent}pencolor("${c.color.replace(/[^#0-9a-zA-Z]/g, '')}")`];
    case 'repeat': {
      const v = depth === 0 ? 'i' : `i${depth + 1}`;
      const body = c.body.flatMap((b) => line(b, indent + '    ', depth + 1));
      return [`${indent}for ${v} in range(${Math.max(0, Math.floor(c.n))}):`, ...(body.length ? body : [`${indent}    pass`])];
    }
  }
}

export function toPython(program: Program): string {
  const body = program.flatMap((c) => line(c, '', 0));
  return ['from turtle import *', '', ...(body.length ? body : ['# Programmet är tomt än så länge.'])].join('\n') + '\n';
}
