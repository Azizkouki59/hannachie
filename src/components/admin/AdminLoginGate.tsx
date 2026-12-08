"use client";
import React from "react";
import { ArrowLeft, Eye, EyeOff, KeyRound, Moon, Sun } from "lucide-react";
import Link from "@/shims/next-link";
import { business } from "@/data/site";

interface Props {
  pinInput: string;
  onPinChange: (value: string) => void;
  showPassword: boolean;
  onToggleShowPassword: () => void;
  authError: string | null;
  authLoading: boolean;
  onSubmit: (e: React.FormEvent) => void;
  isDark: boolean;
  onToggleTheme: () => void;
}

export default function AdminLoginGate({
  pinInput,
  onPinChange,
  showPassword,
  onToggleShowPassword,
  authError,
  authLoading,
  onSubmit,
  isDark,
  onToggleTheme,
}: Props) {
  return (
    <div className="min-h-screen bg-surface dark:bg-slate-950 text-ink dark:text-slate-100 flex flex-col justify-between p-4 sm:p-8">
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary/75 dark:text-slate-300 hover:text-accent dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Zurück zur Website
        </Link>
        <div className="flex items-center gap-2.5">
          <span translate="no" className="notranslate hidden sm:inline text-xs font-medium text-ink-muted tabular-nums">
            Hannachi Fachhandel · Osnabrück
          </span>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? "Hellmodus aktivieren" : "Dunkelmodus aktivieren"}
            aria-pressed={isDark}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-primary/[0.1] dark:border-white/12 bg-white dark:bg-slate-900 text-primary/70 dark:text-slate-300 hover:text-accent dark:hover:text-white transition-colors cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <div className="max-w-md w-full mx-auto my-8 bg-white dark:bg-slate-900 border border-primary/[0.08] dark:border-white/10 rounded-[28px] p-7 sm:p-9 shadow-[0_8px_32px_rgba(11,28,61,0.06)]">
        <div className="mb-7 space-y-3">
          <div className="inline-flex flex-col items-stretch whitespace-nowrap">
            <span
              dir="ltr"
              translate="no"
              style={{ fontFamily: '"Georgia", "Times New Roman", Times, serif' }}
              className="notranslate select-none italic font-bold tracking-[-0.015em] text-[30px] sm:text-[32px] leading-[0.95] text-[#003399] dark:text-white"
            >
              Hannachi
            </span>
            <span
              aria-hidden="true"
              className="mt-[4px] h-[2px] w-full rounded-full bg-gradient-to-r from-[#003399] via-[#0055D4] to-[#60A5FA] dark:from-[#38BDF8] dark:via-[#60A5FA] dark:to-white/90"
            />
            <span
              aria-hidden="true"
              className="mt-[4px] text-[9px] font-bold uppercase tracking-[0.14em] leading-none text-[#003399]/90 dark:text-sky-200/90 select-none"
            >
              Auftragsbuch · Admin
            </span>
          </div>
          <h1 className="pt-1 text-xl font-bold text-primary dark:text-white tracking-tight">
            Admin-Anmeldung
          </h1>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin-pin-input"
              className="block text-sm font-semibold text-primary dark:text-slate-200 mb-1.5"
            >
              Passwort
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="admin-pin-input"
                type={showPassword ? "text" : "password"}
                value={pinInput}
                onChange={(e) => onPinChange(e.target.value)}
                placeholder="Passwort eingeben"
                autoComplete="current-password"
                autoFocus
                className="w-full min-h-[48px] pl-10 pr-12 py-2.5 rounded-xl bg-surface dark:bg-slate-950 border border-primary/[0.12] dark:border-white/15 text-base font-mono text-primary dark:text-white focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-colors"
              />
              <button
                type="button"
                onClick={onToggleShowPassword}
                aria-label={showPassword ? "Passwort verbergen" : "Passwort anzeigen"}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full text-ink-muted hover:text-primary dark:hover:text-white transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {authError && (
              <p role="alert" dir="auto" className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">
                {authError}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={authLoading}
            className="w-full min-h-[48px] py-2.5 px-6 rounded-full bg-accent hover:bg-accent-hover disabled:opacity-60 text-white font-semibold text-sm sm:text-base transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            <span>{authLoading ? "Wird geprüft…" : "Anmelden"}</span>
          </button>
        </form>
      </div>

      <div translate="no" className="notranslate max-w-5xl w-full mx-auto text-center text-xs text-ink-muted">
        {business.name} · {business.street}, {business.zip} {business.city}
      </div>
    </div>
  );
}
