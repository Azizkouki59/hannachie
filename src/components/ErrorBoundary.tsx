import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, Home, RotateCcw, RefreshCw, Phone } from "lucide-react";
import { business } from "@/data/site";

type Props = {
  children: ReactNode;
  resetKey?: string;
};

type State = {
  hasError: boolean;
  autoRetryCount: number;
};

const CHUNK_RELOAD_KEY = "hannachi-eb-chunk-reload";

function isRecoverableChunkError(error: Error): boolean {
  const msg = String(error?.message || error || "");
  return (
    msg.includes("Failed to fetch dynamically imported module") ||
    msg.includes("Importing a module script failed") ||
    msg.includes("Loading chunk") ||
    msg.includes("ChunkLoadError") ||
    msg.includes("error loading dynamically imported module")
  );
}

function isTransientDomMutationError(error: Error): boolean {
  const msg = String(error?.message || error || "");
  return (
    error?.name === "NotFoundError" ||
    msg.includes("removeChild") ||
    msg.includes("insertBefore")
  );
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, autoRetryCount: 0 };

  static getDerivedStateFromError(): Partial<State> {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: Props) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, autoRetryCount: 0 });
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error("UI ErrorBoundary caught an error:", error, info);
    }

    // Auto-recover silently from browser-translate DOM mutations (up to 2 tries)
    if (isTransientDomMutationError(error) && this.state.autoRetryCount < 2) {
      window.setTimeout(() => {
        this.setState((prev) => ({
          hasError: false,
          autoRetryCount: prev.autoRetryCount + 1,
        }));
      }, 40);
      return;
    }

    // Auto-reload once if a stale lazy chunk failed to load after an update
    if (isRecoverableChunkError(error) && typeof window !== "undefined") {
      try {
        const lastReload = Number(
          window.sessionStorage.getItem(CHUNK_RELOAD_KEY) || "0"
        );
        if (Date.now() - lastReload > 15_000) {
          window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
          window.location.reload();
        }
      } catch {
        // Fall through to recovery card
      }
    }
  }

  private handleRetry = () => {
    this.setState({ hasError: false, autoRetryCount: 0 });
  };

  private handleGoHome = () => {
    this.setState({ hasError: false, autoRetryCount: 0 });
    window.history.pushState(null, "", "/");
    window.dispatchEvent(new PopStateEvent("popstate"));
  };

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <section className="container-page py-16 sm:py-24">
        <div className="mx-auto max-w-xl rounded-[22px] border border-primary/12 dark:border-white/10 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-card">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent dark:bg-accent/20 dark:text-accent-light">
              <AlertTriangle size={22} aria-hidden />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-primary dark:text-slate-100">
                Ansicht kurz unterbrochen
              </h1>
              <p className="text-xs text-ink-muted dark:text-slate-400">
                Bitte versuchen Sie es noch einmal – Ihre Daten bleiben sicher.
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={this.handleRetry}
              className="btn-primary w-full sm:w-auto"
            >
              <RefreshCw size={16} aria-hidden />
              <span>Erneut versuchen</span>
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="btn-ghost w-full sm:w-auto"
            >
              <RotateCcw size={16} aria-hidden />
              <span>Seite neu laden</span>
            </button>
            <button
              type="button"
              onClick={this.handleGoHome}
              className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl border border-primary/15 dark:border-white/15 px-4 py-3 text-sm font-semibold text-primary dark:text-slate-200 hover:bg-primary/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
            >
              <Home size={16} aria-hidden />
              <span>Zur Startseite</span>
            </button>
          </div>

          <div className="mt-5 pt-4 border-t border-black/[0.08] dark:border-white/10 flex items-center justify-between text-xs text-ink-muted dark:text-slate-400">
            <span>Direkter Kontakt:</span>
            <a
              href={business.phoneHref}
              className="inline-flex items-center gap-1.5 font-semibold text-accent dark:text-accent-light hover:underline"
            >
              <Phone size={14} aria-hidden />
              <span dir="ltr" translate="no" className="notranslate">
                {business.phoneDisplay}
              </span>
            </a>
          </div>
        </div>
      </section>
    );
  }
}
