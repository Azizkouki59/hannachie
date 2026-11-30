import { useEffect, useState } from "react";
import { resolveLiveStatus, type ResolvedLiveStatus, type SiteStatus } from "@/lib/siteStatus";

// One request per page load, shared by every component that shows the status.
let cached: SiteStatus | null = null;
let inflight: Promise<SiteStatus | null> | null = null;
const listeners = new Set<(s: SiteStatus | null) => void>();

function loadSiteStatus(): Promise<SiteStatus | null> {
  if (cached) return Promise.resolve(cached);
  if (!inflight) {
    inflight = fetch("/api/site-status", { headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { ok?: boolean; status?: SiteStatus } | null) => {
        cached = data?.ok && data.status ? data.status : null;
        return cached;
      })
      .catch(() => null)
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

/** Lets the admin preview update the public widgets instantly after saving. */
export function publishSiteStatus(status: SiteStatus): void {
  cached = status;
  listeners.forEach((fn) => fn(status));
}

export function useSiteStatus(): SiteStatus | null {
  const [status, setStatus] = useState<SiteStatus | null>(cached);
  useEffect(() => {
    let alive = true;
    listeners.add(setStatus);
    void loadSiteStatus().then((s) => {
      if (alive) setStatus(s);
    });
    return () => {
      alive = false;
      listeners.delete(setStatus);
    };
  }, []);
  return status;
}

/** Resolved status that also re-evaluates every minute (opening hours). */
export function useLiveStatus(): ResolvedLiveStatus | null {
  const status = useSiteStatus();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  if (!now) return null;
  return resolveLiveStatus(status, now);
}
