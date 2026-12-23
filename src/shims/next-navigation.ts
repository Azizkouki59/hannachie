import { useEffect, useState } from "react";
import { flushSync } from "react-dom";

const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

/* ── Seitenwechsel mit View Transitions ─────────────────────────────────
   Der Router ist ein schlanker pushState-Shim. Für den Wechsel zwischen
   Seiten wird der neue Zustand synchron gerendert (flushSync), damit der
   Browser einen alten und einen fertigen neuen Schnappschuss hat. Vorher
   wird der Code der Zielseite geladen (max. ROUTE_PRELOAD_WAIT_MS), sonst
   würde nur der leere Suspense-Platzhalter eingeblendet. Ohne API-Support
   oder bei "Bewegung reduzieren" wechselt die Seite sofort. */
type RoutePreloader = (pathname: string) => Promise<unknown> | undefined;

let routePreloader: RoutePreloader | null = null;
let navToken = 0;
let renderedPath = typeof window !== "undefined" ? window.location.pathname : "/";
const ROUTE_PRELOAD_WAIT_MS = 600;

export function setRoutePreloader(fn: RoutePreloader | null) {
  routePreloader = fn;
}

function preloadPath(pathname: string): Promise<unknown> {
  try {
    return Promise.resolve(routePreloader?.(pathname)).catch(() => undefined);
  } catch {
    return Promise.resolve();
  }
}

/** Lädt den Code einer internen Zielseite vor (Hover, Fokus, Touch). */
export function preloadRoute(href: string) {
  if (typeof window === "undefined") return;
  try {
    const url = new URL(href, window.location.origin);
    if (url.origin !== window.location.origin || url.pathname === renderedPath) return;
    void preloadPath(url.pathname);
  } catch {
    // Ignore malformed URLs
  }
}

function canAnimateRouteChange() {
  return (
    typeof document.startViewTransition === "function" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/* Scrollposition selbst verwalten: der Browser würde sie beim Zurückgehen
   verzögert wiederherstellen und dabei mit dem Seitenwechsel kollidieren.
   Jeder Verlaufseintrag merkt sich seine Position; Zurück/Vor springt
   dorthin, neue Seiten beginnen oben. */
function rememberScroll() {
  try {
    window.history.replaceState({ ...(window.history.state ?? {}), scrollY: window.scrollY }, "");
  } catch {
    // Ignore history state errors
  }
}

function commitRouteChange(apply: () => void, hasHash: boolean, restoreY?: number) {
  flushSync(() => {
    apply();
    notify();
  });
  renderedPath = window.location.pathname;
  if (hasHash) return;
  window.scrollTo({ top: restoreY ?? 0, left: 0, behavior: "instant" as ScrollBehavior });
  if (restoreY === undefined) {
    document.getElementById("main")?.focus({ preventScroll: true });
  }
}

async function changeRoute(
  pathname: string,
  apply: () => void,
  hasHash: boolean,
  restoreY?: number
) {
  const token = ++navToken;
  if (!canAnimateRouteChange()) {
    commitRouteChange(apply, hasHash, restoreY);
    return;
  }
  await Promise.race([
    preloadPath(pathname),
    new Promise((resolve) => window.setTimeout(resolve, ROUTE_PRELOAD_WAIT_MS)),
  ]);
  // Ein späterer Klick hat diesen Wechsel überholt.
  if (token !== navToken) return;
  document.startViewTransition(() => commitRouteChange(apply, hasHash, restoreY));
}

if (typeof window !== "undefined") {
  if ("scrollRestoration" in window.history) {
    window.history.scrollRestoration = "manual";
  }
  window.addEventListener("popstate", (event) => {
    const saved = (event.state as { scrollY?: unknown } | null)?.scrollY;
    if (window.location.pathname === renderedPath) {
      notify();
      if (typeof saved === "number" && !window.location.hash) {
        window.scrollTo({ top: saved, left: 0, behavior: "instant" as ScrollBehavior });
      }
      return;
    }
    void changeRoute(
      window.location.pathname,
      () => {},
      Boolean(window.location.hash),
      typeof saved === "number" ? saved : 0
    );
  });
}

export function navigateTo(href: string) {
  if (typeof window === "undefined") return;
  const trimmed = href.trim();
  if (!trimmed || trimmed.startsWith("//") || trimmed.startsWith("/\\")) return;

  try {
    const url = new URL(trimmed, window.location.origin);
    if (url.origin !== window.location.origin) return;

    const next = url.pathname + url.search + url.hash;
    if (url.pathname !== renderedPath) {
      rememberScroll();
      void changeRoute(
        url.pathname,
        () => window.history.pushState({}, "", next),
        Boolean(url.hash)
      );
      return;
    }

    rememberScroll();
    window.history.pushState({}, "", next);
    notify();

    if (url.hash) {
      const id = url.hash.slice(1);
      requestAnimationFrame(() => {
        const el = document.getElementById(id);
        if (el) {
          el.scrollIntoView({ behavior: "smooth" });
        }
      });
    }
  } catch {
    // Ignore malformed navigation URLs
  }
}

export function updateUrlSearchParams(
  updates: Record<string, string | null | undefined>,
  options?: { replace?: boolean }
) {
  if (typeof window === "undefined") return;

  try {
    const params = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(updates)) {
      if (value === null || value === undefined || value === "") {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    }

    const search = params.toString();
    const nextSearch = search ? `?${search}` : "";
    const currentUrl =
      (window.location.pathname || "/") +
      window.location.search +
      window.location.hash;
    const nextUrl =
      (window.location.pathname || "/") + nextSearch + window.location.hash;

    if (nextUrl === currentUrl) return;

    if (options?.replace) {
      window.history.replaceState({}, "", nextUrl);
    } else {
      rememberScroll();
      window.history.pushState({}, "", nextUrl);
    }
    notify();
  } catch {
    // Ignore malformed URL updates
  }
}

export function useLocationState() {
  const [loc, setLoc] = useState(() => ({
    pathname: typeof window !== "undefined" ? window.location.pathname || "/" : "/",
    search: typeof window !== "undefined" ? window.location.search : "",
    hash: typeof window !== "undefined" ? window.location.hash : "",
  }));

  useEffect(() => {
    const update = () => {
      setLoc({
        pathname: window.location.pathname || "/",
        search: window.location.search,
        hash: window.location.hash,
      });
    };
    listeners.add(update);
    return () => {
      listeners.delete(update);
    };
  }, []);

  return loc;
}

export function usePathname(): string {
  return useLocationState().pathname;
}

export function useSearchParams(): URLSearchParams {
  return new URLSearchParams(useLocationState().search);
}

export class NotFoundError extends Error {
  constructor() {
    super("NEXT_NOT_FOUND");
  }
}

export function notFound(): never {
  throw new NotFoundError();
}
