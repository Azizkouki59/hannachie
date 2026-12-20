// Server-Einstieg für das Vorab-Rendern der Startseite beim Build
// (scripts/prerender.ts). Läuft in Node, nicht im Browser.
// `prerenderToNodeStream` wartet – anders als renderToString – auch auf
// nachgeladene Abschnitte (React.lazy / Suspense) und rendert sie mit.
import { prerenderToNodeStream } from "react-dom/static";
import App from "./App.tsx";
import RootErrorBoundary from "./components/RootErrorBoundary.tsx";

export async function renderHome(): Promise<string> {
  const { prelude } = await prerenderToNodeStream(
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>,
    // Alles in einem Stück ausgeben: keine nachgereichten Abschnitte mit
    // Inline-Skripten (die würde die Content-Security-Policy blockieren).
    { progressiveChunkSize: Number.POSITIVE_INFINITY }
  );
  const chunks: Buffer[] = [];
  for await (const chunk of prelude) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks).toString("utf8");
}
