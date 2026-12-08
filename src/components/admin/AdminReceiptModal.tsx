"use client";
import { Copy, Mail, MessageCircle, Printer, X } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { business } from "@/data/site";
import {
  calculateTicketTotals,
  formatEuro,
  formatTicketDeviceLabel,
  hasCallablePhone,
  type AdminRepairTicket,
} from "@/lib/adminTypes";
import {
  buildAdminEmailReplyUrl,
  buildAdminWhatsAppReplyUrl,
  formatTicketTextSummary,
  type TicketExportType,
} from "@/lib/adminClient";

interface Props {
  tickets: AdminRepairTicket[];
  isOpen: boolean;
  docType: TicketExportType;
  onChangeDocType: (next: TicketExportType) => void;
  onClose: () => void;
  onCopyText: (text: string, label: string) => void;
}

function safeCleanZip(zip?: string | null): string {
  return typeof zip === "string" ? zip.replace(" (Werkstatt)", "").trim() : "";
}

export default function AdminReceiptModal({
  tickets,
  isOpen,
  docType,
  onChangeDocType,
  onClose,
  onCopyText,
}: Props) {
  if (tickets.length === 0) return null;

  const ticket = tickets[0];
  const emailHref = buildAdminEmailReplyUrl(ticket);
  const waHref = hasCallablePhone(ticket.phone)
    ? buildAdminWhatsAppReplyUrl(
        ticket,
        docType === "warranty_sale" ? "sold_thanks" : "price_estimate"
      )
    : "";

  return (
    <div
      className={
        isOpen
          ? "fixed inset-0 z-50 bg-primary-dark/85 backdrop-blur-xs overflow-y-auto p-3 sm:p-8 print:static print:bg-white print:p-0 print:overflow-visible"
          : "hidden print:block bg-white text-slate-900"
      }
    >
      {isOpen && (
        <div className="print:hidden max-w-3xl mx-auto mb-4 bg-hero-gradient text-white rounded-[24px] p-4 sm:p-5 shadow-2xl border border-white/15 space-y-3.5 sticky top-2 z-10">
          <div className="flex items-center justify-between gap-3">
            <div className="text-sm sm:text-base font-bold tracking-tight">
              Beleg für {ticket.name} ({ticket.id})
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span className="hidden sm:inline">Schließen</span>
            </button>
          </div>

          {/* 2 klare Belegarten */}
          <div className="grid grid-cols-2 items-stretch gap-1 p-1 rounded-full bg-white/10">
            <button
              type="button"
              onClick={() => onChangeDocType("service")}
              className={`min-h-[42px] px-3 py-2 rounded-full text-xs font-bold leading-tight text-center inline-flex items-center justify-center transition-colors cursor-pointer ${
                docType === "service"
                  ? "bg-white text-primary shadow-xs"
                  : "text-white/80 hover:text-white"
              }`}
            >
              Auftrags- &amp; Übergabebeleg
            </button>
            <button
              type="button"
              onClick={() => onChangeDocType("warranty_sale")}
              className={`min-h-[42px] px-3 py-2 rounded-full text-xs font-bold leading-tight text-center inline-flex items-center justify-center transition-colors cursor-pointer ${
                docType === "warranty_sale"
                  ? "bg-accent text-white shadow-xs"
                  : "text-white/80 hover:text-white"
              }`}
            >
              Kauf- &amp; Garantiebeleg
            </button>
          </div>

          {/* Klare Hauptaktionen: Drucken/PDF + WhatsApp */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[42px] px-4 py-2 rounded-full bg-accent hover:bg-accent-hover text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span>Drucken / PDF</span>
            </button>

            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-4 py-2 rounded-full bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Per WhatsApp senden</span>
              </a>
            )}

            {emailHref && (
              <a
                href={emailHref}
                className="min-h-[42px] px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Mail className="w-4 h-4 shrink-0" />
                <span>Per E-Mail</span>
              </a>
            )}

            <button
              type="button"
              onClick={() => onCopyText(formatTicketTextSummary(ticket, docType), "Belegtext")}
              className="min-h-[42px] px-4 py-2 rounded-full border border-white/25 hover:bg-white/10 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 shrink-0" />
              <span>Text kopieren</span>
            </button>
          </div>
        </div>
      )}

      {tickets.map((printTicket, index) => {
        const totals = calculateTicketTotals(printTicket.invoiceItems || []);
        const isLast = index === tickets.length - 1;
        const originUrl =
          typeof window !== "undefined" && window.location.origin
            ? window.location.origin
            : business.url;
        const ticketLookupUrl = `${originUrl}/admin?ticket=${encodeURIComponent(printTicket.id)}`;
        const isWarrantyDoc = docType === "warranty_sale";

        return (
          <div
            key={printTicket.id}
            className={`bg-white text-slate-900 p-4 sm:p-10 max-w-3xl mx-auto text-sm rounded-xl shadow-xl mb-6 print:shadow-none print:rounded-none print:mb-0 print:p-8 ${
              !isLast ? "print:break-after-page" : ""
            }`}
          >
            <div className="flex flex-col sm:flex-row print:flex-row items-start justify-between gap-4 sm:gap-6 pb-5 sm:pb-6 border-b-2 border-slate-900">
              <div>
                <h1 translate="no" className="notranslate text-lg sm:text-xl font-bold tracking-tight">
                  {business.name}
                </h1>
                <p translate="no" className="notranslate text-xs text-slate-600 mt-1">
                  Inhaber: {business.owner} · {business.street}, {business.zip} {business.city}
                </p>
                <p dir="ltr" translate="no" className="notranslate text-xs text-slate-600">
                  Tel.: {business.phoneDisplay} · {business.email}
                </p>
              </div>
              <div className="flex items-start justify-between sm:justify-end w-full sm:w-auto gap-4 shrink-0">
                <div className="text-left sm:text-right print:text-right font-mono text-xs tabular-nums">
                  <div className="font-bold text-sm">
                    {isWarrantyDoc ? "KAUF- & GARANTIEBELEG" : "HANDELS- & ÜBERGABEBELEG"}
                  </div>
                  <div className="mt-1">
                    Auftrags-Nr.: <span dir="ltr" translate="no" className="notranslate">{printTicket.id}</span>
                  </div>
                  <div>
                    Beleg-Nr.: <span dir="ltr" translate="no" className="notranslate">{printTicket.invoiceNumber}</span>
                  </div>
                  <div>
                    Datum: <span dir="ltr" translate="no" className="notranslate">{new Date().toLocaleDateString("de-DE")}</span>
                  </div>
                </div>
                <div className="flex flex-col items-center border border-slate-300 rounded p-1.5 bg-white shrink-0">
                  <QRCodeSVG value={ticketLookupUrl} size={60} level="M" bgColor="#FFFFFF" fgColor="#0F172A" />
                  <span dir="ltr" translate="no" className="notranslate mt-1 font-mono text-[9px] text-slate-600 tabular-nums leading-none">
                    {printTicket.id}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-5 sm:gap-6 py-5 sm:py-6 border-b border-slate-300">
              <div>
                <div className="text-xs font-bold text-slate-500">KUNDENDATEN</div>
                <div dir="auto" className="mt-1 font-bold text-base">{printTicket.name}</div>
                {printTicket.visitType === "home_visit" ? (
                  <>
                    {printTicket.streetAddress && <div dir="auto">{printTicket.streetAddress}</div>}
                    <div dir="auto">{safeCleanZip(printTicket.zip) || "Osnabrück"}</div>
                  </>
                ) : (
                  <div>Übergabe nach Terminvereinbarung</div>
                )}
                {hasCallablePhone(printTicket.phone) && (
                  <div className="mt-1 font-mono">
                    Tel.: <span dir="ltr" translate="no" className="notranslate">{printTicket.phone}</span>
                  </div>
                )}
                {printTicket.email?.trim() && (
                  <div className="mt-0.5 font-mono text-xs sm:text-sm break-all">
                    E-Mail: <span dir="ltr" translate="no" className="notranslate">{printTicket.email.trim()}</span>
                  </div>
                )}
              </div>
              <div>
                <div className="text-xs font-bold text-slate-500">GERÄT &amp; TERMIN</div>
                <div className="mt-1 font-bold">
                  <span dir="auto">{formatTicketDeviceLabel(printTicket)}</span>
                </div>
                {printTicket.model && (
                  <div>
                    Modell / <span translate="no" className="notranslate">E-Nr.</span>:{" "}
                    <span dir="ltr" translate="no" className="notranslate">{printTicket.model}</span>
                  </div>
                )}
                <div className="mt-0.5 text-slate-600">
                  Übergabe-Art:{" "}
                  {printTicket.visitType === "home_visit"
                    ? "Lieferung / Übergabe vor Ort"
                    : "Übergabe nach Termin"}
                </div>
                <div className="mt-0.5">
                  Termin:{" "}
                  <span dir="ltr" translate="no" className="notranslate">
                    {printTicket.scheduledDate
                      ? new Date(`${printTicket.scheduledDate}T12:00:00`).toLocaleDateString("de-DE")
                      : "Nach Vereinbarung"}{" "}
                    ({printTicket.scheduledSlot})
                  </span>
                </div>
              </div>
            </div>

            <div className="py-5 border-b border-slate-300">
              <div className="text-xs font-bold text-slate-500">
                {isWarrantyDoc ? "GERÄTEDATEN / ÜBERGABE & GARANTIEHINWEIS" : "ANLIEGEN / ÜBERGABE & NOTIZEN"}
              </div>
              <p className="mt-1.5 text-sm leading-relaxed">
                <strong>Kundenangabe:</strong> <span dir="auto">{printTicket.problem}</span>
              </p>
              {printTicket.completionDetails && (
                <p className="mt-2 text-sm leading-relaxed text-emerald-800">
                  <strong>
                    Bestätigter Abschluss (
                    {printTicket.completionDetails.outcome === "sold" ? "Verkauft" : "Garantie- / Übergabevorgang"}
                    ):
                  </strong>{" "}
                  <span dir="auto">{printTicket.completionDetails.workOrSaleSummary}</span>
                  {printTicket.completionDetails.warrantyMonths > 0
                    ? ` · ${printTicket.completionDetails.warrantyMonths} Monate Garantie`
                    : ""}
                </p>
              )}
              {printTicket.completionDetails?.partsOrSerial && (
                <p className="mt-1 text-sm font-mono">
                  <strong>Teile / <span translate="no" className="notranslate">E-Nr.</span>:</strong>{" "}
                  <span dir="ltr" translate="no" className="notranslate">{printTicket.completionDetails.partsOrSerial}</span>
                </p>
              )}
              {!printTicket.completionDetails && printTicket.technicianNotes && (
                <p className="mt-2 text-sm leading-relaxed">
                  <strong>Übergabe- / Garantienotiz:</strong> <span dir="auto">{printTicket.technicianNotes}</span>
                </p>
              )}
            </div>

            <div className="py-5 sm:py-6 border-b border-slate-300">
              <div className="flex justify-between items-center py-1 text-sm">
                <span>Nettobetrag:</span>
                <span dir="ltr" translate="no" className="notranslate font-mono tabular-nums">
                  {totals.grossTotal > 0 ? formatEuro(totals.netTotal) : "__________ €"}
                </span>
              </div>
              <div className="flex justify-between items-center py-1 text-sm">
                <span>zzgl. 19 % <span translate="no" className="notranslate">MwSt.</span>:</span>
                <span dir="ltr" translate="no" className="notranslate font-mono tabular-nums">
                  {totals.grossTotal > 0 ? formatEuro(totals.vatAmount) : "__________ €"}
                </span>
              </div>
              <div className="flex justify-between items-center pt-2 mt-2 border-t border-slate-900 text-base font-bold">
                <span>Gesamtbetrag (inkl. <span translate="no" className="notranslate">MwSt.</span>):</span>
                <span dir="ltr" translate="no" className="notranslate font-mono tabular-nums">
                  {totals.grossTotal > 0 ? formatEuro(totals.grossTotal) : "__________ €"}
                </span>
              </div>
            </div>

            <div className="pt-6 sm:pt-8 text-xs text-slate-600 space-y-6">
              <p>
                {isWarrantyDoc ? (
                  <>
                    Schriftliche Verkäufergarantie gemäß Kaufbeleg für direkt bei{" "}
                    <span translate="no" className="notranslate">Hannachi Elektrohaushaltsgeräte &amp; Ersatzteile</span>{" "}
                    erworbene Geräte. Handelsgewerbe nach <span translate="no" className="notranslate">§ 14 GewO</span>{" "}
                    (kein Handwerks- oder Meisterbetrieb).
                  </>
                ) : (
                  <>
                    Dokumentiert durch{" "}
                    <span translate="no" className="notranslate">
                      Hannachi Elektrohaushaltsgeräte &amp; Ersatzteile · Iburger Straße 5, 49082 Osnabrück
                    </span>{" "}
                    (Handelsgewerbe nach <span translate="no" className="notranslate">§ 14 GewO</span>, kein Handwerksbetrieb). Vielen Dank für Ihr Vertrauen!
                  </>
                )}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-8 sm:gap-12 pt-6 sm:pt-8">
                <div className="border-t border-slate-400 pt-1">
                  {isWarrantyDoc ? "Datum / Unterschrift Verkäufer (Hannachi)" : "Datum / Unterschrift Hannachi Fachhandel"}
                </div>
                <div className="border-t border-slate-400 pt-1">
                  {isWarrantyDoc ? "Datum / Unterschrift Käufer" : "Datum / Unterschrift Kunde"}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
