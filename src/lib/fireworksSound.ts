/**
 * Ton zum Silvester-Feuerwerk: Einstellung und AudioContext.
 *
 * Browser erlauben Ton erst nach einer Aktion des Besuchers. Deshalb wird
 * der AudioContext nur im Klick-Handler erzeugt (unlockAudio) und das
 * automatische Feuerwerk beim Laden bleibt immer stumm. Die Klänge selbst
 * werden im Feuerwerk-Chunk erzeugt (src/components/newYearSound.ts).
 */

const KEY = "hannachi:fireworks-sound";
let audioContext: AudioContext | null = null;
const listeners = new Set<(on: boolean) => void>();

export function isSoundOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundOn(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* Speicher gesperrt: gilt dann nur für diese Seite */
  }
  listeners.forEach((listener) => listener(on));
}

export function onSoundChange(listener: (on: boolean) => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Muss direkt in einem Klick-/Tipp-Handler aufgerufen werden. */
export function unlockAudio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioContext || audioContext.state === "closed") {
    try {
      audioContext = new Ctor();
    } catch {
      return null;
    }
  }
  // iOS meldet nach einem Anruf oder App-Wechsel "interrupted" statt "suspended".
  if (audioContext.state !== "running") void audioContext.resume().catch(() => {});
  return audioContext;
}

/** Bereits freigeschalteter AudioContext, sonst null (kein Ton möglich). */
export function getAudioContext(): AudioContext | null {
  return audioContext && audioContext.state !== "closed" ? audioContext : null;
}
