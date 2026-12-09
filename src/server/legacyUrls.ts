// Alte Adressen (frühere Website bei netcup u. a.) sauber abräumen.
//
// Wird von worker.ts nur aufgerufen, wenn es unter der Adresse KEINE Datei
// gibt. Ergebnis:
//  - "spa":      gültige App-Route ohne eigene HTML-Datei (z. B. /admin)
//  - "redirect": alte Adresse mit erkennbarem Thema → 301 auf die neue Seite
//                (Google überträgt das Ranking und ersetzt die alte Adresse)
//  - "gone":     alles andere → 410 Gone (Google entfernt die Adresse schnell
//                aus dem Index, statt sie als Duplikat der Startseite zu führen)

export type LegacyResolution =
  | { type: "spa" }
  | { type: "redirect"; to: string }
  | { type: "gone" };

/** Routen, die die React-App selbst darstellt, ohne vorgerenderte Datei. */
const SPA_ROUTES = new Set(["/admin", "/simulator"]);

/** Reihenfolge zählt: spezifische Themen vor allgemeinen. */
const TOPIC_REDIRECTS: Array<[RegExp, string]> = [
  [/impressum|imprint/, "/impressum"],
  [/datenschutz|privacy|dsgvo/, "/datenschutz"],
  [/wasch|waesche|wäsche|trockner/, "/leistungen/waschmaschinen"],
  [/spuel|spül|geschirr/, "/leistungen/geschirrspueler"],
  [/kuehl|kühl|gefrier/, "/leistungen/kuehlschraenke"],
  [/backofen|backoefen|backöfen|herd|ofen|kochfeld/, "/leistungen/backoefen"],
  [/bewertung|rezension|referenz|review/, "/kundenbewertungen"],
  [/ueber|über|about|team|geschichte|firma/, "/ueber-uns"],
  [/anfrage|formular|auftrag/, "/anfrage"],
  [/kontakt|contact|anfahrt|oeffnungszeit|öffnungszeit|standort/, "/kontakt"],
  [/ersatzteil|reparatur|service|leistung|geraet|gerät|shop|produkt|angebot|kundendienst|elektro/, "/leistungen"],
  [/^\/(index|home|start|startseite|default|main)(\.[a-z0-9]+)?$/, "/"],
];

export function resolveLegacyPath(pathname: string): LegacyResolution {
  let path: string;
  try {
    path = decodeURIComponent(pathname).toLowerCase();
  } catch {
    path = pathname.toLowerCase();
  }
  if (path.length > 1 && path.endsWith("/")) path = path.replace(/\/+$/, "") || "/";

  if (SPA_ROUTES.has(path)) return { type: "spa" };

  for (const [pattern, to] of TOPIC_REDIRECTS) {
    if (pattern.test(path) && to !== path) return { type: "redirect", to };
  }
  return { type: "gone" };
}
