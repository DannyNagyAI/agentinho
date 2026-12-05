import { useEffect, useState } from 'react';

/**
 * Uppläsning med webbläsarens inbyggda talsyntes (Web Speech API).
 * Inga egna anrop, ingen data om eleven – bara spelets egna texter läses upp.
 * Vi föredrar röster som körs lokalt på enheten.
 */
function synth(): SpeechSynthesis | null {
  try {
    return typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
  } catch {
    return null;
  }
}

function swedishVoice(): SpeechSynthesisVoice | undefined {
  const voices = synth()?.getVoices() ?? [];
  const sv = voices.filter((v) => v.lang.toLowerCase().startsWith('sv'));
  return sv.find((v) => v.localService) ?? sv[0];
}

let current: SpeechSynthesisUtterance | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export function canSpeak(): boolean {
  return synth() !== null && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function speak(text: string): void {
  const s = synth();
  if (!s || !text.trim()) return;
  try {
    s.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[”“]/g, ''));
    u.lang = 'sv-SE';
    const v = swedishVoice();
    if (v) u.voice = v;
    u.rate = 0.95;
    u.onend = u.onerror = () => {
      if (current === u) current = null;
      notify();
    };
    current = u;
    s.speak(u);
    notify();
  } catch {
    current = null;
    notify();
  }
}

export function stopSpeaking(): void {
  try {
    synth()?.cancel();
  } catch {
    /* ignorera */
  }
  current = null;
  notify();
}

/** Är det just den här texten som läses upp nu? */
export function useSpeaking(text: string): boolean {
  const [, setTick] = useState(0);
  useEffect(() => {
    const l = () => setTick((t) => t + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return current !== null && current.text === text.replace(/[”“]/g, '');
}
