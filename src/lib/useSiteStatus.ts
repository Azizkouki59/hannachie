import { useEffect, useState } from "react";
import { business } from "@/data/site";
import {
  DEFAULT_HOURS,
  DEFAULT_SITE_CONTENT,
  activeAnnouncement,
  formatHoursSummary,
  normalizeSiteContent,
  resolveLiveStatus,
  upcomingVacation,
  type ResolvedLiveStatus,
  type SiteContentConfig,
  type SiteStatus,
} from "@/lib/siteStatus";

// One shared status for every component on the page. It is refreshed in the
// background so a change made in the admin reaches visitors who already have
// the site open – without a reload.
const POLL_MS = 45_000;
const CHANNEL = "hannachi-site-status";

let cached: SiteStatus | null = null;
let inflight: Promise<SiteStatus | null> | null = null;
let lastFetch = 0;
const listeners = new Set<(s: SiteStatus | null) => void>();
let pollerStarted = false;
let channel: BroadcastChannel | null = null;

function emit(status: SiteStatus | null) {
  listeners.forEach((fn) => fn(status));
}

function sameStatus(a: SiteStatus | null, b: SiteStatus | null): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function fetchSiteStatus(): Promise<SiteStatus | null> {
  if (!inflight) {
    inflight = fetch("/api/site-status", { cache: "no-store", headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { ok?: boolean; status?: SiteStatus } | null) => {
        const next = data?.ok && data.status ? data.status : cached;
        lastFetch = Date.now();
        if (!sameStatus(next, cached)) {
          cached = next;
          emit(cached);
        }
        return cached;
      })
      .catch(() => cached)
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

function startPolling() {
  if (pollerStarted || typeof window === "undefined") return;
  pollerStarted = true;

  const refreshIfStale = () => {
    if (document.visibilityState === "visible" && Date.now() - lastFetch > 5_000) void fetchSiteStatus();
  };
  window.setInterval(() => {
    if (document.visibilityState === "visible") void fetchSiteStatus();
  }, POLL_MS);
  document.addEventListener("visibilitychange", refreshIfStale);
  window.addEventListener("focus", refreshIfStale);
  window.addEventListener("online", () => void fetchSiteStatus());

  // Other tabs of the same browser (e.g. admin in one tab, website in another).
  if ("BroadcastChannel" in window) {
    try {
      channel = new BroadcastChannel(CHANNEL);
      channel.onmessage = (e: MessageEvent<SiteStatus>) => {
        if (e.data && typeof e.data === "object") {
          cached = e.data;
          emit(cached);
        }
      };
    } catch {
      channel = null;
    }
  }
}

/** Lets the admin update the public widgets instantly after saving (this tab and other open tabs). */
export function publishSiteStatus(status: SiteStatus): void {
  cached = status;
  lastFetch = Date.now();
  emit(status);
  try {
    channel?.postMessage(status);
  } catch {
    // ignore
  }
}

export function useSiteStatus(): SiteStatus | null {
  const [status, setStatus] = useState<SiteStatus | null>(cached);
  useEffect(() => {
    let alive = true;
    listeners.add(setStatus);
    startPolling();
    if (cached) setStatus(cached);
    if (!cached || Date.now() - lastFetch > 5_000) {
      void fetchSiteStatus().then((s) => {
        if (alive) setStatus(s);
      });
    }
    return () => {
      alive = false;
      listeners.delete(setStatus);
    };
  }, []);
  return status;
}

/** Current time, re-evaluated every 30 s (opening hours, "bis 14:30" etc.). */
function useNow(): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

/** Resolved status that also re-evaluates over time (opening hours, end times). */
export function useLiveStatus(): ResolvedLiveStatus | null {
  const status = useSiteStatus();
  const now = useNow();
  if (!now) return null;
  return resolveLiveStatus(status, now);
}

/** Opening hours as one line, e.g. "Mo–Sa 08:00–18:00 Uhr" – follows the admin setting. */
export function useHoursSummary(): string {
  const status = useSiteStatus();
  return formatHoursSummary(status?.hours ?? DEFAULT_HOURS);
}

/** Announcement + upcoming vacation, both already filtered for expiry. */
export function useSiteNotices(): { announcement: string | null; upcomingVacation: string | null } {
  const status = useSiteStatus();
  const now = useNow();
  if (!now || !status) return { announcement: null, upcomingVacation: null };
  return {
    announcement: activeAnnouncement(status, now),
    upcomingVacation: upcomingVacation(status, now)?.label ?? null,
  };
}

/** Direct homepage & contact content overrides configured in the admin. */
export function useSiteContent(): SiteContentConfig {
  const status = useSiteStatus();
  return status?.content ? normalizeSiteContent(status.content) : DEFAULT_SITE_CONTENT;
}

function toTelHref(phoneText: string, fallbackHref: string): string {
  const digits = phoneText.replace(/[^\d+]/g, "");
  if (!digits || digits.length < 6) return fallbackHref;
  if (digits.startsWith("+")) return `tel:${digits}`;
  if (digits.startsWith("0")) return `tel:+49${digits.slice(1)}`;
  return `tel:${digits}`;
}

/** Resolves effective public phone & email (admin overrides take priority over fallbacks). */
export function useEffectiveContact(
  fallbackPhone: string = business.phoneDisplay,
  fallbackPhoneHref: string = business.phoneHref,
  fallbackEmail: string = business.email
): { phoneDisplay: string; phoneHref: string; email: string } {
  const content = useSiteContent();
  const phoneDisplay = content.contactPhone || fallbackPhone;
  const phoneHref = content.contactPhone ? toTelHref(content.contactPhone, fallbackPhoneHref) : fallbackPhoneHref;
  const email = content.contactEmail || fallbackEmail;
  return { phoneDisplay, phoneHref, email };
}
