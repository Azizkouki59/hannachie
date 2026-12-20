# Plan: Startseite vorab rendern (schnellerer Seitenaufbau auf dem Handy)

> **Status: umgesetzt (Dezember 2026).** Gemessen lokal, Lighthouse Mobil mit
> echter Drosselung (`--throttling-method=devtools`), je 3 Läufe:
>
> | | Vorher | Nachher |
> |---|---|---|
> | Performance | 75–76 | 89–91 |
> | LCP (Überschrift sichtbar) | 3,9–4,1 s | 2,3–2,5 s |
> | Total Blocking Time | 160–190 ms | 220 ms |
>
> Die etwas höhere Blocking Time kommt vom Übernehmen (Hydration) der ~1.500
> Elemente; per `startTransition` in kleine Häppchen aufgeteilt.
> Verbleibende Layout-Verschiebung (CLS ≈ 0,04) stammt vom Nachladen der
> Schrift (war vorher schon so).
>
> Wichtige Stellen: `src/entry-server.tsx`, `src/lib/hydration.ts`,
> `src/main.tsx`, `scripts/prerender.ts` (`withPrerenderedApp`),
> `dist/app-shell.html` für alle Adressen ohne eigene Datei (worker.ts, server.ts).
> Die Abschnitte Bewertungen und Anfrageformular werden vor `hydrateRoot`
> geladen (`preloadHomepageSections`), sonst baut React sie neu.

## Problem

Die Startseite wird komplett im Browser gebaut. Das HTML enthält nur einen
versteckten Platzhalter (`.boot-fallback`, erst nach 4 s sichtbar). Der Besucher
sieht nichts, bis React, framer-motion und der Seitencode geladen und
ausgeführt sind.

Gemessen (Lighthouse, Mobil, Dezember 2026):

| Messwert | Live | Lokal |
|---|---|---|
| Performance | 70 | 67–70 |
| LCP (Überschrift sichtbar) | 3,5 s | 4,4 s |
| davon „Render Delay" | 2,9 s | 3,9 s |
| Total Blocking Time | 640 ms | 390–490 ms |

Fast die gesamte LCP-Zeit ist Warten auf JavaScript. Das Ausblenden der
Hero-Animation allein brachte messbar nichts (getestet und wieder rückgängig gemacht).

## Ziel

Die Startseite kommt als fertiges HTML an. React übernimmt die vorhandene Seite
per `hydrateRoot`, statt sie neu zu bauen. Erwartung: LCP auf dem Handy etwa
**1,2–1,8 s** (ungefähr so schnell wie First Contentful Paint), Performance-Score
ca. 85–95. Die tatsächlichen Werte werden nach der Umsetzung gemessen.

## Was die Umsetzung schwierig macht (aus dem Code)

1. **Admin-Inhalte kommen zur Laufzeit.** `useSiteContent()` / `useSiteStatus()`
   (`src/lib/useSiteStatus.ts`) holen Texte, Schalter (z. B.
   `content.sections.showBrands`) und Öffnungszeiten aus KV über `/api` und
   cachen sie in `localStorage`. Ein beim Build erzeugtes HTML kennt nur die
   Standardwerte.
2. **Zeitabhängige Anzeigen.** `AvailabilityBadge` („Morgen ab 08:00 Uhr
   erreichbar") hängt von der aktuellen Uhrzeit ab (`src/lib/siteStatus.ts`).
3. **Browser-Zustand beim ersten Render.** `ConsentProvider`
   (`src/lib/consent.tsx:52`) liest `localStorage` im `useState`-Initialwert;
   `ThemeProvider` hängt von Hell/Dunkel ab; 34 Dateien in `components`/`lib`
   greifen auf `window`/`document`/`localStorage` zu.
4. **Next.js-Shims** (`src/shims/next-*.tsx`, `useLocationState`) müssen auch
   ohne `window` funktionieren.
5. **Cloudflare Worker.** Die Seite läuft als Worker mit Static Assets
   (`worker.ts`). Rendern bei jeder Anfrage kostet CPU-Zeit (Free-Plan: 10 ms pro
   Anfrage), dafür reicht es für eine Seite mit ~1.500 Elementen vermutlich nicht.

Jeder Unterschied zwischen dem vorab erzeugten HTML und dem ersten Render im
Browser führt zu einem Hydration-Fehler. React baut die Seite dann trotzdem
neu, und der Geschwindigkeitsgewinn ist weg.

## Empfohlener Weg: beim Build vorab rendern (SSG) + hydrateRoot

Kein Rendern pro Anfrage, also keine Worker-CPU-Kosten und kein Risiko für den
laufenden Betrieb. Nur die Startseite (`/`). Andere Seiten bleiben, wie sie sind.

### Schritt 1 — Ein „Erster Render" der überall gleich ist
- Einen kleinen Hook `useHydrated()` einführen (`false` beim Server-Render und
  beim ersten Client-Render, danach `true`).
- Alles, was von Uhrzeit, `localStorage`, Hell/Dunkel oder Live-Daten abhängt,
  rendert vor der Hydration einen festen Standardwert und aktualisiert sich
  danach per `useEffect`:
  - `useSiteStatus`/`useSiteContent`: Startwert = eingebauter Standard-Inhalt;
    gecachte bzw. geladene KV-Werte erst nach dem Mount übernehmen.
  - `AvailabilityBadge`: neutraler Text (z. B. „Mo–Fr 8–18 Uhr · WhatsApp
    jederzeit") vor der Hydration, dann der Live-Status.
  - `ConsentProvider`: `localStorage` erst im `useEffect` lesen (Banner wird ohnehin
    erst danach gezeigt).
  - Theme: Die Dunkelmodus-Klasse setzt weiterhin das kleine Inline-Skript in
    `index.html` vor dem ersten Paint. React-Zustand erst nach dem Mount.
- `window`/`document`-Zugriffe im Render-Pfad in `useEffect` verschieben bzw. mit
  `typeof window` absichern (die 34 Dateien einzeln prüfen; viele sind nur in
  Event-Handlern und damit unkritisch).

### Schritt 2 — Server-Einstieg
- `src/entry-server.tsx`: `renderToString(<App initialPath="/" />)` mit den
  Providern aus `App.tsx`.
- `useLocationState` (`src/shims/next-navigation.ts`) bekommt den Pfad als
  Startwert, statt `window.location` zu lesen.
- Zweiter Vite-Build: `vite build --ssr src/entry-server.tsx --outDir dist-ssr`.

### Schritt 3 — Prerender-Skript erweitern
- `scripts/prerender.ts` setzt für `/` das echte React-HTML in `<div id="root">`
  ein (statt des versteckten `.boot-fallback`). Die bisherigen Bot-Inhalte für
  die anderen Seiten bleiben unverändert.
- JSON-LD, Titel, Canonical bleiben wie heute.

### Schritt 4 — Client
- `src/main.tsx`: wenn `#root` vorgerendertes HTML enthält → `hydrateRoot`,
  sonst wie bisher `createRoot`.
- Hero-Animationen (`initial={{ opacity: 0 }}`) für vorgerenderte Inhalte
  abschalten (`initial={false}` wenn hydriert wird), sonst blinkt die
  Überschrift kurz weg.
- `onRecoverableError` loggen, damit Hydration-Fehler auffallen.

### Schritt 5 — Prüfen
- Test, der `renderToString` für `/` ausführt und ohne Fehler durchläuft.
- In Chromium: keine Hydration-Warnungen in der Konsole, Hell- und
  Dunkelmodus, mit und ohne gespeicherte Einwilligung, mit vom Admin
  geänderten Inhalten.
- Lighthouse Mobil vorher/nachher (lokal und nach dem Deploy live).
- Screenshots Desktop + Mobil vergleichen (darf sich optisch nicht ändern).

## Bekannter Kompromiss

Wenn im Admin Texte der Startseite geändert wurden, sieht der Besucher kurz den
Standardtext und dann den geänderten (wenige hundert Millisekunden nach dem
Laden). Wenn das stört, als Ausbaustufe:

**Ausbaustufe (optional): neu rendern beim Speichern im Admin.**
Beim Speichern im Admin rendert der Worker die Startseite einmal mit dem neuen
Inhalt und legt das HTML in KV ab; `worker.ts` liefert für `/` dieses HTML aus.
Das kostet CPU-Zeit nur beim Speichern, nicht bei jedem Besuch. Voraussetzung:
Cloudflare-Plan mit genug CPU-Zeit für einen Render-Vorgang.

## Alternative mit weniger Aufwand (kleinerer Gewinn)

Ohne Vorab-Rendern: Code-Splitting der Startseite (framer-motion und Abschnitte
unterhalb des sichtbaren Bereichs nachladen, `repairRequest` nur bei Bedarf).
Spart ~70 KB JavaScript und etwas Blocking Time, aber die Überschrift wartet
weiterhin auf JavaScript. Geschätzt nur 0,3–0,8 s schneller.

## Aufwand und Risiko

- Umfang: Schritte 1–5 ca. 1–2 Arbeitstage, davon der Großteil Schritt 1.
- Risiko: mittel. Hauptgefahr sind übersehene Hydration-Unterschiede. Die
  Absicherung ist der Fallback in `main.tsx` und die Prüfung in Schritt 5;
  im schlimmsten Fall verhält sich die Seite wie heute.
- Rückweg: Prerender-Schritt für `/` abschalten → wieder reines Client-Rendering.
