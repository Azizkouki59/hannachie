import { startTransition, useEffect, type ReactNode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App.tsx";
import RootErrorBoundary from "./components/RootErrorBoundary.tsx";
import { setHydrating } from "./lib/hydration.ts";
import { preloadHomepageSections } from "./components/HomepageClient.tsx";
import "./index.css";

if (typeof window !== "undefined") {
  // Guard React against DOM mutations from browser extensions & Chrome Auto-Translate
  // (prevents NotFoundError: Failed to execute 'removeChild'/'insertBefore' crashes).
  if (typeof Node === "function" && Node.prototype) {
    const originalRemoveChild = Node.prototype.removeChild;
    Node.prototype.removeChild = function <T extends Node>(child: T): T {
      if (child && child.parentNode !== this) {
        return child;
      }
      return originalRemoveChild.apply(this, arguments as unknown as [T]) as T;
    };

    const originalInsertBefore = Node.prototype.insertBefore;
    Node.prototype.insertBefore = function <T extends Node>(
      newNode: T,
      referenceNode: Node | null
    ): T {
      if (referenceNode && referenceNode.parentNode !== this) {
        return newNode;
      }
      return originalInsertBefore.apply(
        this,
        arguments as unknown as [T, Node | null]
      ) as T;
    };
  }

  // Recover gracefully if Vite encounters a stale dynamic chunk after a deployment or restart.
  window.addEventListener("vite:preloadError", (event) => {
    event.preventDefault();
    try {
      const key = "hannachi-vite-preload-reload";
      const last = Number(window.sessionStorage.getItem(key) || "0");
      if (Date.now() - last > 15_000) {
        window.sessionStorage.setItem(key, String(Date.now()));
        window.location.reload();
      }
    } catch {
      window.location.reload();
    }
  });

  const win = window as Window & { gm_authFailure?: () => void };
  win.gm_authFailure = () => {
    window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
  };

  const origError = console.error;
  console.error = (...args: unknown[]) => {
    origError.apply(console, args);
    const msg = args.map((a) => String(a)).join(" ");
    if (msg.includes("OverQuotaMapError") || msg.includes("QuotaExceededError")) {
      window.dispatchEvent(new CustomEvent("gmp-quota-exceeded"));
    }
  };
}

/** Beendet den Übernahme-Modus nach dem ersten Commit (siehe lib/hydration.ts). */
function HydrationDone({ children }: { children: ReactNode }) {
  useEffect(() => {
    setHydrating(false);
  }, []);
  return children;
}

const rootEl = document.getElementById("root");
if (rootEl) {
  const app = (
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  );

  // Vorab gerendertes HTML (nur Startseite, siehe scripts/prerender.ts) wird
  // übernommen statt neu gebaut. Nur wenn es zur aufgerufenen Adresse passt:
  // der Worker liefert für unbekannte Adressen die leere App-Hülle aus.
  if (rootEl.dataset.ssr && rootEl.dataset.ssr === window.location.pathname) {
    // Erst die nachgeladenen Abschnitte (Bewertungen, Formular) laden, damit
    // React alles in einem Durchgang übernimmt. Die Seite ist bis dahin schon
    // sichtbar; schlägt das Laden fehl, übernimmt React trotzdem.
    void preloadHomepageSections()
      .catch(() => undefined)
      .then(() => {
        setHydrating(true);
        // Als Transition: React übernimmt die Seite in kleinen Häppchen und
        // blockiert den Browser nicht am Stück (weniger Total Blocking Time).
        startTransition(() => {
          hydrateRoot(rootEl, <HydrationDone>{app}</HydrationDone>, {
            onRecoverableError(error, info) {
              console.warn("[hydration]", error, info?.componentStack);
            },
          });
        });
      });
  } else {
    createRoot(rootEl).render(app);
  }

  // Bot-Text (für Suchmaschinen/KI ohne JavaScript) außerhalb von #root
  // entfernen, sobald die App läuft.
  document.querySelectorAll("body > .boot-fallback").forEach((el) => el.remove());
}
