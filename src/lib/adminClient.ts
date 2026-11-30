import {
  ADMIN_STATUS_META,
  ADMIN_URGENCY_META,
  calculateTicketTotals,
  cleanTicketBrand,
  formatEuro,
  formatTicketDeviceLabel,
  getTodayIsoDate,
  hasCallablePhone,
  normalizeSimpleStatus,
  stripMockTickets,
  type AdminRepairTicket,
} from "./adminTypes";
import { osnabrueckServiceAreas } from "./repairRequest";
import { business } from "@/data/site";
import { buildWhatsAppDirectUrl } from "@/utils/whatsapp";

const LEGACY_ADMIN_TOKEN_STORAGE_KEY = "hannachi_admin_session_token_v1";
const ADMIN_LOCAL_TICKETS_KEY = "hannachi_admin_local_tickets_v2";
const LEGACY_LOCAL_TICKETS_KEY = "hannachi_admin_local_tickets_v1";
const PENDING_SYNC_IDS_KEY = "hannachi_admin_pending_sync_ids_v1";

// Hold server-issued Bearer token strictly in JS memory (never persisted to Web Storage)
let inMemoryAdminToken: string | null = null;

function purgeLegacyStoredTokens(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(LEGACY_ADMIN_TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(LEGACY_ADMIN_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getSavedAdminToken(): string | null {
  purgeLegacyStoredTokens();
  return inMemoryAdminToken;
}

export function saveAdminToken(token: string): void {
  purgeLegacyStoredTokens();
  inMemoryAdminToken = token;
}

export function clearAdminToken(): void {
  inMemoryAdminToken = null;
  purgeLegacyStoredTokens();
}

function clearLegacyLocalTicketCache(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LEGACY_LOCAL_TICKETS_KEY);
    window.localStorage.removeItem(ADMIN_LOCAL_TICKETS_KEY);
    window.localStorage.removeItem(PENDING_SYNC_IDS_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function removePendingSyncId(_ticketId: string): void {
  clearLegacyLocalTicketCache();
}

export function loadLocalFallbackTickets(): AdminRepairTicket[] {
  clearLegacyLocalTicketCache();
  return [];
}

export function saveLocalFallbackTickets(_tickets: AdminRepairTicket[]): void {
  clearLegacyLocalTicketCache();
}

export function resolveCoordinatesForZip(
  zipText: string,
  coords?: { lat: number; lng: number; accuracy?: number } | null
): { lat: number; lng: number; accuracy?: number } {
  if (
    coords &&
    typeof coords.lat === "number" &&
    Number.isFinite(coords.lat) &&
    typeof coords.lng === "number" &&
    Number.isFinite(coords.lng)
  ) {
    return coords;
  }
  const clean = (zipText || "").toLowerCase();
  const matched =
    osnabrueckServiceAreas.find(
      (a) =>
        clean.includes(a.zip) ||
        clean.includes(a.city.toLowerCase()) ||
        clean === a.value.toLowerCase()
    ) || osnabrueckServiceAreas[0];

  return {
    lat: matched.lat,
    lng: matched.lng,
    accuracy: 50,
  };
}

export function recordClientSubmittedTicket(_ticket: AdminRepairTicket): void {
  clearLegacyLocalTicketCache();
}

export function mergeServerAndLocalTickets(
  serverTickets: AdminRepairTicket[],
  _localTickets: AdminRepairTicket[] = []
): AdminRepairTicket[] {
  clearLegacyLocalTicketCache();
  return stripMockTickets(serverTickets).sort(
    (a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0)
  );
}

export type WhatsAppTemplateKind =
  | "auto"
  | "appointment"
  | "on_the_way"
  | "price_estimate"
  | "question"
  | "pickup_ready"
  | "sold_thanks"
  | "part_ordered"
  | "part_arrived"
  | "review_request";

export const WHATSAPP_TEMPLATE_OPTIONS: {
  id: Exclude<WhatsAppTemplateKind, "auto" | "pickup_ready">;
  label: string;
  shortLabel: string;
  shortDesc: string;
}[] = [
  {
    id: "appointment",
    label: "Termin bestätigen / vorschlagen",
    shortLabel: "Termin bestätigen",
    shortDesc: "Bestätigt Datum & Zeitfenster oder fragt nach Wunschzeit",
  },
  {
    id: "on_the_way",
    label: "Auf dem Weg / Anfahrt",
    shortLabel: "Auf dem Weg",
    shortDesc: "Kurze Info an den Kunden: Lieferung / Übergabe ist unterwegs",
  },
  {
    id: "price_estimate",
    label: "Preis / Einschätzung senden",
    shortLabel: "Preis senden",
    shortDesc: "Übermittelt den eingetragenen Gesamtpreis oder die Ersteinschätzung",
  },
  {
    id: "question",
    label: "Rückfrage (Typenschild-Foto)",
    shortLabel: "Typenschild-Foto",
    shortDesc: "Fragt nach E-Nr.-Foto oder kurzem Fehlerhinweis",
  },
  {
    id: "part_ordered",
    label: "Ersatzteil ist bestellt",
    shortLabel: "Teil bestellt",
    shortDesc: "Info: Teil ist bestellt, Sie melden sich bei Eingang",
  },
  {
    id: "part_arrived",
    label: "Ersatzteil ist eingetroffen",
    shortLabel: "Teil ist da",
    shortDesc: "Teil liegt zur Abholung bereit – Termin vereinbaren",
  },
  {
    id: "sold_thanks",
    label: "Abschluss & Garantiebestätigung",
    shortLabel: "Abschluss & Garantie",
    shortDesc: "Bestätigung nach Kauf, Teileübergabe oder Garantiefall",
  },
  {
    id: "review_request",
    label: "Um Google-Bewertung bitten",
    shortLabel: "Bewertung anfragen",
    shortDesc: "Freundliche Bitte mit direktem Link zur Google-Bewertung",
  },
];

export function buildAdminWhatsAppReplyUrl(
  ticket: AdminRepairTicket,
  templateKind: WhatsAppTemplateKind = "auto"
): string {
  if (!hasCallablePhone(ticket.phone)) {
    return "";
  }
  const cleanDigits = ticket.phone.replace(/\D/g, "");
  const intlPhone = cleanDigits.startsWith("00")
    ? cleanDigits.slice(2)
    : cleanDigits.startsWith("0")
    ? `49${cleanDigits.slice(1)}`
    : cleanDigits.startsWith("49")
    ? cleanDigits
    : `49${cleanDigits}`;

  const deviceHeading = formatTicketDeviceLabel(ticket);

  const formattedDate = ticket.scheduledDate
    ? new Date(`${ticket.scheduledDate}T12:00:00`).toLocaleDateString("de-DE", {
        weekday: "short",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "";

  const slotText =
    ticket.scheduledSlot && ticket.scheduledSlot !== "Nach Vereinbarung"
      ? ` (${ticket.scheduledSlot} Uhr)`
      : "";

  const simpleStatus = normalizeSimpleStatus(ticket.status);
  const comp = ticket.completionDetails;
  const totals = calculateTicketTotals(ticket.invoiceItems || []);
  const priceText = totals.grossTotal > 0 ? formatEuro(totals.grossTotal) : "";

  let statusText = "";
  if (templateKind === "appointment") {
    statusText = formattedDate
      ? `wir bestätigen gerne Ihren Übergabe- / Liefertermin am *${formattedDate}*${slotText}. Bitte geben Sie uns kurz Bescheid, ob es dabei bleibt.`
      : `vielen Dank für Ihre Anfrage (*${ticket.id}*) zu *${deviceHeading}*. Wann passt Ihnen ein Übergabe- oder Beratungstermin (z. B. vormittags 09:00–12:00 Uhr oder nachmittags)?`;
  } else if (templateKind === "on_the_way") {
    statusText = `wir sind jetzt auf dem Weg zu Ihnen zur Übergabe / Lieferung für *${deviceHeading}* (Beleg *${ticket.id}*) und in Kürze da.`;
  } else if (templateKind === "price_estimate") {
    statusText = priceText
      ? `zu Ihrer Anfrage (*${ticket.id}*, *${deviceHeading}*) beträgt der vereinbarte Gesamtbetrag *${priceText} inkl. MwSt.*${ticket.technicianNotes ? ` (${ticket.technicianNotes.trim()})` : ""}. Bitte geben Sie uns kurz Bescheid.`
      : `zu Ihrer Anfrage (*${ticket.id}*, *${deviceHeading}*) möchten wir kurz Verfügbarkeit, Preis und die passenden Optionen mit Ihnen abstimmen. Wann sind Sie kurz erreichbar?`;
  } else if (templateKind === "question") {
    statusText = `zu Ihrer Anfrage (*${ticket.id}*) haben wir noch eine kurze Rückfrage zu *${deviceHeading}*: Könnten Sie uns bitte ein kurzes Foto vom *Typenschild (E-Nr. / PNC)* hier in WhatsApp senden?`;
  } else if (templateKind === "pickup_ready") {
    statusText = `gute Nachrichten: Ihr *${deviceHeading}* (Vorgang *${ticket.id}*) ist geprüft und bereit zur Lieferung / Übergabe nach Terminabsprache.`;
  } else if (templateKind === "part_ordered") {
    statusText = `das passende Ersatzteil für Ihr *${deviceHeading}*${ticket.model ? ` (${ticket.model})` : ""} ist bestellt. Sobald es bei uns eingetroffen ist, melden wir uns sofort bei Ihnen.`;
  } else if (templateKind === "part_arrived") {
    statusText = `gute Nachrichten: Ihr Ersatzteil für *${deviceHeading}* ist eingetroffen und liegt für Sie bereit. Wann passt Ihnen die Abholung oder Übergabe?`;
  } else if (templateKind === "review_request") {
    statusText = `vielen Dank, dass Sie sich für Hannachi entschieden haben! Wenn Sie zufrieden waren, würden wir uns sehr über eine kurze Google-Bewertung freuen: ${business.mapsWriteReviewUrl}`;
  } else if (templateKind === "sold_thanks") {
    const gMonths = comp?.warrantyMonths ?? (comp?.outcome === "sold" ? 12 : 6);
    statusText =
      comp?.outcome === "sold"
        ? `vielen Dank für Ihren Kauf (*${ticket.id}*) bei Hannachi Osnabrück! Ihr *${deviceHeading}* wurde geprüft übergeben${gMonths > 0 ? ` inklusive *${gMonths} Monaten schriftlicher Verkäufergarantie*` : ""}${priceText ? ` (Gesamtbetrag: *${priceText}*)` : ""}.`
        : `vielen Dank für Ihre Rückmeldung (*${ticket.id}*). Ihr Garantie- bzw. Übergabevorgang für *${deviceHeading}* wurde erfolgreich abgeschlossen${gMonths > 0 ? ` (inkl. *${gMonths} Monaten Hannachi Verkäufergarantie*)` : ""}${priceText ? ` · Betrag: *${priceText}*` : ""}.`;
  } else {
    statusText =
      simpleStatus === "in_progress" && formattedDate
        ? `wir bestätigen gerne Ihren Übergabe- / Liefertermin für den *${formattedDate}*${slotText}.`
        : simpleStatus === "completed" && comp?.outcome === "sold"
        ? `vielen Dank für Ihren Kauf (*${ticket.id}*). Ihr Artikel (*${deviceHeading}*) wurde übergeben${comp.warrantyMonths > 0 ? ` inkl. ${comp.warrantyMonths} Monate schriftlicher Verkäufergarantie` : ""}.`
        : simpleStatus === "completed" && comp?.outcome === "repaired"
        ? `Ihr Garantie- / Übergabevorgang für Ihr Gerät (*${deviceHeading}*, Vorgang *${ticket.id}*) ist erfolgreich abgeschlossen.`
        : simpleStatus === "completed"
        ? `vielen Dank für Ihren Vorgang (*${ticket.id}*). Ihr Anliegen zu (*${deviceHeading}*) ist abgeschlossen.`
        : formattedDate
        ? `vielen Dank für Ihre Anfrage (*${ticket.id}*) zu *${deviceHeading}*. Passt Ihnen ein Übergabe- / Liefertermin am *${formattedDate}*${slotText}?`
        : `vielen Dank für Ihre Anfrage (*${ticket.id}*) zu *${deviceHeading}*. Wann passt Ihnen ein kurzer Termin zur Abstimmung oder Übergabe?`;
  }

  const addressLine =
    ticket.visitType === "home_visit"
      ? [ticket.streetAddress, ticket.zip]
          .filter((part) => Boolean(part && !part.includes("Werkstatt")))
          .join(", ")
      : "";

  if (templateKind === "review_request") {
    const short = [
      `Guten Tag ${ticket.name},`,
      "",
      statusText,
      "",
      `Herzliche Grüße`,
      `Kamal Hannachi · Osnabrück`,
    ].join("\n");
    return buildWhatsAppDirectUrl(short, intlPhone);
  }

  const message = [
    `✨ Guten Tag ${ticket.name},`,
    "",
    `hier ist *Hannachi Elektrohaushaltsgeräte & Ersatzteile (Osnabrück)*: ${statusText}`,
    "",
    `✅ *Vorgangs-Nr.:* ${ticket.id}`,
    `⚙️ *Gerät:* ${deviceHeading}${ticket.model ? ` (${ticket.model})` : ""}`,
    addressLine
      ? `➡️ *Liefer- / Übergabeort:* ${addressLine}`
      : `➡️ *Übergabe:* Fachhandel nach Terminvereinbarung (Osnabrück & Umgebung)`,
    ...(priceText ? [`⭐ *Betrag (inkl. MwSt.):* ${priceText}`] : []),
    "",
    `Herzliche Grüße`,
    `Kamal Hannachi · Elektrohaushaltsgeräte & Ersatzteile`,
    `☎️ Tel.: 0170 3493494`,
  ].join("\n");

  return buildWhatsAppDirectUrl(message, intlPhone);
}

export function buildAdminEmailReplyUrl(ticket: AdminRepairTicket): string {
  const email = String(ticket.email || "").trim();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return "";
  }

  const deviceHeading = formatTicketDeviceLabel(ticket);
  const formattedDate = ticket.scheduledDate
    ? new Date(`${ticket.scheduledDate}T12:00:00`).toLocaleDateString("de-DE", {
        weekday: "short",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "";
  const slotText =
    ticket.scheduledSlot && ticket.scheduledSlot !== "Nach Vereinbarung"
      ? ` (${ticket.scheduledSlot} Uhr)`
      : "";
  const totals = calculateTicketTotals(ticket.invoiceItems || []);
  const priceText = totals.grossTotal > 0 ? formatEuro(totals.grossTotal) : "";

  const subject = `Ihre Anfrage (${ticket.id}) – ${deviceHeading} | Hannachi Osnabrück`;
  const lines = [
    `Guten Tag ${ticket.name},`,
    "",
    `vielen Dank für Ihre Anfrage (${ticket.id}) zu ${deviceHeading}.`,
    ...(formattedDate
      ? [`Gerne bestätigen bzw. schlagen wir folgenden Termin vor: ${formattedDate}${slotText}.`]
      : [
          "Wir haben Ihr Anliegen erhalten und melden uns gerne zu Verfügbarkeit, Optionen oder einem passenden Termin.",
        ]),
    ...(priceText ? [`Vereinbarter Gesamtbetrag (inkl. MwSt.): ${priceText}`] : []),
    ...(ticket.technicianNotes?.trim() ? [`Hinweis: ${ticket.technicianNotes.trim()}`] : []),
    "",
    "Falls vorhanden, senden Sie uns gerne noch ein Foto vom Typenschild (E-Nr.) oder teilen Sie uns Ihre Rückrufnummer mit.",
    "",
    "Herzliche Grüße",
    `Kamal Hannachi · ${business.name}`,
    `Tel.: ${business.phoneDisplay}`,
    `${business.street}, ${business.zip} ${business.city}`,
  ];

  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(lines.join("\n"))}`;
}

function escapeCsvCell(value: unknown): string {
  let str = String(value ?? "").replace(/\r?\n/g, " ").trim();
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes(";") || str.includes('"') || str.includes(",") || str.startsWith("'")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTicketsToCsv(tickets: AdminRepairTicket[]): void {
  if (typeof window === "undefined") return;

  const headers = [
    "Auftrags-Nr.",
    "Eingangsdatum",
    "Status",
    "Dringlichkeit",
    "Service-Art",
    "Termin-Datum",
    "Uhrzeit",
    "Kundenname",
    "Telefon",
    "E-Mail",
    "PLZ & Ort",
    "Straße & Hausnr.",
    "Gerät",
    "Marke",
    "Modell",
    "Anliegen / Fehler",
    "Notiz",
    "Beleg-Nr.",
    "Abschlussart",
    "Garantie (Monate)",
    "Teile / E-Nr.",
    "Gesamtpreis Brutto (EUR)",
  ];

  const rows = tickets.map((t) => {
    const totals = calculateTicketTotals(t.invoiceItems || []);
    const deviceLabel = t.device.includes("Anderes")
      ? t.customDevice || t.device
      : t.device;
    const outcomeLabel =
      t.completionDetails?.outcome === "sold"
        ? "Verkauft"
        : t.completionDetails?.outcome === "repaired"
        ? "Garantie- / Übergabevorgang"
        : "";

    return [
      t.id,
      new Date(t.createdAt).toLocaleString("de-DE"),
      ADMIN_STATUS_META[t.status]?.label || "Neu",
      ADMIN_URGENCY_META[t.urgency]?.label || t.urgency,
      t.visitType === "home_visit" ? "Lieferung / Übergabe vor Ort" : "Übergabe nach Termin",
      t.scheduledDate || "",
      t.scheduledSlot || "",
      t.name,
      hasCallablePhone(t.phone) ? t.phone : "",
      t.email,
      t.visitType === "home_visit" ? t.zip.replace(" (Werkstatt)", "") : "",
      t.visitType === "home_visit" ? t.streetAddress : "",
      deviceLabel,
      cleanTicketBrand(t.brand),
      t.model,
      t.problem,
      t.completionDetails?.workOrSaleSummary || t.technicianNotes,
      t.invoiceNumber,
      outcomeLabel,
      t.completionDetails?.warrantyMonths ?? "",
      t.completionDetails?.partsOrSerial || "",
      totals.grossTotal > 0 ? totals.grossTotal.toFixed(2).replace(".", ",") : "",
    ].map(escapeCsvCell);
  });

  const csvContent =
    "\uFEFF" + [headers.join(";"), ...rows.map((r) => r.join(";"))].join("\r\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `Hannachi-Auftraege-${getTodayIsoDate(0)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export type TicketExportType = "service" | "warranty_sale";

function getTicketDocMeta(docType: TicketExportType) {
  if (docType === "warranty_sale") {
    return {
      title: "KAUF- & GARANTIEBELEG",
      notesHeading: "GERÄTEDATEN / ÜBERGABE & GARANTIEHINWEIS",
      footerNote:
        "Schriftliche Verkäufergarantie gemäß Kaufbeleg für direkt bei Hannachi Elektrohaushaltsgeräte & Ersatzteile erworbene Geräte. Handelsgewerbe nach § 14 GewO (kein Handwerks- oder Meisterbetrieb).",
      sigLeft: "Datum / Unterschrift Verkäufer (Hannachi)",
      sigRight: "Datum / Unterschrift Käufer",
    };
  }
  return {
    title: "HANDELS- & ÜBERGABEBELEG",
    notesHeading: "ANLIEGEN / ÜBERGABE & NOTIZEN",
    footerNote:
      "Dokumentiert durch Hannachi Elektrohaushaltsgeräte & Ersatzteile · An- & Verkauf von Geräten und Ersatzteilen nach Terminvereinbarung in Osnabrück (Handelsgewerbe nach § 14 GewO, kein Handwerksbetrieb).",
    sigLeft: "Datum / Unterschrift Hannachi Fachhandel",
    sigRight: "Datum / Unterschrift Kunde",
  };
}

export function formatTicketTextSummary(
  t: AdminRepairTicket,
  docType: TicketExportType = "service"
): string {
  const totals = calculateTicketTotals(t.invoiceItems || []);
  const deviceHeading = formatTicketDeviceLabel(t);
  const formattedDate = t.scheduledDate
    ? new Date(`${t.scheduledDate}T12:00:00`).toLocaleDateString("de-DE")
    : "Nach Vereinbarung";
  const docMeta = getTicketDocMeta(docType);

  const lines = [
    `=== ${docMeta.title} ===`,
    `${business.name} · ${business.street}, ${business.zip} ${business.city}`,
    `Tel.: ${business.phoneDisplay}`,
    "",
    `Auftrags-Nr.: ${t.id}`,
    `Beleg-Nr.: ${t.invoiceNumber}`,
    `Status: ${ADMIN_STATUS_META[t.status]?.label || "Neu"}`,
    `Eingang: ${new Date(t.createdAt).toLocaleDateString("de-DE")}`,
    "",
    `Kunde: ${t.name}`,
    ...(hasCallablePhone(t.phone) ? [`Telefon: ${t.phone.trim()}`] : []),
    ...(t.email?.trim() ? [`E-Mail: ${t.email.trim()}`] : []),
    t.visitType === "home_visit"
      ? `Adresse: ${[t.streetAddress, t.zip.replace(" (Werkstatt)", "")].filter(Boolean).join(", ") || "Osnabrück"}`
      : `Übergabe-Art: Lieferung & Übergabe nach Terminabsprache`,
    "",
    `Gerät: ${deviceHeading}${t.model ? ` (Modell/E-Nr.: ${t.model})` : ""}`,
    `Termin: ${formattedDate} (${t.scheduledSlot || "Nach Vereinbarung"})`,
    `Anliegen: ${t.problem}`,
  ];

  if (t.completionDetails) {
    const c = t.completionDetails;
    lines.push(
      `Abschlussart: ${c.outcome === "sold" ? "Verkauft (Gerät / Ersatzteil)" : "Garantie- / Übergabevorgang abgeschlossen"}`
    );
    if (c.workOrSaleSummary) {
      lines.push(`Abschluss-Details: ${c.workOrSaleSummary}`);
    }
    if (c.partsOrSerial) {
      lines.push(`Teile / Serien-Nr.: ${c.partsOrSerial}`);
    }
    if (c.warrantyMonths > 0) {
      lines.push(`Garantie / Gewährleistung: ${c.warrantyMonths} Monate`);
    }
    lines.push(
      `Bestätigt am: ${new Date(c.confirmedAt).toLocaleString("de-DE")} (${c.confirmedBy})`
    );
  } else if (t.technicianNotes?.trim()) {
    lines.push(`Notiz / Vorgang: ${t.technicianNotes.trim()}`);
  }

  lines.push("");
  if (totals.grossTotal > 0) {
    lines.push(`Nettobetrag: ${formatEuro(totals.netTotal)}`);
    lines.push(`zzgl. 19 % MwSt.: ${formatEuro(totals.vatAmount)}`);
    lines.push(`Gesamtbetrag (inkl. MwSt.): ${formatEuro(totals.grossTotal)}`);
  } else {
    lines.push("Betrag: Preis auf Anfrage / nach Vereinbarung");
  }

  if (docType === "warranty_sale" || t.completionDetails?.outcome === "sold") {
    lines.push("");
    lines.push("Hinweis: Inklusive schriftlicher Verkäufergarantie von Hannachi Osnabrück.");
  }

  return lines.join("\n");
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  if (words.length === 0) return ["—"];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const next = `${current} ${words[i]}`;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

export async function renderTicketToPngBlob(
  t: AdminRepairTicket,
  docType: TicketExportType = "service"
): Promise<Blob | null> {
  if (typeof window === "undefined" || typeof document === "undefined") return null;

  const width = 1200;
  const height = 1600;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const totals = calculateTicketTotals(t.invoiceItems || []);
  const deviceHeading = formatTicketDeviceLabel(t);
  const formattedDate = t.scheduledDate
    ? new Date(`${t.scheduledDate}T12:00:00`).toLocaleDateString("de-DE")
    : "Nach Vereinbarung";
  const docMeta = getTicketDocMeta(docType);

  // Background paper
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  // Top dark accent header bar
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, width, 16);

  const margin = 72;
  const contentWidth = width - margin * 2;
  let y = 78;

  // Company Info (Left) & Doc Meta (Right)
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 34px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText(business.name, margin, y);

  ctx.textAlign = "right";
  ctx.fillStyle = "#0284c7";
  ctx.font = "bold 24px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText(docMeta.title, width - margin, y);

  ctx.textAlign = "left";
  y += 34;
  ctx.fillStyle = "#475569";
  ctx.font = "500 20px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText(
    `Inhaber: ${business.owner} · ${business.street}, ${business.zip} ${business.city}`,
    margin,
    y
  );
  ctx.textAlign = "right";
  ctx.font = "bold 20px monospace";
  ctx.fillStyle = "#0f172a";
  ctx.fillText(`Auftrags-Nr.: ${t.id}`, width - margin, y);

  ctx.textAlign = "left";
  y += 28;
  ctx.fillStyle = "#475569";
  ctx.font = "500 20px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText(`Tel.: ${business.phoneDisplay} · ${business.email}`, margin, y);

  ctx.textAlign = "right";
  ctx.font = "500 19px monospace";
  ctx.fillText(
    `Beleg: ${t.invoiceNumber} · Datum: ${new Date().toLocaleDateString("de-DE")}`,
    width - margin,
    y
  );

  ctx.textAlign = "left";
  y += 32;
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(margin, y, contentWidth, 3);
  y += 44;

  // Two-column Grid: Customer & Appliance
  const rightColX = margin + contentWidth / 2 + 20;

  ctx.fillStyle = "#64748b";
  ctx.font = "bold 17px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText("KUNDENDATEN", margin, y);
  ctx.fillText("GERÄT & TERMIN", rightColX, y);

  y += 32;
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 26px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText(t.name, margin, y);
  ctx.fillText(deviceHeading, rightColX, y);

  let leftY = y + 32;
  let rightY = y + 32;

  ctx.fillStyle = "#1e293b";
  ctx.font = "500 21px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  if (t.visitType === "home_visit") {
    if (t.streetAddress) {
      ctx.fillText(t.streetAddress, margin, leftY);
      leftY += 28;
    }
    ctx.fillText(t.zip.replace(" (Werkstatt)", "") || "Osnabrück", margin, leftY);
    leftY += 28;
  } else {
    ctx.fillText("Übergabe nach Terminvereinbarung", margin, leftY);
    leftY += 28;
  }
  if (hasCallablePhone(t.phone)) {
    ctx.font = "bold 21px monospace";
    ctx.fillText(`Tel.: ${t.phone.trim()}`, margin, leftY);
    leftY += 28;
  }
  if (t.email?.trim()) {
    ctx.font = "500 20px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(`E-Mail: ${t.email.trim()}`, margin, leftY);
    leftY += 28;
  }

  ctx.font = "500 21px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  if (t.model) {
    ctx.fillText(`Modell / E-Nr.: ${t.model}`, rightColX, rightY);
    rightY += 28;
  }
  ctx.fillText(
    `Übergabe-Art: ${t.visitType === "home_visit" ? "Lieferung / Übergabe vor Ort" : "Übergabe nach Termin"}`,
    rightColX,
    rightY
  );
  rightY += 28;
  ctx.fillText(
    `Termin: ${formattedDate} (${t.scheduledSlot || "Nach Vereinbarung"})`,
    rightColX,
    rightY
  );
  rightY += 28;

  y = Math.max(leftY, rightY) + 24;
  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(margin, y, contentWidth, 1.5);
  y += 42;

  // Problem & Notes Section
  ctx.fillStyle = "#64748b";
  ctx.font = "bold 17px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText(docMeta.notesHeading, margin, y);
  y += 34;

  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 21px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText("Kundenangabe / Anliegen:", margin, y);
  y += 30;
  ctx.font = "500 21px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillStyle = "#334155";
  for (const line of wrapCanvasText(ctx, t.problem, contentWidth)) {
    ctx.fillText(line, margin, y);
    y += 30;
  }

  const notesToDraw =
    t.completionDetails?.workOrSaleSummary || t.technicianNotes?.trim() || "";
  if (t.completionDetails) {
    y += 14;
    ctx.fillStyle = "#047857";
    ctx.font = "bold 20px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    const badgeLine = `ABGESCHLOSSEN (${t.completionDetails.outcome === "sold" ? "VERKAUFT" : "SERVICE / GARANTIE"})${t.completionDetails.warrantyMonths > 0 ? ` · ${t.completionDetails.warrantyMonths} Monate Garantie` : ""}`;
    ctx.fillText(badgeLine, margin, y);
    y += 30;
  }
  if (notesToDraw) {
    y += 8;
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 21px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText(
      t.completionDetails?.outcome === "sold"
        ? "Verkaufs- & Übergabedetails:"
        : "Übergabe- / Garantienotiz:",
      margin,
      y
    );
    y += 30;
    ctx.font = "500 21px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillStyle = "#334155";
    for (const line of wrapCanvasText(ctx, notesToDraw, contentWidth)) {
      ctx.fillText(line, margin, y);
      y += 30;
    }
  }
  if (t.completionDetails?.partsOrSerial) {
    y += 6;
    ctx.fillStyle = "#334155";
    ctx.font = "600 19px monospace";
    ctx.fillText(`Teile / E-Nr.: ${t.completionDetails.partsOrSerial}`, margin, y);
    y += 28;
  }

  y += 28;
  ctx.fillStyle = "#cbd5e1";
  ctx.fillRect(margin, y, contentWidth, 1.5);
  y += 46;

  // Totals Box
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(margin, y, contentWidth, 178);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(margin, y, contentWidth, 178);

  const boxPad = 28;
  let ty = y + 44;
  ctx.fillStyle = "#334155";
  ctx.font = "500 22px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText("Nettobetrag:", margin + boxPad, ty);
  ctx.textAlign = "right";
  ctx.font = "bold 22px monospace";
  ctx.fillText(
    totals.grossTotal > 0 ? formatEuro(totals.netTotal) : "Auf Anfrage / Vereinbarung",
    width - margin - boxPad,
    ty
  );

  ctx.textAlign = "left";
  ty += 38;
  ctx.font = "500 22px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText("zzgl. 19 % MwSt.:", margin + boxPad, ty);
  ctx.textAlign = "right";
  ctx.font = "bold 22px monospace";
  ctx.fillText(
    totals.grossTotal > 0 ? formatEuro(totals.vatAmount) : "—",
    width - margin - boxPad,
    ty
  );

  ctx.textAlign = "left";
  ty += 24;
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(margin + boxPad, ty, contentWidth - boxPad * 2, 2);

  ty += 42;
  ctx.font = "bold 26px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText("Gesamtbetrag (inkl. MwSt.):", margin + boxPad, ty);
  ctx.textAlign = "right";
  ctx.font = "bold 28px monospace";
  ctx.fillText(
    totals.grossTotal > 0 ? formatEuro(totals.grossTotal) : "Preis auf Anfrage",
    width - margin - boxPad,
    ty
  );

  // Footer & Signatures anchored near bottom
  ctx.textAlign = "left";
  const footerY = height - 250;
  ctx.fillStyle = "#475569";
  ctx.font = "500 18px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  let fy = footerY;
  for (const line of wrapCanvasText(ctx, docMeta.footerNote, contentWidth)) {
    ctx.fillText(line, margin, fy);
    fy += 26;
  }

  const sigY = height - 96;
  const sigWidth = contentWidth / 2 - 40;
  ctx.fillStyle = "#64748b";
  ctx.fillRect(margin, sigY, sigWidth, 1.5);
  ctx.fillRect(margin + contentWidth / 2 + 40, sigY, sigWidth, 1.5);

  ctx.fillStyle = "#475569";
  ctx.font = "600 17px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  ctx.fillText(docMeta.sigLeft, margin, sigY + 26);
  ctx.fillText(docMeta.sigRight, margin + contentWidth / 2 + 40, sigY + 26);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png", 0.96);
  });
}

export async function exportTicketAsPng(
  ticket: AdminRepairTicket,
  docType: TicketExportType = "service"
): Promise<boolean> {
  const blob = await renderTicketToPngBlob(ticket, docType);
  if (!blob) return false;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `Hannachi-Ticket-${ticket.id}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return true;
}

export async function shareTicketNative(
  ticket: AdminRepairTicket,
  docType: TicketExportType = "service"
): Promise<"shared" | "downloaded"> {
  const summaryText = formatTicketTextSummary(ticket, docType);
  const blob = await renderTicketToPngBlob(ticket, docType);

  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      if (blob) {
        const file = new File([blob], `Hannachi-Ticket-${ticket.id}.png`, {
          type: "image/png",
        });
        if (navigator.canShare?.({ files: [file] })) {
          await navigator.share({
            title: `Hannachi Beleg ${ticket.id}`,
            text: summaryText,
            files: [file],
          });
          return "shared";
        }
      }
      await navigator.share({
        title: `Hannachi Beleg ${ticket.id}`,
        text: summaryText,
      });
      return "shared";
    } catch {
      // User cancelled or file share unsupported; fallback below
    }
  }

  await exportTicketAsPng(ticket, docType);
  return "downloaded";
}

function escapeHtml(text: string): string {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Generates and downloads a standalone DIN A4 printable HTML document for one or more tickets.
 * Guarantees 100% reliable receipt export & printing even inside sandboxed iframes.
 */
export function downloadPrintableReceiptsHtml(
  tickets: AdminRepairTicket[],
  docType: TicketExportType = "service"
): void {
  if (typeof window === "undefined" || tickets.length === 0) return;

  const docMeta = getTicketDocMeta(docType);

  const pagesHtml = tickets
    .map((t, index) => {
      const totals = calculateTicketTotals(t.invoiceItems || []);
      const deviceHeading = formatTicketDeviceLabel(t);
      const formattedDate = t.scheduledDate
        ? new Date(`${t.scheduledDate}T12:00:00`).toLocaleDateString("de-DE")
        : "Nach Vereinbarung";
      const pageBreakClass = index < tickets.length - 1 ? "page-break" : "";

      return `
        <section class="sheet ${pageBreakClass}">
          <header class="header">
            <div>
              <h1>${escapeHtml(business.name)}</h1>
              <p>Inhaber: ${escapeHtml(business.owner)} · ${escapeHtml(business.street)}, ${escapeHtml(business.zip)} ${escapeHtml(business.city)}</p>
              <p>Tel.: ${escapeHtml(business.phoneDisplay)} · ${escapeHtml(business.email)}</p>
            </div>
            <div class="meta">
              <div class="meta-title">${escapeHtml(docMeta.title)}</div>
              <div>Auftrags-Nr.: <strong>${escapeHtml(t.id)}</strong></div>
              <div>Beleg-Nr.: ${escapeHtml(t.invoiceNumber)}</div>
              <div>Datum: ${new Date().toLocaleDateString("de-DE")}</div>
            </div>
          </header>

          <div class="grid-2">
            <div>
              <div class="section-label">KUNDENDATEN</div>
              <div class="customer-name">${escapeHtml(t.name)}</div>
              ${
                t.visitType === "home_visit"
                  ? `${t.streetAddress ? `<div>${escapeHtml(t.streetAddress)}</div>` : ""}<div>${escapeHtml(t.zip.replace(" (Werkstatt)", "") || "Osnabrück")}</div>`
                  : `<div>Übergabe nach Terminvereinbarung</div>`
              }
              ${hasCallablePhone(t.phone) ? `<div class="mono">Tel.: ${escapeHtml(t.phone.trim())}</div>` : ""}
              ${t.email?.trim() ? `<div class="mono">E-Mail: ${escapeHtml(t.email.trim())}</div>` : ""}
            </div>
            <div>
              <div class="section-label">GERÄT &amp; TERMIN</div>
              <div class="customer-name">${escapeHtml(deviceHeading)}</div>
              ${t.model ? `<div>Modell / E-Nr.: ${escapeHtml(t.model)}</div>` : ""}
              <div>Übergabe-Art: ${t.visitType === "home_visit" ? "Lieferung / Übergabe vor Ort" : "Übergabe nach Termin"}</div>
              <div>Termin: ${escapeHtml(formattedDate)} (${escapeHtml(t.scheduledSlot)})</div>
            </div>
          </div>

          <div class="block">
            <div class="section-label">${escapeHtml(docMeta.notesHeading)}</div>
            <p><strong>Kundenangabe:</strong> ${escapeHtml(t.problem)}</p>
            ${
              t.completionDetails
                ? `<p><strong>Status:</strong> Abgeschlossen (${t.completionDetails.outcome === "sold" ? "Verkauft" : "Garantie- / Übergabevorgang"})${t.completionDetails.warrantyMonths > 0 ? ` · ${t.completionDetails.warrantyMonths} Monate Garantie` : ""}</p>`
                : ""
            }
            ${
              t.completionDetails?.workOrSaleSummary || t.technicianNotes
                ? `<p><strong>${t.completionDetails?.outcome === "sold" ? "Verkaufs- & Übergabedetails" : "Übergabe- / Garantienotiz"}:</strong> ${escapeHtml(t.completionDetails?.workOrSaleSummary || t.technicianNotes)}</p>`
                : ""
            }
            ${
              t.completionDetails?.partsOrSerial
                ? `<p><strong>Teile / E-Nr. / Seriennummer:</strong> ${escapeHtml(t.completionDetails.partsOrSerial)}</p>`
                : ""
            }
          </div>

          <div class="totals">
            <div class="row">
              <span>Nettobetrag:</span>
              <span class="mono">${totals.grossTotal > 0 ? formatEuro(totals.netTotal) : "__________ €"}</span>
            </div>
            <div class="row">
              <span>zzgl. 19 % MwSt.:</span>
              <span class="mono">${totals.grossTotal > 0 ? formatEuro(totals.vatAmount) : "__________ €"}</span>
            </div>
            <div class="row total-gross">
              <span>Gesamtbetrag (inkl. MwSt.):</span>
              <span class="mono">${totals.grossTotal > 0 ? formatEuro(totals.grossTotal) : "__________ €"}</span>
            </div>
          </div>

          <footer class="footer">
            <p>${escapeHtml(docMeta.footerNote)}</p>
            <div class="signatures">
              <div class="sig-line">${escapeHtml(docMeta.sigLeft)}</div>
              <div class="sig-line">${escapeHtml(docMeta.sigRight)}</div>
            </div>
          </footer>
        </section>
      `;
    })
    .join("\n");

  const htmlDoc = `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Hannachi Beleg (${tickets.map((t) => t.id).join(", ")})</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #0f172a;
      background: #f8fafc;
      margin: 0;
      padding: 16px;
    }
    .toolbar {
      max-width: 780px;
      margin: 0 auto 16px auto;
      padding: 12px 16px;
      background: #0f172a;
      color: #ffffff;
      border-radius: 8px;
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      align-items: center;
      justify-content: space-between;
    }
    .toolbar button {
      background: #f59e0b;
      color: #0f172a;
      border: none;
      padding: 8px 16px;
      font-weight: 700;
      border-radius: 6px;
      cursor: pointer;
    }
    .sheet {
      max-width: 780px;
      margin: 0 auto 24px auto;
      background: #ffffff;
      padding: 36px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
    }
    .header {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 20px;
    }
    .header h1 { margin: 0 0 6px 0; font-size: 20px; }
    .header p { margin: 2px 0; font-size: 12px; color: #475569; }
    .meta { text-align: right; font-family: monospace; font-size: 12px; }
    .meta-title { font-weight: 700; font-size: 14px; margin-bottom: 4px; }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      padding: 20px 0;
      border-bottom: 1px solid #cbd5e1;
      font-size: 14px;
    }
    .section-label { font-size: 11px; font-weight: 700; color: #64748b; margin-bottom: 4px; }
    .customer-name { font-size: 16px; font-weight: 700; margin-bottom: 4px; }
    .block { padding: 20px 0; border-bottom: 1px solid #cbd5e1; font-size: 14px; }
    .totals { padding: 20px 0; border-bottom: 1px solid #cbd5e1; font-size: 14px; }
    .row { display: flex; justify-content: space-between; gap: 12px; padding: 4px 0; }
    .total-gross {
      border-top: 2px solid #0f172a;
      margin-top: 8px;
      padding-top: 10px;
      font-size: 16px;
      font-weight: 700;
    }
    .mono { font-family: monospace; }
    .footer { padding-top: 24px; font-size: 12px; color: #475569; }
    .signatures {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 48px;
      margin-top: 48px;
    }
    .sig-line { border-top: 1px solid #94a3b8; padding-top: 6px; }
    @media (max-width: 600px) {
      .sheet { padding: 20px; }
      .meta { text-align: left; }
      .grid-2, .signatures { grid-template-columns: 1fr; gap: 20px; }
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .toolbar { display: none !important; }
      .sheet { border: none; margin: 0; padding: 20px; max-width: 100%; }
      .page-break { page-break-after: always; break-after: page; }
    }
  </style>
</head>
<body>
  <div class="toolbar">
    <span>Hannachi Druckbeleg (${tickets.length} ${tickets.length === 1 ? "Auftrag" : "Aufträge"})</span>
    <button onclick="window.print()">Jetzt drucken / Als PDF speichern</button>
  </div>
  ${pagesHtml}
</body>
</html>`;

  const blob = new Blob([htmlDoc], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download =
    tickets.length === 1
      ? `Hannachi-Beleg-${tickets[0].id}.html`
      : `Hannachi-Sammelbelege-${getTodayIsoDate(0)}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
