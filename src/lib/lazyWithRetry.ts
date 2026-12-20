import {
  createElement,
  lazy,
  useState,
  type ComponentProps,
  type ComponentType,
} from "react";

// Resilient lazy loader: retries transient dynamic import errors automatically
// instead of throwing into ErrorBoundary during dev/deploy refreshes.
//
// `preload()` lädt den Code vorab. Ist er schon geladen, rendert die
// Komponente ihn direkt ohne Suspense. Das braucht die vorab gerenderte
// Startseite: main.tsx lädt die nachgeladenen Abschnitte vor hydrateRoot, damit
// React sie im selben Durchgang übernimmt, statt sie neu zu bauen.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>
) {
  let loaded: T | null = null;
  let pending: Promise<{ default: T }> | null = null;

  const load = () => {
    pending ??= (async () => {
      let lastError: unknown;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const mod = await importer();
          // After a redeploy Vite's preload handler (see main.tsx) can resolve a
          // missing chunk as `undefined` instead of rejecting. Turn that into the
          // standard chunk error so the retry and ErrorBoundary auto-reload kick in.
          if (!mod || !mod.default) {
            throw new Error("Failed to fetch dynamically imported module (stale chunk)");
          }
          loaded = mod.default;
          return mod;
        } catch (err) {
          lastError = err;
          if (attempt < 2) {
            await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
          }
        }
      }
      pending = null;
      throw lastError;
    })();
    return pending;
  };

  const LazyComponent = lazy<T>(load);

  function LazyWithRetry(props: ComponentProps<T>) {
    // Pro Instanz einmal festlegen, sonst würde der Wechsel von Lazy zu direkt
    // die Komponente neu einhängen.
    const [direct] = useState(() => loaded);
    return createElement(direct ?? LazyComponent, props);
  }

  return Object.assign(LazyWithRetry, {
    preload: (): Promise<void> => load().then(() => undefined),
  });
}
