import { lazy, type ComponentType } from "react";

// Resilient lazy loader: retries transient dynamic import errors automatically
// instead of throwing into ErrorBoundary during dev/deploy refreshes.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>
) {
  return lazy<T>(async () => {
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
        return mod;
      } catch (err) {
        lastError = err;
        if (attempt < 2) {
          await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
        }
      }
    }
    throw lastError;
  });
}
