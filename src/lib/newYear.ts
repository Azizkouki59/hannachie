/**
 * Jahreswechsel-Zeitraum für die Silvester-/Neujahrs-Effekte der Website.
 *
 * Läuft automatisch: vom 26. Dezember bis einschließlich 6. Januar
 * (Heilige Drei Könige), danach verschwindet alles von selbst. Gerechnet
 * wird in der Ortszeit des Besuchers, so springt der Gruß um Mitternacht um.
 */

export type NewYearPhase =
  /** 26.–31. Dezember: „Guten Rutsch“ */
  | { phase: "countdown"; year: number; greeting: string }
  /** 1.–6. Januar: „Frohes neues Jahr“ */
  | { phase: "celebrate"; year: number; greeting: string };

const START_MONTH = 11; // Dezember (0-basiert)
const START_DAY = 26;
const END_MONTH = 0; // Januar
const END_DAY = 6;

export function getNewYearPhase(now: Date): NewYearPhase | null {
  const month = now.getMonth();
  const day = now.getDate();
  if (month === START_MONTH && day >= START_DAY) {
    const year = now.getFullYear() + 1;
    return { phase: "countdown", year, greeting: `Guten Rutsch ins Jahr ${year}!` };
  }
  if (month === END_MONTH && day <= END_DAY) {
    const year = now.getFullYear();
    return { phase: "celebrate", year, greeting: `Frohes neues Jahr ${year}!` };
  }
  return null;
}

/** Millisekunden bis zur nächsten lokalen Mitternacht (mind. 1 s). */
export function msUntilNextMidnight(now: Date): number {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  return Math.max(1000, next.getTime() - now.getTime());
}

/** Ereignis, mit dem der Gruß-Button das Feuerwerk im Hero startet. */
export const FIREWORKS_EVENT = "hannachi:fireworks";
export type FireworksRequest = {
  /** Bildschirmpunkt (clientX/Y), um den herum die Raketen platzen. */
  origin?: { x: number; y: number };
  /** Mit Ton (nur nach einem Tipp erlaubt, siehe fireworksSound.ts). */
  sound?: boolean;
};
