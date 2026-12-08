export type AdminTicketStatus =
  | "new"
  | "scheduled"
  | "in_progress"
  | "parts_ordered"
  | "completed"
  | "cancelled";

export type SimpleAdminStatus = "new" | "in_progress" | "completed";
export type WorkflowAdminStatus = "new" | "parts_ordered" | "in_progress" | "completed";

export type AdminTimeSlot =
  | "Nach Vereinbarung"
  | "08:00 - 10:00"
  | "10:00 - 12:00"
  | "12:30 - 14:30"
  | "14:30 - 16:30"
  | "16:30 - 18:00";

export interface AdminInvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPriceNet: number;
}

export type TicketCompletionOutcome = "sold" | "repaired";

export interface TicketCompletionDetails {
  outcome: TicketCompletionOutcome;
  confirmedAt: string;
  confirmedBy?: string;
  workOrSaleSummary: string;
  partsOrSerial: string;
  warrantyMonths: number;
  finalGrossAmount: number;
  savedToWebsite?: boolean;
  marketplaceItemId?: string;
  marketplaceItemTitle?: string;
}

export interface AdminRepairTicket {
  id: string;
  createdAt: string;
  updatedAt: string;
  inquiryMode: "repair" | "question";
  visitType: "home_visit" | "workshop";
  device: string;
  customDevice: string;
  brand: string;
  model: string;
  problem: string;
  urgency: "normal" | "express" | "notfall";
  callbackTime: string;
  zip: string;
  streetAddress: string;
  mapsLocationUrl: string;
  locationVerified: boolean;
  coordinates: {
    lat: number;
    lng: number;
    accuracy?: number;
  } | null;
  name: string;
  phone: string;
  email: string;
  photoName: string | null;
  marketplaceItemId?: string;
  marketplaceItemTitle?: string;
  // Admin operational fields
  status: AdminTicketStatus;
  scheduledDate: string; // YYYY-MM-DD or ""
  scheduledSlot: AdminTimeSlot;
  technicianNotes: string;
  invoiceNumber: string;
  invoiceItems: AdminInvoiceItem[];
  completionDetails?: TicketCompletionDetails | null;
}

/**
 * Legacy demo/seed ticket IDs that must be automatically stripped so
 * Mrs. Hannachi never sees mock data in her workspace.
 */
export const LEGACY_MOCK_TICKET_IDS = new Set([
  "HN-4918",
  "HN-4915",
  "HN-4912",
  "HN-4909",
  "HN-4904",
  "HN-4897",
  "HN-0000",
]);

export function normalizeSimpleStatus(status: AdminTicketStatus | string): SimpleAdminStatus {
  if (status === "completed" || status === "cancelled") {
    return "completed";
  }
  if (status === "in_progress" || status === "scheduled" || status === "parts_ordered") {
    return "in_progress";
  }
  return "new";
}

export function normalizeWorkflowStatus(status: AdminTicketStatus | string): WorkflowAdminStatus {
  if (status === "completed" || status === "cancelled") {
    return "completed";
  }
  if (status === "parts_ordered") {
    return "parts_ordered";
  }
  if (status === "in_progress" || status === "scheduled") {
    return "in_progress";
  }
  return "new";
}

export function normalizePhoneKey(phone: string): string {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0049")) return `0${digits.slice(4)}`;
  if (digits.startsWith("49") && digits.length > 9) return `0${digits.slice(2)}`;
  return digits;
}

const PLACEHOLDER_BRAND_VALUES = new Set([
  "",
  "nach rücksprache",
  "nach ruecksprache",
  "unbekannt",
  "vor ort",
  "keine angabe",
  "sonstige",
  "-",
  "—",
]);

export function cleanTicketBrand(brand?: string | null): string {
  const trimmed = String(brand || "").trim();
  if (!trimmed) return "";
  return PLACEHOLDER_BRAND_VALUES.has(trimmed.toLowerCase()) ? "" : trimmed;
}

export function formatTicketDeviceLabel(
  ticket: Pick<AdminRepairTicket, "brand" | "device" | "customDevice">
): string {
  const rawDevice = typeof ticket.device === "string" ? ticket.device.trim() : "";
  const resolvedDevice = rawDevice.includes("Anderes")
    ? (ticket.customDevice || "").trim() || "Hausgerät"
    : rawDevice || "Hausgerät";
  const brand = cleanTicketBrand(ticket.brand);
  if (!brand) return resolvedDevice;
  if (resolvedDevice.toLowerCase().includes(brand.toLowerCase())) {
    return resolvedDevice;
  }
  return `${brand} · ${resolvedDevice}`;
}

export function hasCallablePhone(phone?: string | null): boolean {
  const digits = String(phone || "").replace(/\D/g, "");
  return digits.length >= 6;
}

export function getCustomerIdentityKey(
  ticket: Pick<AdminRepairTicket, "phone" | "email">
): string {
  if (hasCallablePhone(ticket.phone)) {
    return `phone:${normalizePhoneKey(ticket.phone)}`;
  }
  const email = String(ticket.email || "").trim().toLowerCase();
  if (email && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return `email:${email}`;
  }
  return "";
}

export function isMarketplaceTicket(ticket: AdminRepairTicket): boolean {
  if (ticket.marketplaceItemId || ticket.completionDetails?.outcome === "sold") {
    return true;
  }
  const text = `${ticket.problem || ""} ${ticket.technicianNotes || ""}`.toLowerCase();
  return (
    text.includes("reservierung") ||
    text.includes("preisanfrage") ||
    text.includes("marktplatz") ||
    text.includes("ersatzteil-anfrage") ||
    text.includes("ankauf") ||
    text.includes("kauf")
  );
}

/** Placeholder numbers from forms/examples ("0170 1234567") – never a real customer. */
const PLACEHOLDER_PHONE_KEYS = new Set(["01701234567", "01231234567", "0123456789"]);

export function isMockTicket(t: Pick<AdminRepairTicket, "id" | "phone">): boolean {
  if (LEGACY_MOCK_TICKET_IDS.has(t.id)) return true;
  return PLACEHOLDER_PHONE_KEYS.has(normalizePhoneKey(t.phone || ""));
}

export function stripMockTickets(tickets: AdminRepairTicket[]): AdminRepairTicket[] {
  if (!Array.isArray(tickets)) return [];
  return tickets
    .filter((t) => t && typeof t.id === "string" && !isMockTicket(t))
    .map((t) => ({
      ...t,
      status: normalizeWorkflowStatus(t.status),
    }));
}

export const WORKFLOW_STATUS_OPTIONS: Array<{
  value: WorkflowAdminStatus;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    value: "new",
    label: "Neu",
    shortLabel: "Neu",
    description: "Neue Anfrage, noch offen",
  },
  {
    value: "parts_ordered",
    label: "Bestellt",
    shortLabel: "Bestellt",
    description: "Ersatzteil oder Gerät ist bestellt",
  },
  {
    value: "in_progress",
    label: "Bereit",
    shortLabel: "Bereit",
    description: "Abholbereit oder Termin vereinbart",
  },
  {
    value: "completed",
    label: "Erledigt",
    shortLabel: "Erledigt",
    description: "Verkauft, übergeben oder abgeschlossen",
  },
];

export const SIMPLE_STATUS_OPTIONS: Array<{
  value: SimpleAdminStatus;
  label: string;
  description: string;
}> = [
  {
    value: "new",
    label: "Neu",
    description: "Neue Kundenanfrage, noch offen",
  },
  {
    value: "in_progress",
    label: "In Arbeit",
    description: "Übergabe- oder Beratungstermin vereinbart / in Bearbeitung",
  },
  {
    value: "completed",
    label: "Erledigt",
    description: "Verkauf, Übergabe oder Garantiefall abgeschlossen",
  },
];

export const ADMIN_STATUS_META: Record<
  AdminTicketStatus,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    dotColor: string;
  }
> = {
  new: {
    label: "Neu",
    shortLabel: "Neu",
    badgeClass:
      "border-sky-500/35 bg-sky-500/10 text-sky-800 dark:text-sky-300",
    dotColor: "#0284C7",
  },
  scheduled: {
    label: "In Arbeit",
    shortLabel: "In Arbeit",
    badgeClass:
      "border-amber-500/40 bg-amber-500/12 text-amber-900 dark:text-amber-300",
    dotColor: "#D97706",
  },
  in_progress: {
    label: "In Arbeit",
    shortLabel: "In Arbeit",
    badgeClass:
      "border-amber-500/40 bg-amber-500/12 text-amber-900 dark:text-amber-300",
    dotColor: "#D97706",
  },
  parts_ordered: {
    label: "In Arbeit",
    shortLabel: "In Arbeit",
    badgeClass:
      "border-amber-500/40 bg-amber-500/12 text-amber-900 dark:text-amber-300",
    dotColor: "#D97706",
  },
  completed: {
    label: "Erledigt",
    shortLabel: "Erledigt",
    badgeClass:
      "border-emerald-500/35 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
    dotColor: "#16A34A",
  },
  cancelled: {
    label: "Erledigt",
    shortLabel: "Erledigt",
    badgeClass:
      "border-emerald-500/35 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
    dotColor: "#16A34A",
  },
};

export const ADMIN_URGENCY_META: Record<
  "normal" | "express" | "notfall",
  {
    label: string;
    badgeClass: string;
    priorityWeight: number;
  }
> = {
  notfall: {
    label: "Notfall",
    badgeClass:
      "border-red-500/40 bg-red-500/12 text-red-800 dark:text-red-300",
    priorityWeight: 3,
  },
  express: {
    label: "Dringend",
    badgeClass:
      "border-amber-500/40 bg-amber-500/12 text-amber-900 dark:text-amber-300",
    priorityWeight: 2,
  },
  normal: {
    label: "Normal",
    badgeClass:
      "border-primary/15 dark:border-white/15 bg-surface dark:bg-slate-800 text-ink-muted",
    priorityWeight: 1,
  },
};

export const ADMIN_TIME_SLOTS: AdminTimeSlot[] = [
  "Nach Vereinbarung",
  "08:00 - 10:00",
  "10:00 - 12:00",
  "12:30 - 14:30",
  "14:30 - 16:30",
  "16:30 - 18:00",
];

export const HANNACHI_WORKSHOP_COORDS = {
  lat: 52.2647,
  lng: 8.0548,
  address: "Iburger Straße 5, Im Hof, 49082 Osnabrück",
};

export function getTodayIsoDate(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function calculateTicketTotals(items: AdminInvoiceItem[]): {
  netTotal: number;
  vatAmount: number;
  grossTotal: number;
} {
  const netRaw = (items || []).reduce(
    (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unitPriceNet) || 0),
    0
  );
  const grossTotal = Math.round(netRaw * 1.19 * 100) / 100;
  const netTotal = Math.round((grossTotal / 1.19) * 100) / 100;
  const vatAmount = Math.round((grossTotal - netTotal) * 100) / 100;
  return {
    netTotal,
    vatAmount,
    grossTotal,
  };
}

export function buildSingleGrossInvoiceItems(
  grossAmount: number,
  description: string
): AdminInvoiceItem[] {
  const cleanGross = Math.max(0, Number.isFinite(grossAmount) ? grossAmount : 0);
  if (cleanGross <= 0) {
    return [];
  }
  const unitPriceNet = Math.round((cleanGross / 1.19) * 10000) / 10000;
  return [
    {
      id: "1",
      description: description || "Elektrohaushaltsgerät, Original-Ersatzteil oder Lieferung gemäß Vereinbarung",
      quantity: 1,
      unitPriceNet,
    },
  ];
}

export function formatEuro(amount: number): string {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR",
  }).format(amount);
}

/**
 * Returns an empty array: strictly zero mock or sample tickets.
 * Only genuine customer submissions or manual phone entries are stored.
 */
export function createInitialSeedTickets(): AdminRepairTicket[] {
  return [];
}

export type PipelineSortMode = "priority" | "newest" | "scheduled";

export interface PipelineStats {
  all: number;
  open: number;
  new: number;
  parts_ordered: number;
  in_progress: number;
  completed: number;
  todayScheduled: number;
  completedGrossTotal: number;
  openGrossTotal: number;
}

export function computePipelineStats(
  tickets: AdminRepairTicket[],
  todayIso: string = getTodayIsoDate(0)
): PipelineStats {
  let newCount = 0;
  let orderedCount = 0;
  let readyCount = 0;
  let completedCount = 0;
  let todayScheduled = 0;
  let completedGrossTotal = 0;
  let openGrossTotal = 0;

  for (const t of tickets) {
    const wf = normalizeWorkflowStatus(t.status);
    const gross = calculateTicketTotals(t.invoiceItems || []).grossTotal;
    if (wf === "new") {
      newCount++;
      openGrossTotal += gross;
    } else if (wf === "parts_ordered") {
      orderedCount++;
      openGrossTotal += gross;
    } else if (wf === "in_progress") {
      readyCount++;
      openGrossTotal += gross;
    } else {
      completedCount++;
      completedGrossTotal += gross;
    }
    if (wf !== "completed" && t.scheduledDate === todayIso) {
      todayScheduled++;
    }
  }

  return {
    all: tickets.length,
    open: newCount + orderedCount + readyCount,
    new: newCount,
    parts_ordered: orderedCount,
    in_progress: readyCount,
    completed: completedCount,
    todayScheduled,
    completedGrossTotal: Math.round(completedGrossTotal * 100) / 100,
    openGrossTotal: Math.round(openGrossTotal * 100) / 100,
  };
}

export function sortPipelineTickets(
  tickets: AdminRepairTicket[],
  mode: PipelineSortMode = "priority",
  todayIso: string = getTodayIsoDate(0)
): AdminRepairTicket[] {
  const copy = [...tickets];
  if (mode === "newest") {
    return copy.sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0));
  }
  if (mode === "scheduled") {
    return copy.sort((a, b) => {
      const aDone = normalizeWorkflowStatus(a.status) === "completed" ? 1 : 0;
      const bDone = normalizeWorkflowStatus(b.status) === "completed" ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;
      const da = a.scheduledDate || "9999-99-99";
      const db = b.scheduledDate || "9999-99-99";
      if (da !== db) return da.localeCompare(db);
      return (a.scheduledSlot || "").localeCompare(b.scheduledSlot || "");
    });
  }

  // "priority": open before completed, urgent first, today's appointments prioritized, newest createdAt
  return copy.sort((a, b) => {
    const aDone = normalizeWorkflowStatus(a.status) === "completed" ? 1 : 0;
    const bDone = normalizeWorkflowStatus(b.status) === "completed" ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;

    if (aDone === 0) {
      const wa = ADMIN_URGENCY_META[a.urgency]?.priorityWeight ?? 1;
      const wb = ADMIN_URGENCY_META[b.urgency]?.priorityWeight ?? 1;
      if (wb !== wa) return wb - wa;

      const aToday = a.scheduledDate === todayIso ? 0 : 1;
      const bToday = b.scheduledDate === todayIso ? 0 : 1;
      if (aToday !== bToday) return aToday - bToday;
    }

    return (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0);
  });
}
