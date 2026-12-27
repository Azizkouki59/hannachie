/**
 * AudioContext zum Silvester-Feuerwerk.
 *
 * Ton gehört nur zur Show beim Betreten der Seite. Die meisten Browser
 * lassen ihn erst nach der ersten Berührung zu; armAudio() versucht es
 * deshalb sofort und dann bei jeder Berührung, bis er läuft. Die Klänge
 * selbst entstehen in src/components/newYearSound.ts.
 */

const GESTURES = ["pointerdown", "pointerup", "touchend", "click", "keydown"] as const;
let audioContext: AudioContext | null = null;

function unlockAudio() {
  const Ctor =
    window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return;
  if (!audioContext || audioContext.state === "closed") {
    try {
      audioContext = new Ctor();
    } catch {
      return;
    }
  }
  // iOS meldet nach einem Anruf oder App-Wechsel "interrupted" statt "suspended".
  if (audioContext.state !== "running") void audioContext.resume().catch(() => {});
}

/** Schaltet Ton frei, sobald der Browser es erlaubt. Gibt das Aufräumen zurück. */
export function armAudio(): () => void {
  unlockAudio();
  GESTURES.forEach((type) => window.addEventListener(type, unlockAudio, { capture: true, passive: true }));
  return () => GESTURES.forEach((type) => window.removeEventListener(type, unlockAudio, { capture: true }));
}

/** Laufender AudioContext, sonst null (Ton noch nicht erlaubt). */
export function getAudioContext(): AudioContext | null {
  return audioContext?.state === "running" ? audioContext : null;
}
