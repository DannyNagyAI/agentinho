import { useSyncExternalStore } from 'react';
import { load, save } from '../lib/storage';

/**
 * Elevens inställningar för ljud och effekter. Sparas bara lokalt.
 * Ljud är AV från början (ett klassrum med 30 plattor som piper är ingen hit).
 * Effekter är PÅ, utom om enheten är inställd på minskad rörelse.
 */
export type Speed = 'slow' | 'normal' | 'fast';

export const SPEED_FACTOR: Record<Speed, number> = { slow: 0.45, normal: 1, fast: 2.6 };

export interface FunSettings {
  sound: boolean;
  effects: boolean;
  speed: Speed;
  /** Läs upp: Sigge läser själv upp svar och tips. Slås på första gången eleven trycker på 🔊. */
  readAloud: boolean;
}

function reducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

let current: FunSettings | null = null;
const listeners = new Set<() => void>();

export function getSettings(): FunSettings {
  if (!current) {
    const saved = load<Partial<FunSettings>>('settings', {});
    current = {
      sound: typeof saved.sound === 'boolean' ? saved.sound : false,
      effects: typeof saved.effects === 'boolean' ? saved.effects : !reducedMotion(),
      speed: saved.speed === 'slow' || saved.speed === 'fast' ? saved.speed : 'normal',
      readAloud: saved.readAloud === true,
    };
  }
  return current;
}

export function setSettings(patch: Partial<FunSettings>): void {
  current = { ...getSettings(), ...patch };
  save('settings', current);
  listeners.forEach((l) => l());
}

export function useSettings(): FunSettings {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    getSettings,
    getSettings,
  );
}
