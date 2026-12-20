// Startseite wird beim Build vorab gerendert (scripts/prerender.ts) und im
// Browser per hydrateRoot übernommen. Während dieser Übernahme muss der erste
// Render exakt dem vorab erzeugten HTML entsprechen. Komponenten, die beim
// ersten Render Browser-Zustand lesen (localStorage, matchMedia …), nehmen
// solange den Standardwert und übernehmen den echten Wert erst im useEffect.

let hydrating = false;

/** true nur während des allerersten Renders über vorab gerendertem HTML. */
export function isHydrating(): boolean {
  return hydrating;
}

/** Von main.tsx gesetzt: vor hydrateRoot auf true, nach dem ersten Commit auf false. */
export function setHydrating(value: boolean): void {
  hydrating = value;
}
