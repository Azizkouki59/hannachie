import { useEffect, useState } from "react";
import { business } from "@/data/site";
import {
  DEFAULT_PARTS_SHOP_NOTE,
  normalizePartnersConfig,
  type PartnerItem,
  type PartnersConfig,
  type PartsShopPartnerConfig,
} from "@/lib/partners";
import type { SparePart } from "@/lib/spareParts";
import type { ApplianceItem } from "@/lib/appliances";

const PARTNERS_CHANNEL = "hannachi-partners";
const PARTS_CHANNEL = "hannachi-spare-parts";
const APPLIANCES_CHANNEL = "hannachi-appliances";
const POLL_MS = 45_000;

const DEFAULT_PUBLIC_CONFIG: PartnersConfig = {
  partsShop: {
    enabled: true,
    name: business.partsShopPartner,
    url: business.partsShopUrl,
    note: DEFAULT_PARTS_SHOP_NOTE,
  },
  partners: [],
  updatedAt: "",
};

// ── Partners & Ersatzteil-Partner-Shop ──────────────────────────────────────
let cachedConfig: PartnersConfig | null = null;
let configInflight: Promise<PartnersConfig> | null = null;
let lastPartnersFetch = 0;
const configListeners = new Set<(cfg: PartnersConfig) => void>();
let partnersSyncReady = false;
let partnersChannel: BroadcastChannel | null = null;

function emitPartners(cfg: PartnersConfig) {
  configListeners.forEach((fn) => fn(cfg));
}

function fetchPartnersConfig(): Promise<PartnersConfig> {
  if (!configInflight) {
    configInflight = fetch("/api/partners", {
      cache: "no-store",
      headers: { Accept: "application/json" },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { ok?: boolean; config?: PartnersConfig } | null) => {
        if (data?.ok && data.config) {
          const next = normalizePartnersConfig(data.config);
          lastPartnersFetch = Date.now();
          if (JSON.stringify(next) !== JSON.stringify(cachedConfig)) {
            cachedConfig = next;
            emitPartners(cachedConfig);
          }
        }
        return cachedConfig ?? DEFAULT_PUBLIC_CONFIG;
      })
      .catch(() => cachedConfig ?? DEFAULT_PUBLIC_CONFIG)
      .finally(() => {
        configInflight = null;
      });
  }
  return configInflight;
}

function initPartnersSync() {
  if (partnersSyncReady || typeof window === "undefined") return;
  partnersSyncReady = true;

  const refreshIfStale = () => {
    if (document.visibilityState === "visible" && Date.now() - lastPartnersFetch > 5_000) {
      void fetchPartnersConfig();
    }
  };

  window.setInterval(() => {
    if (document.visibilityState === "visible") void fetchPartnersConfig();
  }, POLL_MS);
  document.addEventListener("visibilitychange", refreshIfStale);
  window.addEventListener("focus", refreshIfStale);
  window.addEventListener("online", () => void fetchPartnersConfig());

  if ("BroadcastChannel" in window) {
    try {
      partnersChannel = new BroadcastChannel(PARTNERS_CHANNEL);
      partnersChannel.onmessage = (e: MessageEvent<{ config?: PartnersConfig }>) => {
        if (e.data?.config) {
          cachedConfig = normalizePartnersConfig(e.data.config);
          emitPartners(cachedConfig);
        } else {
          void fetchPartnersConfig();
        }
      };
    } catch {
      partnersChannel = null;
    }
  }
}

export function publishPartnersUpdated(config?: PartnersConfig): void {
  if (config) {
    const pub: PartnersConfig = {
      ...config,
      partners: config.partners.filter((p) => p.visible),
    };
    cachedConfig = pub;
    lastPartnersFetch = Date.now();
    emitPartners(pub);
    try {
      partnersChannel?.postMessage({ config: pub, ts: Date.now() });
    } catch {
      // ignore
    }
    return;
  }
  void fetchPartnersConfig();
  try {
    partnersChannel?.postMessage({ ts: Date.now() });
  } catch {
    // ignore
  }
}

export function usePartnersConfig(): PartnersConfig {
  const [config, setConfig] = useState<PartnersConfig>(cachedConfig ?? DEFAULT_PUBLIC_CONFIG);
  useEffect(() => {
    let alive = true;
    const update = (cfg: PartnersConfig) => {
      if (alive) setConfig(cfg);
    };
    configListeners.add(update);
    initPartnersSync();
    if (cachedConfig) setConfig(cachedConfig);
    if (!cachedConfig || Date.now() - lastPartnersFetch > 5_000) {
      void fetchPartnersConfig();
    }
    return () => {
      alive = false;
      configListeners.delete(update);
    };
  }, []);
  return config;
}

export function usePartners(): PartnerItem[] {
  return usePartnersConfig().partners;
}

export function usePartsShop(): PartsShopPartnerConfig {
  return usePartnersConfig().partsShop;
}

// ── Live sync helper for Spare Parts & Appliances ───────────────────────────
function getChannel(name: string): BroadcastChannel | null {
  if (typeof window === "undefined" || !("BroadcastChannel" in window)) return null;
  try {
    return new BroadcastChannel(name);
  } catch {
    return null;
  }
}

let partsBroadcast: BroadcastChannel | null = null;
export function publishSparePartsUpdated(): void {
  try {
    if (!partsBroadcast) partsBroadcast = getChannel(PARTS_CHANNEL);
    partsBroadcast?.postMessage({ ts: Date.now() });
  } catch {
    // ignore
  }
}

export function usePublicSpareParts(): SparePart[] {
  const [parts, setParts] = useState<SparePart[]>([]);
  useEffect(() => {
    let alive = true;
    const load = () => {
      fetch("/api/spare-parts", { cache: "no-store", headers: { Accept: "application/json" } })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { ok?: boolean; parts?: SparePart[] } | null) => {
          if (alive && data?.ok && Array.isArray(data.parts)) setParts(data.parts);
        })
        .catch(() => undefined);
    };
    load();
    const ch = getChannel(PARTS_CHANNEL);
    const onMsg = () => load();
    ch?.addEventListener("message", onMsg);
    window.addEventListener("focus", load);
    return () => {
      alive = false;
      ch?.removeEventListener("message", onMsg);
      ch?.close();
      window.removeEventListener("focus", load);
    };
  }, []);
  return parts;
}

let appliancesBroadcast: BroadcastChannel | null = null;
export function publishAppliancesUpdated(): void {
  try {
    if (!appliancesBroadcast) appliancesBroadcast = getChannel(APPLIANCES_CHANNEL);
    appliancesBroadcast?.postMessage({ ts: Date.now() });
  } catch {
    // ignore
  }
}

export function usePublicAppliances(): ApplianceItem[] {
  const [items, setItems] = useState<ApplianceItem[]>([]);
  useEffect(() => {
    let alive = true;
    const load = () => {
      fetch("/api/appliances", { cache: "no-store", headers: { Accept: "application/json" } })
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { ok?: boolean; appliances?: ApplianceItem[] } | null) => {
          if (alive && data?.ok && Array.isArray(data.appliances)) setItems(data.appliances);
        })
        .catch(() => undefined);
    };
    load();
    const ch = getChannel(APPLIANCES_CHANNEL);
    const onMsg = () => load();
    ch?.addEventListener("message", onMsg);
    window.addEventListener("focus", load);
    return () => {
      alive = false;
      ch?.removeEventListener("message", onMsg);
      ch?.close();
      window.removeEventListener("focus", load);
    };
  }, []);
  return items;
}
