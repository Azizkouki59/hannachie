import { Component, type ErrorInfo, type ReactNode } from "react";
import { business } from "@/data/site";

/**
 * Last line of defence around the whole app (providers, Navbar, Footer, widgets).
 * Without it, any error outside <main>'s boundary unmounts everything → blank page.
 * The fallback uses no context, router or provider, so it renders whatever failed.
 */
export default class RootErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("App crashed:", error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <AppFallback />;
  }
}

export function AppFallback() {
  return (
    <div role="alert" className="min-h-screen bg-white text-[#161b22] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md text-center">
        <p className="text-[28px] font-semibold italic text-[#1846a3]" translate="no">
          Hannachi
        </p>
        <p className="mt-1 text-[14px] text-[#535c68]">Elektrohaushaltsgeräte &amp; Ersatzteile · {business.city}</p>
        <h1 className="mt-8 text-[22px] font-semibold">Die Seite konnte nicht vollständig geladen werden.</h1>
        <p className="mt-2 text-[16px] leading-relaxed text-[#535c68]">
          Bitte laden Sie die Seite neu. Sie erreichen uns natürlich auch direkt:
        </p>
        <div className="mt-6 grid gap-2.5">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="min-h-[48px] cursor-pointer rounded-[8px] bg-[#1846a3] px-5 text-[16px] font-medium text-white"
          >
            Seite neu laden
          </button>
          <a href={business.phoneHref} className="flex min-h-[48px] items-center justify-center rounded-[8px] border border-[#161b22]/20 px-5 text-[16px] font-medium">
            Anrufen: {business.phoneDisplay}
          </a>
          <a
            href={business.whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[48px] items-center justify-center rounded-[8px] border border-[#161b22]/20 px-5 text-[16px] font-medium"
          >
            WhatsApp schreiben
          </a>
        </div>
      </div>
    </div>
  );
}
