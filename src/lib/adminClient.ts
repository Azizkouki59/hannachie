import {
  ADMIN_STATUS_META,
  calculateTicketTotals,
  formatEuro,
  formatTicketDeviceLabel,
  hasCallablePhone,
  normalizeSimpleStatus,
  type AdminRepairTicket,
} from "./adminTypes";
import { business } from "@/data/site";
import { buildWhatsAppDirectUrl } from "@/utils/whatsapp";

const LEGACY_ADMIN_TOKEN_STORAGE_KEY = "hannachi_admin_session_token_v1";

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

export type WhatsAppTemplateKind =
  | "auto"
  | "appointment"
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
    shortDesc: "Teil liegt zur Abholung bereit, Termin vereinbaren",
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
      ? `wir bestätigen gerne Ihren Übergabe- / Abholtermin am *${formattedDate}*${slotText}. Bitte geben Sie uns kurz Bescheid, ob es dabei bleibt.`
      : `vielen Dank für Ihre Anfrage (*${ticket.id}*) zu *${deviceHeading}*. Wann passt Ihnen ein Übergabe- oder Beratungstermin (z. B. vormittags 09:00–12:00 Uhr oder nachmittags)?`;
  } else if (templateKind === "price_estimate") {
    statusText = priceText
      ? `zu Ihrer Anfrage (*${ticket.id}*, *${deviceHeading}*) beträgt der vereinbarte Gesamtbetrag *${priceText} inkl. MwSt.*${ticket.technicianNotes ? ` (${ticket.technicianNotes.trim()})` : ""}. Bitte geben Sie uns kurz Bescheid.`
      : `zu Ihrer Anfrage (*${ticket.id}*, *${deviceHeading}*) möchten wir kurz Verfügbarkeit, Preis und die passenden Optionen mit Ihnen abstimmen. Wann sind Sie kurz erreichbar?`;
  } else if (templateKind === "question") {
    statusText = `zu Ihrer Anfrage (*${ticket.id}*) haben wir noch eine kurze Rückfrage zu *${deviceHeading}*: Könnten Sie uns bitte ein kurzes Foto vom *Typenschild (E-Nr. / PNC)* hier in WhatsApp senden?`;
  } else if (templateKind === "pickup_ready") {
    statusText = `gute Nachrichten: Ihr *${deviceHeading}* (Vorgang *${ticket.id}*) ist bereit zur Übergabe nach Terminabsprache.`;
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
        ? `vielen Dank für Ihren Kauf (*${ticket.id}*) bei Hannachi Osnabrück! Ihr *${deviceHeading}* wurde übergeben${gMonths > 0 ? ` inklusive *${gMonths} Monaten schriftlicher Verkäufergarantie*` : ""}${priceText ? ` (Gesamtbetrag: *${priceText}*)` : ""}.`
        : `vielen Dank für Ihre Rückmeldung (*${ticket.id}*). Ihr Garantie- bzw. Übergabevorgang für *${deviceHeading}* wurde erfolgreich abgeschlossen${gMonths > 0 ? ` (inkl. *${gMonths} Monaten Hannachi Verkäufergarantie*)` : ""}${priceText ? ` · Betrag: *${priceText}*` : ""}.`;
  } else {
    statusText =
      simpleStatus === "in_progress" && formattedDate
        ? `wir bestätigen gerne Ihren Übergabe- / Abholtermin für den *${formattedDate}*${slotText}.`
        : simpleStatus === "completed" && comp?.outcome === "sold"
        ? `vielen Dank für Ihren Kauf (*${ticket.id}*). Ihr Artikel (*${deviceHeading}*) wurde übergeben${comp.warrantyMonths > 0 ? ` inkl. ${comp.warrantyMonths} Monate schriftlicher Verkäufergarantie` : ""}.`
        : simpleStatus === "completed" && comp?.outcome === "repaired"
        ? `Ihr Garantie- / Übergabevorgang für Ihr Gerät (*${deviceHeading}*, Vorgang *${ticket.id}*) ist erfolgreich abgeschlossen.`
        : simpleStatus === "completed"
        ? `vielen Dank für Ihren Vorgang (*${ticket.id}*). Ihr Anliegen zu (*${deviceHeading}*) ist abgeschlossen.`
        : formattedDate
        ? `vielen Dank für Ihre Anfrage (*${ticket.id}*) zu *${deviceHeading}*. Passt Ihnen ein Übergabe- / Abholtermin am *${formattedDate}*${slotText}?`
        : `vielen Dank für Ihre Anfrage (*${ticket.id}*) zu *${deviceHeading}*. Wann passt Ihnen ein kurzer Termin zur Abstimmung oder Übergabe?`;
  }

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
    `➡️ *Übergabe:* Fachhandel nach Terminvereinbarung (Osnabrück & Umgebung)`,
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

  const subject = `Ihre Anfrage (${ticket.id}): ${deviceHeading} | Hannachi Osnabrück`;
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

export type TicketExportType = "service" | "warranty_sale";

function getTicketDocMeta(docType: TicketExportType) {
  if (docType === "warranty_sale") {
    return {
      title: "KAUF- & GARANTIEBELEG",
    };
  }
  return {
    title: "HANDELS- & ÜBERGABEBELEG",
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
    `Übergabe-Art: Übergabe nach Terminabsprache`,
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
      `Abgeschlossen am: ${new Date(c.confirmedAt).toLocaleString("de-DE")}`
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
