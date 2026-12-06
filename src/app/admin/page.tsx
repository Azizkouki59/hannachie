"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileText,
  History,
  ImageDown,
  KeyRound,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  Moon,
  Globe,
  Pencil,
  Phone,
  Plus,
  Printer,
  QrCode,
  Package,
  RefreshCw,
  Save,
  Search,
  Share2,
  ShoppingBag,
  SlidersHorizontal,
  Square,
  Sun,
  Trash2,
  ClipboardList,
  X,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import Link from "@/shims/next-link";
import { business } from "@/data/site";
import { deviceTypes, osnabrueckServiceAreas, popularBrands } from "@/lib/repairRequest";
import {
  ADMIN_TIME_SLOTS,
  ADMIN_URGENCY_META,
  SIMPLE_STATUS_OPTIONS,
  buildSingleGrossInvoiceItems,
  calculateTicketTotals,
  cleanTicketBrand,
  formatEuro,
  formatTicketDeviceLabel,
  getCustomerIdentityKey,
  getTodayIsoDate,
  hasCallablePhone,
  isMarketplaceTicket,
  normalizeSimpleStatus,
  type AdminRepairTicket,
  type AdminTimeSlot,
  type SimpleAdminStatus,
  type TicketCompletionDetails,
  type TicketCompletionOutcome,
} from "@/lib/adminTypes";
import {
  WHATSAPP_TEMPLATE_OPTIONS,
  buildAdminEmailReplyUrl,
  buildAdminWhatsAppReplyUrl,
  clearAdminToken,
  downloadPrintableReceiptsHtml,
  exportTicketAsPng,
  exportTicketsToCsv,
  formatTicketTextSummary,
  getSavedAdminToken,
  mergeServerAndLocalTickets,
  removePendingSyncId,
  resolveCoordinatesForZip,
  saveAdminToken,
  shareTicketNative,
  type TicketExportType,
} from "@/lib/adminClient";
import AdminBrandCardStudio from "@/components/AdminBrandCardStudio";
import AdminWebsiteControl from "@/components/AdminWebsiteControl";
import AdminSpareParts from "@/components/AdminSpareParts";
import AdminInsights, { formatWaiting } from "@/components/AdminInsights";
import GoogleCalendarScheduler from "@/components/GoogleCalendarScheduler";
import { useTheme } from "@/components/ThemeProvider";
import { isSafeGoogleMapsUrl } from "@/utils/sanitize";

interface TicketDraftFields {
  grossPriceInput: string;
  noteInput: string;
}

interface OrderFormState {
  editingTicketId: string | null;
  name: string;
  phone: string;
  email: string;
  visitType: "home_visit" | "workshop";
  urgency: "normal" | "express" | "notfall";
  device: string;
  brand: string;
  model: string;
  problem: string;
  zip: string;
  streetAddress: string;
  scheduledDate: string;
  scheduledSlot: AdminTimeSlot;
  totalGross: string;
  technicianNotes: string;
}

const ADMIN_QUICK_DEVICE_CHIPS = [
  { label: "Waschmaschine", value: "Waschmaschine" },
  { label: "Geschirrspüler", value: "Geschirrspüler" },
  { label: "Kühlschrank", value: "Kühlschrank / Gefriergerät" },
  { label: "Backofen / Herd", value: "Backofen / Herd" },
  { label: "Trockner", value: "Wäschetrockner" },
] as const;

const ADMIN_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const EMPTY_ORDER_FORM: OrderFormState = {
  editingTicketId: null,
  name: "",
  phone: "",
  email: "",
  visitType: "workshop",
  urgency: "normal",
  device: "",
  brand: "",
  model: "",
  problem: "",
  zip: "49082 Osnabrück",
  streetAddress: "",
  scheduledDate: "",
  scheduledSlot: "Nach Vereinbarung",
  totalGross: "",
  technicianNotes: "",
};

function safeDeviceLabel(device?: string | null, customDevice?: string | null): string {
  const raw = typeof device === "string" ? device : "";
  if (raw.includes("Anderes")) return (customDevice || "").trim() || "Hausgerät";
  return raw || "Hausgerät";
}

function safeCleanZip(zip?: string | null): string {
  return typeof zip === "string" ? zip.replace(" (Werkstatt)", "").trim() : "";
}

function safeDateTimeLabel(
  iso?: string | null,
  options: Intl.DateTimeFormatOptions = {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }
): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString("de-DE", options);
}

function safeShortDateLabel(isoDate?: string | null): string | null {
  if (!isoDate) return null;
  if (isoDate === getTodayIsoDate(0)) return "Heute";
  if (isoDate === getTodayIsoDate(1)) return "Morgen";
  const d = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
}

export default function AdminPage() {
  const [token, setToken] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [pinInput, setPinInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [tickets, setTickets] = useState<AdminRepairTicket[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);

  const { isDark, toggleTheme } = useTheme();

  // Workspace Tabs (Orders | Today/Schedule | Website | Visitenkarte & Logo)
  const [activeTab, setActiveTab] = useState<
    "orders" | "schedule" | "parts" | "website" | "branding"
  >("orders");

  // Simple Filters & Sorting
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<SimpleAdminStatus | "all">("all");
  const [scopeFilter, setScopeFilter] = useState<
    "all" | "repair" | "marketplace" | "home_visit" | "workshop"
  >("all");
  const [sortBy, setSortBy] = useState<"newest" | "urgency" | "scheduled">("newest");
  const [showExtraFilters, setShowExtraFilters] = useState(false);


  // WhatsApp template dropdown state & Customer History drawer
  const [openWaMenuId, setOpenWaMenuId] = useState<string | null>(null);
  const [customerHistoryKey, setCustomerHistoryKey] = useState<string | null>(null);

  // Selection state for bulk actions
  const [selectedTicketIds, setSelectedTicketIds] = useState<string[]>([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  // Inline draft state for Price (€) and Note per ticket ID
  const [draftsById, setDraftsById] = useState<Record<string, TicketDraftFields>>({});

  // Inline 2-step delete confirmation per ticket ID (avoids window.confirm in iframe)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Printable DIN A4 & Multi-Format Ticket Export Studio
  const [printTickets, setPrintTickets] = useState<AdminRepairTicket[]>([]);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
  const [ticketDocType, setTicketDocType] = useState<TicketExportType>("service");
  const [exportBusy, setExportBusy] = useState(false);

  // New / Edit Order Modal
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [showOrderExtraFields, setShowOrderExtraFields] = useState(false);
  const [orderForm, setOrderForm] = useState<OrderFormState>(EMPTY_ORDER_FORM);
  const [orderFormError, setOrderFormError] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState<string | null>(null);

  // Inline "Details" and "Termin / Preis / Notiz" expansion per ticket article
  const [expandedDetailsIds, setExpandedDetailsIds] = useState<Record<string, boolean>>({});
  const [expandedScheduleIds, setExpandedScheduleIds] = useState<Record<string, boolean>>({});

  // Confirm Sold ("Verkauft") or Repaired ("Repariert") Modal
  const [completionModal, setCompletionModal] = useState<{
    ticket: AdminRepairTicket;
    outcome: TicketCompletionOutcome;
    workOrSaleSummary: string;
    hasCustomSummary: boolean;
    partsOrSerial: string;
    finalGrossInput: string;
    warrantyMonths: number;
    confirmedBy: string;
  } | null>(null);
  const [savingCompletion, setSavingCompletion] = useState(false);

  const syncDraftsFromTickets = useCallback((list: AdminRepairTicket[]) => {
    setDraftsById(() => {
      const next: Record<string, TicketDraftFields> = {};
      for (const t of list) {
        const totals = calculateTicketTotals(t.invoiceItems || []);
        const grossStr = totals.grossTotal > 0 ? String(totals.grossTotal) : "";
        next[t.id] = {
          grossPriceInput: grossStr,
          noteInput: t.technicianNotes || "",
        };
      }
      return next;
    });
  }, []);

  const buildAdminHeaders = useCallback(
    (activeToken?: string | null, withJson = false): Record<string, string> => {
      const headers: Record<string, string> = { Accept: "application/json" };
      if (withJson) headers["Content-Type"] = "application/json";
      const resolved = activeToken ?? token;
      if (resolved) headers.Authorization = `Bearer ${resolved}`;
      return headers;
    },
    [token]
  );

  const fetchTickets = useCallback(
    async (activeToken?: string | null) => {
      setLoadingTickets(true);
      try {
        const res = await fetch("/api/admin/tickets", {
          cache: "no-store",
          credentials: "include",
          headers: buildAdminHeaders(activeToken, false),
        });
        if (res.status === 401) {
          clearAdminToken();
          setToken(null);
          setIsAuthenticated(false);
          setLoadingTickets(false);
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as { tickets?: AdminRepairTicket[] };
          if (Array.isArray(data.tickets)) {
            const authoritative = mergeServerAndLocalTickets(data.tickets, []);
            setTickets(authoritative);
            syncDraftsFromTickets(authoritative);
            setLoadingTickets(false);
            return;
          }
        }
      } catch {
        // Keep current authoritative state on transient error
      }
      setLoadingTickets(false);
    },
    [buildAdminHeaders, syncDraftsFromTickets]
  );

  useEffect(() => {
    let active = true;
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const scannedTicketId = params.get("ticket")?.trim();
      if (scannedTicketId) {
        setSearchQuery(scannedTicketId);
      }
    }

    const restoreSession = async () => {
      const saved = getSavedAdminToken();
      if (saved) {
        setToken(saved);
        setIsAuthenticated(true);
        setAuthReady(true);
        void fetchTickets(saved);
        return;
      }
      try {
        const res = await fetch("/api/admin/session", {
          cache: "no-store",
          credentials: "include",
        });
        if (res.ok) {
          const data = (await res.json()) as { authenticated?: boolean };
          if (active && data.authenticated) {
            setIsAuthenticated(true);
            void fetchTickets(null);
          }
        }
      } catch {
        // Require login when session check fails
      } finally {
        if (active) setAuthReady(true);
      }
    };

    void restoreSession();

    return () => {
      active = false;
    };
  }, [fetchTickets]);

  // Keep selectedTicketIds in sync if tickets are removed
  useEffect(() => {
    const validIds = new Set(tickets.map((t) => t.id));
    setSelectedTicketIds((prev) => {
      const next = prev.filter((id) => validIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [tickets]);

  const showToast = (msg: string) => {
    setSaveToast(msg);
    window.setTimeout(() => {
      setSaveToast((prev) => (prev === msg ? null : prev));
    }, 2500);
  };

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${label} kopiert: ${text}`);
    } catch {
      showToast(`${label}: ${text}`);
    }
  };

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const candidate = pinInput.trim();
    if (!candidate) {
      setAuthError("Bitte geben Sie das Admin-Passwort ein.");
      return;
    }

    setAuthLoading(true);
    setAuthError(null);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: candidate }),
      });

      if (res.ok) {
        const data = (await res.json()) as { token?: string };
        if (data.token) {
          saveAdminToken(data.token);
          setToken(data.token);
        }
        setIsAuthenticated(true);
        setPinInput("");
        setShowPassword(false);
        void fetchTickets(data.token || null);
        setAuthLoading(false);
        return;
      }

      const errData = (await res.json().catch(() => null)) as { error?: string } | null;
      setAuthError(errData?.error || "Ungültiges Passwort. Bitte erneut versuchen.");
    } catch {
      setAuthError("Verbindung zum Server fehlgeschlagen. Bitte erneut versuchen.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    const activeToken = token;
    clearAdminToken();
    setToken(null);
    setIsAuthenticated(false);
    setSelectedTicketIds([]);
    void fetch("/api/admin/logout", {
      method: "POST",
      credentials: "include",
      headers: activeToken ? { Authorization: `Bearer ${activeToken}` } : undefined,
    }).catch(() => {
      // Ignore network errors on logout cleanup
    });
  };

  const updateTicket = async (
    ticketId: string,
    patch: Partial<AdminRepairTicket>,
    toastMessage = "Gespeichert",
    upsertBaseTicket?: AdminRepairTicket
  ) => {
    const nowIso = new Date().toISOString();
    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId ? { ...t, ...patch, updatedAt: nowIso } : t
      )
    );

    if (isAuthenticated) {
      try {
        const res = await fetch(`/api/admin/tickets/${encodeURIComponent(ticketId)}`, {
          method: "PATCH",
          credentials: "include",
          headers: buildAdminHeaders(token, true),
          body: JSON.stringify({
            ...patch,
            ...(upsertBaseTicket ? { upsertTicket: upsertBaseTicket } : {}),
          }),
        });
        if (res.status === 401) {
          clearAdminToken();
          setToken(null);
          setIsAuthenticated(false);
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as {
            ok?: boolean;
            ticket?: AdminRepairTicket;
          };
          if (data.ok && data.ticket) {
            const authoritative = data.ticket;
            setTickets((prev) =>
              prev.map((t) => (t.id === ticketId ? authoritative : t))
            );
          }
          showToast(toastMessage);
          return;
        }
        showToast("Speichern auf dem Server fehlgeschlagen");
        void fetchTickets(token);
        return;
      } catch {
        showToast("Verbindungsfehler beim Speichern");
        void fetchTickets(token);
        return;
      }
    }

    showToast(toastMessage);
  };

  const isTicketDraftDirty = (ticket: AdminRepairTicket): boolean => {
    const draft = draftsById[ticket.id];
    if (!draft) return false;
    const savedTotals = calculateTicketTotals(ticket.invoiceItems || []);
    const savedGrossStr = savedTotals.grossTotal > 0 ? String(savedTotals.grossTotal) : "";
    const parsedDraft = parseFloat(draft.grossPriceInput.replace(",", ".").trim());
    const normalizedDraftStr =
      Number.isFinite(parsedDraft) && parsedDraft > 0 ? String(parsedDraft) : "";
    const noteChanged = draft.noteInput.trim() !== (ticket.technicianNotes || "").trim();
    const priceChanged = normalizedDraftStr !== savedGrossStr;
    return noteChanged || priceChanged;
  };

  const handleSavePriceAndNote = (ticket: AdminRepairTicket, forceToast = false) => {
    const draft = draftsById[ticket.id];
    if (!draft) return;
    if (!forceToast && !isTicketDraftDirty(ticket)) return;

    const normalizedNum = parseFloat(draft.grossPriceInput.replace(",", ".").trim());
    const grossVal = Number.isFinite(normalizedNum) && normalizedNum > 0 ? normalizedNum : 0;
    const deviceHeading = formatTicketDeviceLabel(ticket);

    const description =
      draft.noteInput.trim() ||
      `Elektrohaushaltsgerät / Original-Ersatzteil (${deviceHeading})`;

    const nextItems = buildSingleGrossInvoiceItems(grossVal, description);

    void updateTicket(
      ticket.id,
      {
        technicianNotes: draft.noteInput.trim(),
        invoiceItems: nextItems,
      },
      "Preis & Notiz gespeichert"
    );
  };

  const handleDeleteTicket = async (ticketId: string) => {
    removePendingSyncId(ticketId);
    setConfirmDeleteId(null);

    if (isAuthenticated) {
      try {
        const res = await fetch(`/api/admin/tickets/${encodeURIComponent(ticketId)}`, {
          method: "DELETE",
          credentials: "include",
          headers: buildAdminHeaders(token, false),
        });
        if (!res.ok) {
          showToast("Auftrag konnte nicht gelöscht werden");
          return;
        }
      } catch {
        showToast("Serverfehler beim Löschen");
        return;
      }
    }

    setTickets((prev) => prev.filter((t) => t.id !== ticketId));
    setSelectedTicketIds((prev) => prev.filter((id) => id !== ticketId));
    showToast("Auftrag gelöscht");
  };

  const openNewOrderModal = () => {
    setOrderForm(EMPTY_ORDER_FORM);
    setOrderFormError(null);
    setShowOrderExtraFields(false);
    setIsOrderModalOpen(true);
  };

  const openEditOrderModal = (ticket: AdminRepairTicket) => {
    const totals = calculateTicketTotals(ticket.invoiceItems || []);
    const cleanBrand = cleanTicketBrand(ticket.brand);
    const hasExtra = Boolean(
      cleanBrand ||
        ticket.model ||
        ticket.scheduledDate ||
        totals.grossTotal > 0 ||
        ticket.technicianNotes ||
        ticket.visitType === "home_visit" ||
        ticket.urgency !== "normal"
    );
    setOrderForm({
      editingTicketId: ticket.id,
      name: ticket.name || "",
      phone: hasCallablePhone(ticket.phone) ? ticket.phone : "",
      email: ticket.email || "",
      visitType: ticket.visitType || "workshop",
      urgency: ticket.urgency || "normal",
      device: safeDeviceLabel(ticket.device, ticket.customDevice),
      brand: cleanBrand,
      model: ticket.model || "",
      problem: ticket.problem || "",
      zip: ticket.zip || "49082 Osnabrück",
      streetAddress: ticket.visitType === "home_visit" ? ticket.streetAddress || "" : "",
      scheduledDate: ticket.scheduledDate || "",
      scheduledSlot: ticket.scheduledSlot || "Nach Vereinbarung",
      totalGross: totals.grossTotal > 0 ? String(totals.grossTotal) : "",
      technicianNotes: ticket.technicianNotes || "",
    });
    setOrderFormError(null);
    setShowOrderExtraFields(hasExtra);
    setIsOrderModalOpen(true);
  };

  const handleSaveOrderModal = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = orderForm.name.trim();
    const cleanPhone = orderForm.phone.trim();
    const cleanEmail = orderForm.email.trim();
    const cleanDevice = orderForm.device.trim();
    const cleanBrand = cleanTicketBrand(orderForm.brand);

    if (!cleanName) {
      setOrderFormError("Bitte geben Sie den Kundennamen ein.");
      return;
    }
    if (!cleanDevice) {
      setOrderFormError("Bitte wählen oder schreiben Sie das Gerät.");
      return;
    }
    if (cleanEmail && !ADMIN_EMAIL_REGEX.test(cleanEmail)) {
      setOrderFormError("Bitte geben Sie eine gültige E-Mail-Adresse ein.");
      return;
    }
    if (cleanPhone && !hasCallablePhone(cleanPhone)) {
      setOrderFormError("Bitte geben Sie eine gültige Telefonnummer (mind. 6 Ziffern) ein.");
      return;
    }
    setOrderFormError(null);

    const parsedGross = parseFloat(orderForm.totalGross.replace(",", ".").trim());
    const grossVal = Number.isFinite(parsedGross) && parsedGross > 0 ? parsedGross : 0;
    const deviceSummary = formatTicketDeviceLabel({
      brand: cleanBrand,
      device: cleanDevice,
      customDevice: "",
    });
    const description =
      orderForm.technicianNotes.trim() ||
      `Elektrohaushaltsgerät / Original-Ersatzteil (${deviceSummary})`;
    const nextInvoiceItems = buildSingleGrossInvoiceItems(grossVal, description);

    // 1. Editing an existing ticket
    if (orderForm.editingTicketId) {
      const targetId = orderForm.editingTicketId;
      const patch: Partial<AdminRepairTicket> = {
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        visitType: orderForm.visitType,
        urgency: orderForm.urgency,
        device: cleanDevice,
        brand: cleanBrand,
        model: orderForm.model.trim(),
        problem: orderForm.problem.trim() || "Kundenanfrage",
        zip:
          orderForm.visitType === "home_visit"
            ? orderForm.zip
            : "49082 Osnabrück",
        streetAddress:
          orderForm.visitType === "home_visit"
            ? orderForm.streetAddress.trim()
            : "",
        scheduledDate: orderForm.scheduledDate,
        scheduledSlot: orderForm.scheduledSlot,
        technicianNotes: orderForm.technicianNotes.trim(),
        invoiceItems: nextInvoiceItems,
      };

      setDraftsById((prev) => ({
        ...prev,
        [targetId]: {
          grossPriceInput: grossVal > 0 ? String(grossVal) : "",
          noteInput: orderForm.technicianNotes.trim(),
        },
      }));

      setIsOrderModalOpen(false);
      await updateTicket(targetId, patch, `Auftrag ${targetId} aktualisiert`);
      return;
    }

    // 2. Creating a brand-new ticket
    const nowIso = new Date().toISOString();
    const randomId = `HN-${Math.floor(1000 + Math.random() * 9000)}`;
    const coords = resolveCoordinatesForZip(orderForm.zip, null);

    const fallbackTicket: AdminRepairTicket = {
      id: randomId,
      createdAt: nowIso,
      updatedAt: nowIso,
      inquiryMode: "repair",
      visitType: orderForm.visitType,
      device: cleanDevice,
      customDevice: "",
      brand: cleanBrand,
      model: orderForm.model.trim(),
      problem: orderForm.problem.trim() || "Kundenanfrage",
      urgency: orderForm.urgency,
      callbackTime: "Jederzeit erreichbar",
      zip:
        orderForm.visitType === "home_visit"
          ? orderForm.zip
          : "49082 Osnabrück",
      streetAddress:
        orderForm.visitType === "home_visit"
          ? orderForm.streetAddress.trim()
          : "",
      mapsLocationUrl: `https://www.google.com/maps?q=${coords.lat},${coords.lng}`,
      locationVerified: true,
      coordinates: coords,
      name: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
      photoName: null,
      status: orderForm.scheduledDate ? "in_progress" : "new",
      scheduledDate: orderForm.scheduledDate,
      scheduledSlot: orderForm.scheduledSlot,
      technicianNotes: orderForm.technicianNotes.trim(),
      invoiceNumber: `RE-${new Date().getFullYear()}-${randomId.replace("HN-", "")}`,
      invoiceItems: nextInvoiceItems,
    };

    let createdTicket = fallbackTicket;

    if (isAuthenticated) {
      try {
        const res = await fetch("/api/admin/tickets", {
          method: "POST",
          credentials: "include",
          headers: buildAdminHeaders(token, true),
          body: JSON.stringify({
            ...orderForm,
            name: cleanName,
            phone: cleanPhone,
            email: cleanEmail,
            device: cleanDevice,
            brand: cleanBrand,
            status: orderForm.scheduledDate ? "in_progress" : "new",
            totalGross: grossVal,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { ticket?: AdminRepairTicket };
          if (data.ticket) {
            createdTicket = data.ticket;
          }
        } else {
          const errData = (await res.json().catch(() => null)) as { error?: string } | null;
          setOrderFormError(
            errData?.error || "Auftrag konnte nicht auf dem Server gespeichert werden."
          );
          return;
        }
      } catch {
        setOrderFormError("Server nicht erreichbar. Auftrag nicht gespeichert.");
        return;
      }
    }

    setTickets((prev) => [createdTicket, ...prev]);

    setDraftsById((prev) => ({
      ...prev,
      [createdTicket.id]: {
        grossPriceInput: grossVal > 0 ? String(grossVal) : "",
        noteInput: createdTicket.technicianNotes || "",
      },
    }));

    setIsOrderModalOpen(false);
    setOrderForm(EMPTY_ORDER_FORM);
    showToast(`Auftrag ${createdTicket.id} angelegt`);
  };

  // Helper to apply any unsaved draft inputs to a ticket before printing/exporting
  const resolveTicketWithDraft = useCallback(
    (ticket: AdminRepairTicket): AdminRepairTicket => {
      const draft = draftsById[ticket.id];
      if (!draft) return ticket;
      const normalizedNum = parseFloat(draft.grossPriceInput.replace(",", ".").trim());
      const grossVal =
        Number.isFinite(normalizedNum) && normalizedNum > 0 ? normalizedNum : 0;
      const deviceHeading = formatTicketDeviceLabel(ticket);
      const description =
        draft.noteInput.trim() ||
        `Elektrohaushaltsgerät / Original-Ersatzteil (${deviceHeading})`;
      return {
        ...ticket,
        technicianNotes: draft.noteInput.trim(),
        invoiceItems: buildSingleGrossInvoiceItems(grossVal, description),
      };
    },
    [draftsById]
  );

  // Opens the interactive DIN A4 Print & PDF Preview Modal and saves any pending draft
  const handleOpenPrintPreview = (ticket: AdminRepairTicket) => {
    if (isTicketDraftDirty(ticket)) {
      handleSavePriceAndNote(ticket);
    }
    const resolved = resolveTicketWithDraft(ticket);
    setTicketDocType(
      resolved.completionDetails?.outcome === "sold" ? "warranty_sale" : "service"
    );
    setPrintTickets([resolved]);
    setIsPrintPreviewOpen(true);
  };

  const toggleDetailsForTicket = (ticketId: string) => {
    setExpandedDetailsIds((prev) => ({
      ...prev,
      [ticketId]: !prev[ticketId],
    }));
  };

  const toggleScheduleForTicket = (ticketId: string) => {
    setExpandedScheduleIds((prev) => ({
      ...prev,
      [ticketId]: !prev[ticketId],
    }));
  };

  const buildCompletionSummaryTemplate = (
    ticket: AdminRepairTicket,
    outcome: TicketCompletionOutcome,
    warrantyMonths: number
  ): string => {
    const subject = formatTicketDeviceLabel(ticket);
    const modelStr = ticket.model?.trim() ? ` (${ticket.model.trim()})` : "";
    const dl = subject.toLowerCase();
    const existingNote = ticket.technicianNotes?.trim();

    const warrantySuffix =
      warrantyMonths > 0
        ? ` Inklusive ${warrantyMonths} Monate schriftlicher Verkäufergarantie gemäß Beleg.`
        : "";

    let baseTemplate = "";
    if (outcome === "sold") {
      // Plain sale wording only: no claims about technical tests or checks.
      if (dl.includes("ersatzteil") || dl.includes("teil")) {
        baseTemplate = `Ersatzteil / Zubehör (${subject}${modelStr}) nach Typenschild-Abgleich verkauft und übergeben.${warrantySuffix}`;
      } else {
        baseTemplate = `${subject}${modelStr} verkauft und persönlich übergeben.${warrantySuffix}`;
      }
    } else {
      if (dl.includes("wasch")) {
        baseTemplate = `Übergabe / Hannachi Verkäufergarantie für ${subject}${modelStr}: Ersatzteil nach Typenschild übergeben bzw. Garantiefall für bei Hannachi gekauftes Gerät abgeschlossen.`;
      } else if (dl.includes("trockner")) {
        baseTemplate = `Übergabe / Hannachi Verkäufergarantie für ${subject}${modelStr}: Passendes Original-Ersatzteil übergeben bzw. Garantiefall für bei Hannachi gekauftes Gerät abgeschlossen.`;
      } else if (dl.includes("spül") || dl.includes("geschirr")) {
        baseTemplate = `Übergabe / Hannachi Verkäufergarantie für ${subject}${modelStr}: Original-Ersatzteil nach E-Nr. übergeben bzw. Garantiefall für bei Hannachi gekauftes Gerät abgeschlossen.`;
      } else if (dl.includes("kühl") || dl.includes("gefrier")) {
        baseTemplate = `Übergabe / Hannachi Verkäufergarantie für ${subject}${modelStr}: Original-Ersatzteil übergeben bzw. Garantiefall für bei Hannachi gekauftes Gerät abgeschlossen.`;
      } else if (dl.includes("ofen") || dl.includes("herd") || dl.includes("koch")) {
        baseTemplate = `Übergabe / Hannachi Verkäufergarantie für ${subject}${modelStr}: Original-Ersatzteil nach Typenschild übergeben (ohne Elektroanschluss).`;
      } else {
        baseTemplate = `Übergabe / Hannachi Verkäufergarantie für ${subject}${modelStr}: Original-Ersatzteil übergeben bzw. Garantiefall für bei Hannachi gekauftes Gerät abgeschlossen.`;
      }
    }

    if (
      existingNote &&
      !baseTemplate.toLowerCase().includes(existingNote.toLowerCase())
    ) {
      return `${baseTemplate} (${existingNote})`;
    }
    return baseTemplate;
  };

  const openCompletionModal = (
    ticket: AdminRepairTicket,
    preferredOutcome?: TicketCompletionOutcome
  ) => {
    const resolved = resolveTicketWithDraft(ticket);
    const totals = calculateTicketTotals(resolved.invoiceItems || []);
    const outcome: TicketCompletionOutcome =
      preferredOutcome || resolved.completionDetails?.outcome || "repaired";
    const warrantyMonths =
      resolved.completionDetails?.warrantyMonths ??
      (outcome === "sold" ? 12 : 6);

    const savedSummary = resolved.completionDetails?.workOrSaleSummary?.trim();
    const defaultSummary =
      savedSummary ||
      buildCompletionSummaryTemplate(resolved, outcome, warrantyMonths);

    setCompletionModal({
      ticket: resolved,
      outcome,
      workOrSaleSummary: defaultSummary,
      hasCustomSummary: Boolean(savedSummary),
      partsOrSerial:
        resolved.completionDetails?.partsOrSerial || resolved.model || "",
      finalGrossInput:
        totals.grossTotal > 0 ? String(totals.grossTotal) : "",
      warrantyMonths,
      confirmedBy:
        resolved.completionDetails?.confirmedBy || "Kamal Hannachi",
    });
  };

  const handleConfirmCompletion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completionModal) return;
    setSavingCompletion(true);

    const {
      ticket,
      outcome,
      workOrSaleSummary,
      partsOrSerial,
      finalGrossInput,
      warrantyMonths,
      confirmedBy,
    } = completionModal;

    const normalizedNum = parseFloat(finalGrossInput.replace(",", ".").trim());
    const grossVal =
      Number.isFinite(normalizedNum) && normalizedNum > 0 ? normalizedNum : 0;
    const deviceHeading = formatTicketDeviceLabel(ticket);

    const cleanSummary =
      workOrSaleSummary.trim() ||
      (outcome === "sold"
        ? `Verkauft & übergeben (${deviceHeading})`
        : `Übergabe- / Garantievorgang abgeschlossen (${deviceHeading})`);

    const completionDetails: TicketCompletionDetails = {
      outcome,
      confirmedAt: new Date().toISOString(),
      confirmedBy: confirmedBy.trim() || "Kamal Hannachi",
      workOrSaleSummary: cleanSummary,
      partsOrSerial: partsOrSerial.trim(),
      warrantyMonths: Math.max(0, Math.min(60, warrantyMonths)),
      finalGrossAmount: grossVal,
      savedToWebsite: true,
    };

    const nextItems = buildSingleGrossInvoiceItems(grossVal, cleanSummary);

    setDraftsById((prev) => ({
      ...prev,
      [ticket.id]: {
        grossPriceInput: grossVal > 0 ? String(grossVal) : "",
        noteInput: cleanSummary,
      },
    }));

    await updateTicket(
      ticket.id,
      {
        status: "completed",
        model: partsOrSerial.trim() || ticket.model,
        technicianNotes: cleanSummary,
        invoiceItems: nextItems,
        completionDetails,
      },
      outcome === "sold"
        ? `Als Verkauft bestätigt & gespeichert (${ticket.id})`
        : `Als Service / Garantie bestätigt & gespeichert (${ticket.id})`,
      ticket
    );

    setExpandedDetailsIds((prev) => ({ ...prev, [ticket.id]: true }));
    setSavingCompletion(false);
    setCompletionModal(null);
  };

  // Customer History grouping by phone number or email address
  const ticketsByCustomer = useMemo(() => {
    const map = new Map<string, AdminRepairTicket[]>();
    for (const t of tickets) {
      const key = getCustomerIdentityKey(t);
      if (!key) continue;
      const arr = map.get(key) || [];
      arr.push(t);
      map.set(key, arr);
    }
    return map;
  }, [tickets]);

  // Summary Counts across the 3 simplified statuses + scope counts
  const counts = useMemo(() => {
    let newCount = 0;
    let inProgressCount = 0;
    let completedCount = 0;
    let marketplaceCount = 0;
    let repairCount = 0;
    let homeVisitCount = 0;
    let workshopCount = 0;

    for (const t of tickets) {
      const st = normalizeSimpleStatus(t.status);
      if (st === "new") newCount++;
      else if (st === "in_progress") inProgressCount++;
      else completedCount++;

      if (isMarketplaceTicket(t)) marketplaceCount++;
      else repairCount++;

      if (t.visitType === "home_visit") homeVisitCount++;
      else workshopCount++;
    }

    return {
      all: tickets.length,
      new: newCount,
      in_progress: inProgressCount,
      completed: completedCount,
      marketplace: marketplaceCount,
      repair: repairCount,
      home_visit: homeVisitCount,
      workshop: workshopCount,
    };
  }, [tickets]);

  // Filtered & Sorted Tickets
  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = tickets.filter((t) => {
      const simpleSt = normalizeSimpleStatus(t.status);
      if (statusFilter !== "all" && simpleSt !== statusFilter) return false;

      if (scopeFilter === "marketplace" && !isMarketplaceTicket(t)) return false;
      if (scopeFilter === "repair" && isMarketplaceTicket(t)) return false;
      if (scopeFilter === "home_visit" && t.visitType !== "home_visit") return false;
      if (scopeFilter === "workshop" && t.visitType !== "workshop") return false;

      if (q) {
        const hay = [
          t.id,
          t.name,
          t.phone,
          t.email,
          t.device,
          t.customDevice,
          t.brand,
          t.model,
          t.problem,
          t.zip,
          t.streetAddress,
          t.technicianNotes,
          t.marketplaceItemTitle || "",
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    if (sortBy === "urgency") {
      return [...list].sort((a, b) => {
        const wa = ADMIN_URGENCY_META[a.urgency]?.priorityWeight || 1;
        const wb = ADMIN_URGENCY_META[b.urgency]?.priorityWeight || 1;
        if (wb !== wa) return wb - wa;
        return (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0);
      });
    }

    if (sortBy === "scheduled") {
      return [...list].sort((a, b) => {
        const da = a.scheduledDate || "9999-99-99";
        const db = b.scheduledDate || "9999-99-99";
        if (da !== db) return da.localeCompare(db);
        return (a.scheduledSlot || "").localeCompare(b.scheduledSlot || "");
      });
    }

    return list;
  }, [tickets, statusFilter, scopeFilter, searchQuery, sortBy]);

  // Scheduled Tickets for "Heute & Termine" Agenda View
  const scheduledTickets = useMemo(() => {
    return tickets
      .filter((t) => Boolean(t.scheduledDate) && normalizeSimpleStatus(t.status) !== "completed")
      .sort((a, b) => {
        const da = a.scheduledDate || "9999-99-99";
        const db = b.scheduledDate || "9999-99-99";
        if (da !== db) return da.localeCompare(db);
        return (a.scheduledSlot || "").localeCompare(b.scheduledSlot || "");
      });
  }, [tickets]);

  const unscheduledOpenTickets = useMemo(
    () =>
      tickets.filter(
        (t) => !t.scheduledDate && normalizeSimpleStatus(t.status) !== "completed"
      ),
    [tickets]
  );

  // Selection helpers & bulk actions
  const selectedSet = useMemo(() => new Set(selectedTicketIds), [selectedTicketIds]);

  const allFilteredSelected = useMemo(
    () =>
      filteredTickets.length > 0 &&
      filteredTickets.every((t) => selectedSet.has(t.id)),
    [filteredTickets, selectedSet]
  );

  const toggleSelectTicket = (ticketId: string) => {
    setConfirmBulkDelete(false);
    setSelectedTicketIds((prev) =>
      prev.includes(ticketId)
        ? prev.filter((id) => id !== ticketId)
        : [...prev, ticketId]
    );
  };

  const toggleSelectAllFiltered = () => {
    setConfirmBulkDelete(false);
    if (allFilteredSelected) {
      const filteredIdSet = new Set(filteredTickets.map((t) => t.id));
      setSelectedTicketIds((prev) => prev.filter((id) => !filteredIdSet.has(id)));
    } else {
      const combined = new Set([
        ...selectedTicketIds,
        ...filteredTickets.map((t) => t.id),
      ]);
      setSelectedTicketIds(Array.from(combined));
    }
  };

  const handleBulkStatusUpdate = async (newStatus: SimpleAdminStatus) => {
    if (selectedTicketIds.length === 0) return;
    const targetIds = [...selectedTicketIds];
    const targetSet = new Set(targetIds);
    const nowIso = new Date().toISOString();

    setTickets((prev) =>
      prev.map((t) =>
        targetSet.has(t.id) ? { ...t, status: newStatus, updatedAt: nowIso } : t
      )
    );

    if (isAuthenticated) {
      try {
        const res = await fetch("/api/admin/tickets/bulk", {
          method: "POST",
          credentials: "include",
          headers: buildAdminHeaders(token, true),
          body: JSON.stringify({
            ids: targetIds,
            action: "status",
            status: newStatus,
          }),
        });
        if (!res.ok) {
          await fetchTickets(token);
          showToast("Sammel-Status konnte nicht gespeichert werden");
          return;
        }
      } catch {
        await fetchTickets(token);
        showToast("Serverfehler beim Sammel-Status");
        return;
      }
    }

    const statusLabel =
      SIMPLE_STATUS_OPTIONS.find((s) => s.value === newStatus)?.label || newStatus;
    showToast(
      `${targetIds.length} ${
        targetIds.length === 1 ? "Auftrag" : "Aufträge"
      } auf „${statusLabel}“ gesetzt`
    );
  };

  const handleBulkDelete = async () => {
    if (selectedTicketIds.length === 0) return;
    const targetIds = [...selectedTicketIds];
    const targetSet = new Set(targetIds);

    for (const id of targetIds) {
      removePendingSyncId(id);
    }

    setConfirmBulkDelete(false);

    if (isAuthenticated) {
      try {
        const res = await fetch("/api/admin/tickets/bulk", {
          method: "POST",
          credentials: "include",
          headers: buildAdminHeaders(token, true),
          body: JSON.stringify({
            ids: targetIds,
            action: "delete",
          }),
        });
        if (!res.ok) {
          showToast("Aufträge konnten nicht gelöscht werden");
          return;
        }
      } catch {
        showToast("Serverfehler beim Löschen");
        return;
      }
    }

    setTickets((prev) => prev.filter((t) => !targetSet.has(t.id)));
    setSelectedTicketIds([]);

    showToast(
      `${targetIds.length} ${
        targetIds.length === 1 ? "Auftrag" : "Aufträge"
      } gelöscht`
    );
  };

  const handleBulkPdfExport = () => {
    if (selectedTicketIds.length === 0) return;
    const targetSet = new Set(selectedTicketIds);
    const selectedList = tickets
      .filter((t) => targetSet.has(t.id))
      .map((t) => resolveTicketWithDraft(t));

    if (selectedList.length === 0) return;
    setPrintTickets(selectedList);
    setIsPrintPreviewOpen(true);
  };

  const handleBulkCsvExport = () => {
    if (selectedTicketIds.length === 0) return;
    const targetSet = new Set(selectedTicketIds);
    const selectedList = tickets
      .filter((t) => targetSet.has(t.id))
      .map((t) => resolveTicketWithDraft(t));
    exportTicketsToCsv(selectedList);
    showToast(`CSV für ${selectedList.length} Aufträge exportiert`);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-surface dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="text-sm font-medium text-ink-muted">Auftragsbuch wird geladen…</div>
      </div>
    );
  }

  // ── 1. SERVER-VERIFIED ADMIN LOGIN GATE ───────────────────────────────────
  if (!isAuthenticated) {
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
              onClick={toggleTheme}
              aria-label={isDark ? "Hellmodus aktivieren" : "Dunkelmodus aktivieren"}
              aria-pressed={isDark}
              title={isDark ? "Zum Hellmodus wechseln" : "Zum Dunkelmodus wechseln"}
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

          <form onSubmit={(e) => void handleLogin(e)} className="space-y-4">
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
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    if (authError) setAuthError(null);
                  }}
                  placeholder="Passwort eingeben"
                  autoComplete="current-password"
                  autoFocus
                  className="w-full min-h-[48px] pl-10 pr-12 py-2.5 rounded-xl bg-surface dark:bg-slate-950 border border-primary/[0.12] dark:border-white/15 text-base font-mono text-primary dark:text-white focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Passwort verbergen" : "Passwort anzeigen"}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full text-ink-muted hover:text-primary dark:hover:text-white transition-colors cursor-pointer"
                >
                  <span key={showPassword ? "pw-off" : "pw-on"} className="inline-flex">
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </span>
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
              <span key={authLoading ? "auth-busy" : "auth-idle"}>
                {authLoading ? "Wird geprüft…" : "Anmelden"}
              </span>
            </button>
          </form>
        </div>

        <div translate="no" className="notranslate max-w-5xl w-full mx-auto text-center text-xs text-ink-muted">
          {business.name} · {business.street}, {business.zip} {business.city}
        </div>
      </div>
    );
  }

  // ── 2. SIMPLIFIED SINGLE-PAGE ADMIN WORKSPACE ─────────────────────────────
  return (
    <div className="min-h-screen bg-surface dark:bg-slate-950 text-ink dark:text-slate-100">
      {/* Screen-Only Workspace (Hidden when printing receipt) */}
      <div className="print:hidden pb-28 md:pb-24">
        {/* Unified Hannachi Frosted Top Navigation Bar */}
        <header className="sticky top-0 z-30 border-b border-primary/[0.08] dark:border-white/[0.1] bg-white/88 dark:bg-slate-950/85 backdrop-blur-xl backdrop-saturate-150">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-[64px] lg:h-[68px] flex items-center justify-between gap-3 sm:gap-6">
            {/* Zone 1: Back link on mobile + Signature Royal-Blue Italic Hannachi Wordmark */}
            <div className="flex items-center gap-2 min-w-0">
              <Link
                href="/"
                title="Zurück zur Website"
                aria-label="Zurück zur Website"
                className="md:hidden min-h-[42px] min-w-[42px] -ml-1.5 inline-flex items-center justify-center rounded-full text-primary/70 dark:text-slate-300 hover:text-accent hover:bg-primary/[0.05] dark:hover:bg-white/[0.08] transition-colors shrink-0"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <Link
                href="/admin"
                aria-label="Hannachi Auftragsbuch"
                className="group relative inline-flex flex-col items-stretch whitespace-nowrap py-1 rounded-xl"
              >
                <span
                  dir="ltr"
                  translate="no"
                  style={{ fontFamily: '"Georgia", "Times New Roman", Times, serif' }}
                  className="notranslate select-none italic font-bold tracking-[-0.015em] text-[24px] sm:text-[26px] lg:text-[28px] leading-[0.95] text-[#003399] dark:text-white transition-opacity duration-150 group-hover:opacity-80"
                >
                  Hannachi
                </span>
                <span
                  aria-hidden="true"
                  className="mt-[3px] h-[2px] w-full rounded-full bg-gradient-to-r from-[#003399] via-[#0055D4] to-[#60A5FA] dark:from-[#38BDF8] dark:via-[#60A5FA] dark:to-white/90"
                />
                <span
                  aria-hidden="true"
                  className="mt-[3px] text-[8.5px] sm:text-[9px] font-bold uppercase tracking-[0.14em] leading-none text-[#003399]/90 dark:text-sky-200/90 select-none"
                >
                  Auftragsbuch · Admin
                </span>
              </Link>
            </div>

            {/* Zone 2: Minimal Desktop Utilities */}
            <nav className="hidden md:flex items-center gap-6 text-[13.5px] font-medium text-primary/75 dark:text-slate-300">
              <Link
                href="/"
                className="hover:text-accent dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Website
              </Link>
              <button
                type="button"
                onClick={() => {
                  void fetchTickets(token);
                  showToast("Auftragsliste aktualisiert");
                }}
                className="hover:text-accent dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingTickets ? "animate-spin" : ""}`} />
                <span>Aktualisieren</span>
              </button>
            </nav>

            {/* Zone 3: Theme Toggle + Primary Action + Logout */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? "Hellmodus aktivieren" : "Dunkelmodus aktivieren"}
                aria-pressed={isDark}
                title={isDark ? "Zum Hellmodus wechseln" : "Zum Dunkelmodus wechseln"}
                className="inline-flex h-10 w-10 min-h-[40px] min-w-[40px] items-center justify-center rounded-full text-primary/70 dark:text-slate-300 hover:text-accent dark:hover:text-white hover:bg-primary/[0.05] dark:hover:bg-white/[0.08] transition-colors shrink-0 cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  void fetchTickets(token);
                  showToast("Auftragsliste aktualisiert");
                }}
                title="Aufträge aktualisieren"
                aria-label="Aufträge aktualisieren"
                className="md:hidden min-h-[40px] min-w-[40px] rounded-full border border-primary/[0.12] dark:border-white/15 text-primary/75 dark:text-slate-300 hover:text-accent transition-colors inline-flex items-center justify-center cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${loadingTickets ? "animate-spin" : ""}`} />
              </button>
              <button
                type="button"
                onClick={openNewOrderModal}
                className="min-h-[40px] px-4 sm:px-5 py-2 rounded-full bg-accent hover:bg-accent-hover text-white font-semibold text-xs sm:text-sm transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.25]" />
                <span className="sm:hidden">Neu</span>
                <span className="hidden sm:inline">Neuer Auftrag</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                title="Abmelden"
                aria-label="Abmelden"
                className="min-h-[40px] min-w-[40px] sm:min-w-0 px-2.5 sm:px-3.5 py-2 rounded-full border border-primary/[0.12] dark:border-white/15 text-xs font-semibold text-ink-muted hover:text-primary dark:hover:text-white hover:border-accent/40 hover:bg-surface dark:hover:bg-slate-900 transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                <span className="hidden sm:inline">Abmelden</span>
              </button>
            </div>
          </div>
        </header>

        {/* Save Feedback Toast */}
        {saveToast && (
          <div className="fixed top-[72px] inset-x-3 sm:inset-x-auto sm:top-20 sm:right-5 mx-auto sm:mx-0 max-w-sm z-50 bg-primary dark:bg-slate-800 text-white px-4 py-2.5 rounded-full shadow-lg border border-white/15 flex items-center gap-2 text-xs font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span dir="auto" className="truncate">{saveToast}</span>
          </div>
        )}

        <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 space-y-5">
          {/* Clean 4-Tab Workspace Navigation */}
          <nav
            aria-label="Admin Bereiche"
            className="fixed bottom-0 inset-x-0 z-40 border-t border-primary/[0.08] dark:border-white/10 bg-white/92 dark:bg-slate-950/90 backdrop-blur-xl px-1.5 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] grid grid-cols-5 gap-1 shadow-[0_-4px_20px_rgba(11,28,61,0.06)] md:static md:rounded-full md:border md:border-primary/[0.08] md:dark:border-white/10 md:bg-white md:dark:bg-slate-900 md:p-1.5 md:shadow-[0_2px_10px_rgba(11,28,61,0.03)]"
          >
            <button
              type="button"
              onClick={() => setActiveTab("orders")}
              className={`min-h-[46px] md:min-h-[42px] rounded-xl md:rounded-full px-1.5 md:px-4 py-1.5 md:py-2 text-[11px] md:text-sm font-semibold transition-colors flex flex-col md:flex-row items-center justify-center gap-0.5 md:gap-2 cursor-pointer tabular-nums ${
                activeTab === "orders"
                  ? "bg-accent text-white shadow-xs"
                  : "text-ink-muted hover:text-primary dark:hover:text-white hover:bg-surface dark:hover:bg-slate-800/60"
              }`}
            >
              <ClipboardList className="w-4 h-4 shrink-0" />
              <span className="truncate max-w-full">
                Aufträge ({counts.all})
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("schedule")}
              className={`min-h-[46px] md:min-h-[42px] rounded-xl md:rounded-full px-1.5 md:px-4 py-1.5 md:py-2 text-[11px] md:text-sm font-semibold transition-colors flex flex-col md:flex-row items-center justify-center gap-0.5 md:gap-2 cursor-pointer tabular-nums ${
                activeTab === "schedule"
                  ? "bg-accent text-white shadow-xs"
                  : "text-ink-muted hover:text-primary dark:hover:text-white hover:bg-surface dark:hover:bg-slate-800/60"
              }`}
            >
              <CalendarDays className="w-4 h-4 shrink-0" />
              <span className="truncate max-w-full">Termine ({scheduledTickets.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("parts")}
              data-testid="admin-tab-parts-btn"
              className={`min-h-[46px] md:min-h-[42px] rounded-xl md:rounded-full px-1.5 md:px-4 py-1.5 md:py-2 text-[11px] md:text-sm font-semibold transition-colors flex flex-col md:flex-row items-center justify-center gap-0.5 md:gap-2 cursor-pointer ${
                activeTab === "parts"
                  ? "bg-accent text-white shadow-xs"
                  : "text-ink-muted hover:text-primary dark:hover:text-white hover:bg-surface dark:hover:bg-slate-800/60"
              }`}
            >
              <Package className="w-4 h-4 shrink-0" />
              <span className="md:hidden truncate max-w-full">Teile</span>
              <span className="hidden md:inline truncate">Ersatzteile</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("website")}
              data-testid="admin-tab-website-btn"
              className={`min-h-[46px] md:min-h-[42px] rounded-xl md:rounded-full px-1.5 md:px-4 py-1.5 md:py-2 text-[11px] md:text-sm font-semibold transition-colors flex flex-col md:flex-row items-center justify-center gap-0.5 md:gap-2 cursor-pointer ${
                activeTab === "website"
                  ? "bg-accent text-white shadow-xs"
                  : "text-ink-muted hover:text-primary dark:hover:text-white hover:bg-surface dark:hover:bg-slate-800/60"
              }`}
            >
              <Globe className="w-4 h-4 shrink-0" />
              <span className="truncate max-w-full">Website</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("branding")}
              data-testid="admin-tab-branding-btn"
              className={`min-h-[46px] md:min-h-[42px] rounded-xl md:rounded-full px-1.5 md:px-4 py-1.5 md:py-2 text-[11px] md:text-sm font-semibold transition-colors flex flex-col md:flex-row items-center justify-center gap-0.5 md:gap-2 cursor-pointer ${
                activeTab === "branding"
                  ? "bg-accent text-white shadow-xs"
                  : "text-ink-muted hover:text-primary dark:hover:text-white hover:bg-surface dark:hover:bg-slate-800/60"
              }`}
            >
              <QrCode className="w-4 h-4 shrink-0" />
              <span className="md:hidden truncate max-w-full">Karte</span>
              <span className="hidden md:inline truncate">Visitenkarte &amp; Logo</span>
            </button>
          </nav>

          {activeTab === "branding" ? (
            <AdminBrandCardStudio onToast={showToast} />
          ) : activeTab === "parts" ? (
            <AdminSpareParts token={token} onToast={showToast} />
          ) : activeTab === "website" ? (
            <AdminWebsiteControl token={token} onToast={showToast} />
          ) : activeTab === "schedule" ? (
            <section aria-label="Tagesplan und Termine" className="space-y-5">
              {/* Google Calendar Live Integration & 1-Click Sync */}
              <GoogleCalendarScheduler
                mode="admin"
                scheduledTickets={scheduledTickets}
                onToast={showToast}
              />

              <div className="bg-white dark:bg-slate-900 border border-primary/[0.08] dark:border-white/10 rounded-[22px] px-5 py-4 flex items-center justify-between gap-3 shadow-[0_2px_10px_rgba(11,28,61,0.03)]">
                <h2 className="text-base sm:text-lg font-bold tracking-tight text-primary dark:text-white tabular-nums">
                  Termine ({scheduledTickets.length})
                </h2>
                <button
                  type="button"
                  onClick={openNewOrderModal}
                  className="min-h-[40px] px-4.5 py-2 rounded-full bg-accent hover:bg-accent-hover text-white font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-colors"
                >
                  <Plus className="w-4 h-4 stroke-[2.25]" />
                  Neuer Auftrag
                </button>
              </div>

              {scheduledTickets.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 border border-primary/[0.08] dark:border-white/10 rounded-[24px] p-8 text-center shadow-[0_2px_10px_rgba(11,28,61,0.03)]">
                  <p className="text-sm font-medium text-ink-muted">
                    Keine Termine
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  {([
                    {
                      key: "today",
                      label: "Heute",
                      badgeClass: "text-emerald-700 dark:text-emerald-400",
                      list: scheduledTickets.filter(
                        (t) => t.scheduledDate === getTodayIsoDate(0)
                      ),
                    },
                    {
                      key: "tomorrow",
                      label: "Morgen",
                      badgeClass: "text-amber-700 dark:text-amber-300",
                      list: scheduledTickets.filter(
                        (t) => t.scheduledDate === getTodayIsoDate(1)
                      ),
                    },
                    {
                      key: "upcoming",
                      label: "Weitere Termine",
                      badgeClass: "text-ink-muted",
                      list: scheduledTickets.filter(
                        (t) =>
                          t.scheduledDate !== getTodayIsoDate(0) &&
                          t.scheduledDate !== getTodayIsoDate(1)
                      ),
                    },
                  ] as const)
                    .filter((g) => g.list.length > 0)
                    .map((group) => (
                      <div key={group.key} className="space-y-3">
                        <div className="flex items-center justify-between px-1">
                          <h3
                            className={`text-xs font-semibold tabular-nums ${group.badgeClass}`}
                          >
                            {group.label} ({group.list.length})
                          </h3>
                        </div>
                        {group.list.map((t) => {
                          const deviceHeading = formatTicketDeviceLabel(t);
                          const resolved = resolveTicketWithDraft(t);
                          const isToday = t.scheduledDate === getTodayIsoDate(0);
                          const isTomorrow = t.scheduledDate === getTodayIsoDate(1);
                          const formattedDate = t.scheduledDate
                            ? new Date(`${t.scheduledDate}T12:00:00`).toLocaleDateString("de-DE", {
                                weekday: "short",
                                day: "2-digit",
                                month: "2-digit",
                              })
                            : "";
                          const hasPhone = hasCallablePhone(t.phone);
                          const cleanTel = (t.phone || "").replace(/[^\d+]/g, "");
                          const emailHref = buildAdminEmailReplyUrl(resolved);

                          return (
                            <article
                              key={t.id}
                              className="bg-white dark:bg-slate-900 border border-primary/[0.08] dark:border-white/10 rounded-[24px] p-5 sm:p-6 space-y-3.5 shadow-[0_2px_10px_rgba(11,28,61,0.03)]"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-primary/[0.06] dark:border-white/8">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono tabular-nums">
                                  <span
                                    key={isToday ? "today" : isTomorrow ? "tomorrow" : "date"}
                                    className={`font-sans font-semibold ${
                                      isToday
                                        ? "text-emerald-700 dark:text-emerald-400"
                                        : isTomorrow
                                        ? "text-amber-700 dark:text-amber-300"
                                        : "text-primary dark:text-white"
                                    }`}
                                  >
                                    {isToday ? "Heute" : isTomorrow ? "Morgen" : formattedDate}
                                  </span>
                                  <span aria-hidden="true" className="text-ink-faint">·</span>
                                  <span dir="ltr" translate="no" className="notranslate font-semibold text-primary dark:text-white">
                                    {t.scheduledSlot}
                                  </span>
                                  <span aria-hidden="true" className="text-ink-faint">·</span>
                                  <span dir="ltr" translate="no" className="notranslate text-ink-muted">
                                    {t.id}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => openCompletionModal(t)}
                                  className="min-h-[38px] px-4 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-600 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Abschließen</span>
                                </button>
                              </div>

                              <div className="space-y-1.5">
                                <h3 className="text-base sm:text-lg font-bold text-primary dark:text-white">
                                  <span dir="auto">{t.name}</span>{" "}
                                  <span aria-hidden="true" className="text-ink-faint font-normal">·</span>{" "}
                                  <span className="text-accent dark:text-accent-light font-semibold">{deviceHeading}</span>
                                </h3>
                                <p dir="auto" className="text-sm text-ink-muted leading-relaxed">
                                  {t.problem}
                                </p>
                                {(hasPhone || t.email?.trim()) && (
                                  <p className="text-xs font-mono text-ink-muted pt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                                    {hasPhone && (
                                      <span dir="ltr" translate="no" className="notranslate">
                                        {t.phone}
                                      </span>
                                    )}
                                    {t.email?.trim() && (
                                      <span dir="ltr" translate="no" className="notranslate">
                                        {t.email.trim()}
                                      </span>
                                    )}
                                  </p>
                                )}
                                {t.visitType === "home_visit" && (t.streetAddress || safeCleanZip(t.zip)) && (
                                  <p dir="auto" className="text-xs text-ink-muted">
                                    {[t.streetAddress, safeCleanZip(t.zip)]
                                      .filter(Boolean)
                                      .join(", ")}
                                  </p>
                                )}
                              </div>

                              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch gap-2 pt-1">
                                {hasPhone && (
                                  <>
                                    <a
                                      href={`tel:${cleanTel}`}
                                      className="min-h-[40px] px-4 py-2 rounded-full bg-accent hover:bg-accent-hover text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                                    >
                                      <Phone className="w-3.5 h-3.5 shrink-0" />
                                      <span>Anrufen</span>
                                    </a>
                                    <a
                                      href={buildAdminWhatsAppReplyUrl(resolved, "appointment")}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="min-h-[40px] px-4 py-2 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                                    >
                                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                                      <span>Termin bestätigen</span>
                                    </a>
                                    <a
                                      href={buildAdminWhatsAppReplyUrl(resolved, "on_the_way")}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="min-h-[40px] px-4 py-2 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 hover:border-accent/40 hover:bg-surface dark:hover:bg-slate-800 text-primary dark:text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                                    >
                                      <MessageCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                      <span>Auf dem Weg</span>
                                    </a>
                                  </>
                                )}
                                {emailHref && (
                                  <a
                                    href={emailHref}
                                    className={`min-h-[40px] px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                                      hasPhone
                                        ? "border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 hover:border-accent/40 hover:bg-surface dark:hover:bg-slate-800 text-primary dark:text-white"
                                        : "bg-accent hover:bg-accent-hover text-white"
                                    }`}
                                  >
                                    <Mail className={`w-3.5 h-3.5 shrink-0 ${hasPhone ? "text-accent dark:text-accent-light" : ""}`} />
                                    <span>E-Mail senden</span>
                                  </a>
                                )}
                                {t.visitType === "home_visit" && (
                                  <a
                                    href={
                                      isSafeGoogleMapsUrl(t.mapsLocationUrl)
                                        ? t.mapsLocationUrl
                                        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                            [t.streetAddress, t.zip.replace(" (Werkstatt)", "")]
                                              .filter(Boolean)
                                              .join(", ")
                                          )}`
                                    }
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="min-h-[40px] px-4 py-2 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 hover:border-accent/40 hover:bg-surface dark:hover:bg-slate-800 text-xs font-semibold text-primary dark:text-white inline-flex items-center justify-center gap-1.5 transition-colors"
                                  >
                                    <MapPin className="w-3.5 h-3.5 text-accent dark:text-accent-light shrink-0" />
                                    <span>Route</span>
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleOpenPrintPreview(t)}
                                  className="min-h-[40px] px-4 py-2 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 hover:border-accent/40 hover:bg-surface dark:hover:bg-slate-800 text-xs font-semibold text-primary dark:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                                >
                                  <FileText className="w-3.5 h-3.5 text-accent dark:text-accent-light shrink-0" />
                                  <span>Beleg</span>
                                </button>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    ))}
                </div>
              )}

              {unscheduledOpenTickets.length > 0 && (
                <div className="bg-white dark:bg-slate-900 border border-primary/[0.08] dark:border-white/10 rounded-[24px] p-5 sm:p-6 space-y-3 shadow-[0_2px_10px_rgba(11,28,61,0.03)]">
                  <h3 className="text-sm font-bold text-primary dark:text-white tabular-nums">
                    Ohne Termin ({unscheduledOpenTickets.length})
                  </h3>
                  <div className="divide-y divide-primary/[0.06] dark:divide-white/8">
                    {unscheduledOpenTickets.map((t) => (
                      <div
                        key={t.id}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                      >
                        <div className="text-sm">
                          <span dir="ltr" translate="no" className="notranslate font-mono text-xs text-ink-muted">
                            {t.id}
                          </span>{" "}
                          <span aria-hidden="true" className="text-ink-faint">·</span>{" "}
                          <span dir="auto" className="font-semibold text-primary dark:text-white">
                            {t.name}
                          </span>{" "}
                          <span className="text-ink-muted">({formatTicketDeviceLabel(t)})</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              void updateTicket(
                                t.id,
                                { scheduledDate: getTodayIsoDate(0), status: "in_progress" },
                                `Auftrag ${t.id} für Heute eingeplant`
                              )
                            }
                            className="min-h-[38px] sm:min-h-[36px] px-4 py-1.5 rounded-full bg-accent hover:bg-accent-hover text-white text-xs font-semibold cursor-pointer transition-colors"
                          >
                            Auf Heute
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void updateTicket(
                                t.id,
                                { scheduledDate: getTodayIsoDate(1), status: "in_progress" },
                                `Auftrag ${t.id} für Morgen eingeplant`
                              )
                            }
                            className="min-h-[38px] sm:min-h-[36px] px-4 py-1.5 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 hover:border-accent/40 hover:bg-surface dark:hover:bg-slate-800 text-xs font-semibold text-primary dark:text-white cursor-pointer transition-colors"
                          >
                            Auf Morgen
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          ) : (
            <>

          <AdminInsights
            tickets={tickets}
            onShowNew={() => {
              setStatusFilter("new");
              setSortBy("newest");
            }}
            onShowSchedule={() => setActiveTab("schedule")}
          />

          {/* Compact 3-Column Status Strip */}
          <section aria-label="Auftragsübersicht" className="grid grid-cols-3 items-stretch gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === "new" ? "all" : "new")}
              className={`h-full min-h-[62px] flex items-center justify-between gap-2 text-left px-4 py-3 sm:px-5 sm:py-3.5 rounded-[20px] border transition-colors cursor-pointer shadow-[0_2px_10px_rgba(11,28,61,0.03)] ${
                statusFilter === "new"
                  ? "bg-accent/[0.08] dark:bg-accent/20 border-accent/45"
                  : "bg-white dark:bg-slate-900 border-primary/[0.08] dark:border-white/10 hover:border-accent/40"
              }`}
            >
              <span data-compact-label="true" className="text-xs sm:text-sm font-semibold text-accent dark:text-accent-light truncate">
                Neu
              </span>
              <span className="text-xl sm:text-2xl font-mono font-extrabold text-primary dark:text-white tabular-nums">
                {counts.new}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                setStatusFilter(statusFilter === "in_progress" ? "all" : "in_progress")
              }
              className={`h-full min-h-[62px] flex items-center justify-between gap-2 text-left px-4 py-3 sm:px-5 sm:py-3.5 rounded-[20px] border transition-colors cursor-pointer shadow-[0_2px_10px_rgba(11,28,61,0.03)] ${
                statusFilter === "in_progress"
                  ? "bg-amber-50/80 dark:bg-amber-500/15 border-amber-300 dark:border-amber-400/50"
                  : "bg-white dark:bg-slate-900 border-primary/[0.08] dark:border-white/10 hover:border-amber-300/70"
              }`}
            >
              <span data-compact-label="true" className="text-xs sm:text-sm font-semibold text-amber-800 dark:text-amber-300 truncate">
                <span className="sm:hidden">Arbeit</span>
                <span className="hidden sm:inline">In Arbeit</span>
              </span>
              <span className="text-xl sm:text-2xl font-mono font-extrabold text-primary dark:text-white tabular-nums">
                {counts.in_progress}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                setStatusFilter(statusFilter === "completed" ? "all" : "completed")
              }
              className={`h-full min-h-[62px] flex items-center justify-between gap-2 text-left px-4 py-3 sm:px-5 sm:py-3.5 rounded-[20px] border transition-colors cursor-pointer shadow-[0_2px_10px_rgba(11,28,61,0.03)] ${
                statusFilter === "completed"
                  ? "bg-emerald-50/80 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-400/50"
                  : "bg-white dark:bg-slate-900 border-primary/[0.08] dark:border-white/10 hover:border-emerald-300/70"
              }`}
            >
              <span data-compact-label="true" className="text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-300 truncate">
                Erledigt
              </span>
              <span className="text-xl sm:text-2xl font-mono font-extrabold text-primary dark:text-white tabular-nums">
                {counts.completed}
              </span>
            </button>
          </section>

          {/* Simple Search, Sort & Collapsible Extra Filter Bar */}
          <section className="bg-white dark:bg-slate-900 border border-primary/[0.08] dark:border-white/10 rounded-[22px] p-3.5 sm:p-4 space-y-3 shadow-[0_2px_10px_rgba(11,28,61,0.03)]">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              {/* Main Search Input */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-ink-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Kunde, E-Mail, Telefon oder Gerät suchen…"
                  className="w-full min-h-[44px] pl-11 pr-10 py-2 rounded-full bg-surface dark:bg-slate-950 border border-primary/[0.1] dark:border-white/12 text-base sm:text-sm text-ink placeholder:text-ink-muted focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-full text-ink-muted hover:text-ink cursor-pointer"
                    aria-label="Suche löschen"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {statusFilter !== "all" && (
                  <button
                    type="button"
                    onClick={() => setStatusFilter("all")}
                    className="min-h-[44px] px-4 py-2 rounded-full bg-accent hover:bg-accent-hover text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors tabular-nums"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Alle ({counts.all})</span>
                  </button>
                )}

                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as "newest" | "urgency" | "scheduled")
                  }
                  aria-label="Aufträge sortieren"
                  className="min-h-[44px] flex-1 sm:flex-none px-4 py-2 rounded-full bg-surface dark:bg-slate-950 border border-primary/[0.1] dark:border-white/12 text-sm font-medium text-ink focus:bg-white dark:focus:bg-slate-950 focus:outline-none focus:border-accent shrink-0 transition-colors"
                >
                  <option value="newest">Neueste zuerst</option>
                  <option value="urgency">Dringende zuerst</option>
                  <option value="scheduled">Nach Termin</option>
                </select>

                {tickets.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowExtraFilters((prev) => !prev)}
                    aria-expanded={showExtraFilters}
                    className={`min-h-[44px] px-4 py-2 rounded-full border text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      showExtraFilters || scopeFilter !== "all" || selectedTicketIds.length > 0
                        ? "border-accent/50 bg-accent/10 text-accent dark:text-accent-light"
                        : "border-primary/[0.1] dark:border-white/12 bg-surface dark:bg-slate-950 text-ink-muted hover:text-primary dark:hover:text-white hover:bg-white dark:hover:bg-slate-900"
                    }`}
                  >
                    <SlidersHorizontal className="w-4 h-4 shrink-0" />
                    <span>{scopeFilter !== "all" ? "Filter (1)" : "Filter"}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Collapsible Scope Filter + Bulk Selection + CSV Export */}
            {showExtraFilters && tickets.length > 0 && (
              <div className="pt-3 border-t border-primary/[0.06] dark:border-white/8 space-y-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-medium text-ink-muted mr-1">
                    Bereich:
                  </span>
                  {(
                    [
                      { id: "all" as const, label: "Alle", count: counts.all },
                      { id: "repair" as const, label: "Ersatzteile & Garantie", count: counts.repair },
                      { id: "marketplace" as const, label: "Verkauf", count: counts.marketplace },
                      { id: "home_visit" as const, label: "Lieferung vor Ort", count: counts.home_visit },
                      { id: "workshop" as const, label: "Übergabe nach Termin", count: counts.workshop },
                    ]
                  ).map((sc) => {
                    const active = scopeFilter === sc.id;
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => setScopeFilter(sc.id)}
                        className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                          active
                            ? "bg-accent text-white shadow-xs"
                            : "bg-surface dark:bg-slate-950 border border-primary/[0.08] dark:border-white/10 text-ink-muted hover:text-primary dark:hover:text-white hover:border-accent/40"
                        }`}
                      >
                        {sc.label} ({sc.count})
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {filteredTickets.length > 0 && (
                    <button
                      type="button"
                      onClick={toggleSelectAllFiltered}
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-full border text-xs font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer tabular-nums ${
                        allFilteredSelected
                          ? "bg-accent/10 border-accent/50 text-accent dark:text-accent-light"
                          : "bg-surface dark:bg-slate-950 border-primary/[0.1] dark:border-white/12 text-ink-muted hover:text-primary dark:hover:text-white hover:border-accent/40"
                      }`}
                    >
                      {allFilteredSelected ? (
                        <CheckSquare className="w-4 h-4 text-accent dark:text-accent-light shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 shrink-0" />
                      )}
                      <span>
                        {allFilteredSelected
                          ? "Auswahl aufheben"
                          : `Alle auswählen (${filteredTickets.length})`}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      exportTicketsToCsv(
                        filteredTickets.map((t) => resolveTicketWithDraft(t))
                      );
                      showToast("Excel / CSV Datei heruntergeladen");
                    }}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-full border border-primary/[0.1] dark:border-white/12 bg-surface dark:bg-slate-950 hover:bg-white dark:hover:bg-slate-900 hover:border-accent/40 text-xs font-semibold text-primary dark:text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Download className="w-3.5 h-3.5 text-accent dark:text-accent-light" />
                    <span translate="no" className="notranslate">Excel / CSV exportieren</span>
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* Main Single-Page Customer List */}
          {tickets.length === 0 ? (
            <section className="bg-white dark:bg-slate-900 border border-primary/[0.08] dark:border-white/10 rounded-[24px] p-10 text-center max-w-md mx-auto my-8 shadow-[0_2px_10px_rgba(11,28,61,0.03)]">
              <h2 className="text-base font-bold text-primary dark:text-white">
                Keine Anfragen
              </h2>
              <button
                type="button"
                onClick={openNewOrderModal}
                className="mt-4 min-h-[42px] px-6 py-2.5 rounded-full bg-accent hover:bg-accent-hover text-white font-semibold text-sm transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.25]" />
                Neuer Auftrag
              </button>
            </section>
          ) : filteredTickets.length === 0 ? (
            <section className="bg-white dark:bg-slate-900 border border-primary/[0.08] dark:border-white/10 rounded-[24px] p-8 text-center shadow-[0_2px_10px_rgba(11,28,61,0.03)]">
              <p className="text-sm font-medium text-ink">
                Keine Treffer
              </p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("all");
                  setScopeFilter("all");
                  setSearchQuery("");
                }}
                className="mt-3 px-5 py-2 rounded-full bg-accent text-white text-xs font-semibold hover:bg-accent-hover transition-colors cursor-pointer"
              >
                Alle anzeigen ({tickets.length})
              </button>
            </section>
          ) : (
            <section className="space-y-4 sm:space-y-5" aria-label="Kundenaufträge">
              {filteredTickets.map((ticket) => {
                const isSelected = selectedSet.has(ticket.id);
                const showBulkCheckbox = showExtraFilters || selectedTicketIds.length > 0;
                const simpleStatus = normalizeSimpleStatus(ticket.status);
                const isCompleted = simpleStatus === "completed";
                const comp = ticket.completionDetails;
                const isDetailsOpen = Boolean(expandedDetailsIds[ticket.id]);
                const deviceHeading = formatTicketDeviceLabel(ticket);
                const draft = draftsById[ticket.id] || {
                  grossPriceInput: "",
                  noteInput: ticket.technicianNotes || "",
                };
                const isDirty = isTicketDraftDirty(ticket);
                const resolvedForTotals = resolveTicketWithDraft(ticket);
                const totals = calculateTicketTotals(resolvedForTotals.invoiceItems || []);
                const hasPhone = hasCallablePhone(ticket.phone);
                const whatsappHref = hasPhone
                  ? buildAdminWhatsAppReplyUrl(resolvedForTotals)
                  : "";
                const emailHref = buildAdminEmailReplyUrl(resolvedForTotals);
                const cleanTel = (ticket.phone || "").replace(/[^\d+]/g, "");
                const customerKey = getCustomerIdentityKey(ticket);
                const customerOrderCount = customerKey
                  ? (ticketsByCustomer.get(customerKey)?.length ?? 1)
                  : 1;
                const linkedTitle =
                  comp?.marketplaceItemTitle || ticket.marketplaceItemTitle;

                const isScheduleOpen = Boolean(expandedScheduleIds[ticket.id]);
                const formattedShortDate = safeShortDateLabel(ticket.scheduledDate);

                return (
                  <article
                    key={ticket.id}
                    className={`bg-white dark:bg-slate-900 border rounded-[24px] p-5 sm:p-6 shadow-[0_2px_10px_rgba(11,28,61,0.03)] transition-colors ${
                      isSelected
                        ? "border-accent ring-1 ring-accent/30"
                        : isCompleted
                        ? "border-emerald-200 dark:border-emerald-500/30"
                        : "border-primary/[0.08] dark:border-white/10"
                    }`}
                  >
                    {/* Completed Confirmation Banner */}
                    {isCompleted && (
                      <div className="mb-4 px-4 py-2.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-500/10 border border-emerald-200/70 dark:border-emerald-500/20 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-emerald-800 dark:text-emerald-300">
                          <span className="inline-flex items-center gap-1.5 font-semibold">
                            <BadgeCheck className="w-4 h-4 shrink-0" />
                            <span>
                              Abgeschlossen ·{" "}
                              {comp?.outcome === "sold"
                                ? "Verkauft"
                                : comp?.outcome === "repaired"
                                ? "Übergabe / Garantie"
                                : "Erledigt"}
                            </span>
                          </span>
                          {comp?.warrantyMonths ? (
                            <span className="font-medium text-emerald-700 dark:text-emerald-300/90 tabular-nums">
                              · {comp.warrantyMonths} Mon. Garantie
                            </span>
                          ) : null}
                        </div>
                        {comp?.confirmedAt && (
                          <span className="font-mono text-[11px] text-emerald-700/85 dark:text-emerald-300/80 tabular-nums">
                            {safeDateTimeLabel(comp.confirmedAt, {
                              day: "2-digit",
                              month: "2-digit",
                              year: "numeric",
                            })}
                          </span>
                        )}
                      </div>
                    )}

                    {/* 1. Card Header: Customer Name, Contact (E-Mail / Phone) + 1-Tap 3-Status Switcher */}
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3.5 pb-4 border-b border-primary/[0.06] dark:border-white/8">
                      <div className="flex items-start gap-3 min-w-0">
                        {showBulkCheckbox && (
                          <label
                            htmlFor={`select-${ticket.id}`}
                            className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-xl border border-primary/[0.12] dark:border-white/15 bg-surface dark:bg-slate-950 hover:border-accent cursor-pointer shrink-0 transition-colors"
                            title="Auftrag für Sammelaktion auswählen"
                          >
                            <input
                              id={`select-${ticket.id}`}
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectTicket(ticket.id)}
                              className="w-4 h-4 accent-accent rounded cursor-pointer"
                              aria-label={`Auftrag ${ticket.id} von ${ticket.name} auswählen`}
                            />
                          </label>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-muted font-mono tabular-nums">
                            <span dir="ltr" translate="no" className="notranslate font-semibold text-ink-muted">
                              {ticket.id}
                            </span>
                            <span aria-hidden="true" className="text-ink-faint">·</span>
                            <span dir="ltr" translate="no" className="notranslate">
                              {safeDateTimeLabel(ticket.createdAt)}
                            </span>
                            {normalizeSimpleStatus(ticket.status) === "new" &&
                              (() => {
                                const w = formatWaiting(ticket.createdAt);
                                if (!w.text) return null;
                                const late = w.hours >= 24;
                                return (
                                  <span
                                    className={`font-sans text-xs font-semibold ${
                                      late
                                        ? "text-red-600 dark:text-red-400"
                                        : "text-accent dark:text-accent-light"
                                    }`}
                                  >
                                    · Wartet {w.text}
                                  </span>
                                );
                              })()}
                            {ticket.status === "parts_ordered" && (
                              <span className="font-sans text-xs font-semibold text-amber-700 dark:text-amber-300">
                                · Teil bestellt
                              </span>
                            )}
                            {ticket.urgency !== "normal" && (
                              <span className="font-sans font-semibold text-red-600 dark:text-red-400">
                                · {ADMIN_URGENCY_META[ticket.urgency]?.label || "Dringend"}
                              </span>
                            )}
                          </div>

                          <h2 dir="auto" className="mt-1 text-lg sm:text-xl font-bold text-primary dark:text-white tracking-tight truncate">
                            {ticket.name}
                          </h2>

                          <div className="mt-1 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-sm text-ink-muted">
                            {hasPhone && (
                              <span className="inline-flex items-center gap-1.5 font-mono text-xs sm:text-sm font-medium text-ink tabular-nums">
                                <Phone className="w-3.5 h-3.5 text-accent/70 dark:text-accent-light/70 shrink-0" />
                                <a
                                  href={`tel:${cleanTel}`}
                                  dir="ltr"
                                  translate="no"
                                  className="notranslate hover:text-accent underline decoration-primary/20 dark:decoration-white/25 hover:decoration-accent underline-offset-2 transition-colors"
                                >
                                  {ticket.phone}
                                </a>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleCopyText(ticket.phone, "Telefonnummer")
                                  }
                                  title="Telefonnummer kopieren"
                                  aria-label="Telefonnummer kopieren"
                                  className="min-h-[30px] min-w-[30px] inline-flex items-center justify-center rounded-full hover:bg-surface dark:hover:bg-white/10 text-ink-faint hover:text-primary dark:hover:text-white transition-colors cursor-pointer"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                              </span>
                            )}
                            {ticket.email?.trim() && (
                              <span className="inline-flex items-center gap-1.5 font-mono text-xs sm:text-sm font-medium text-ink max-w-full">
                                <Mail className="w-3.5 h-3.5 text-accent/70 dark:text-accent-light/70 shrink-0" />
                                <a
                                  href={emailHref || `mailto:${encodeURIComponent(ticket.email.trim())}`}
                                  dir="ltr"
                                  translate="no"
                                  className="notranslate hover:text-accent underline decoration-primary/20 dark:decoration-white/25 hover:decoration-accent underline-offset-2 truncate max-w-[240px] sm:max-w-[320px] transition-colors"
                                >
                                  {ticket.email.trim()}
                                </a>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleCopyText(ticket.email.trim(), "E-Mail-Adresse")
                                  }
                                  title="E-Mail kopieren"
                                  aria-label="E-Mail kopieren"
                                  className="min-h-[30px] min-w-[30px] inline-flex items-center justify-center rounded-full hover:bg-surface dark:hover:bg-white/10 text-ink-faint hover:text-primary dark:hover:text-white transition-colors cursor-pointer shrink-0"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                              </span>
                            )}
                            {ticket.visitType === "home_visit" && (
                              <span dir="auto" className="text-xs text-ink-muted truncate max-w-full">
                                {[ticket.streetAddress, safeCleanZip(ticket.zip)]
                                  .filter(Boolean)
                                  .join(", ") || "Osnabrück"}
                              </span>
                            )}
                          </div>

                          {linkedTitle && (
                            <div className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-accent dark:text-accent-light">
                              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">
                                Artikel: <span dir="auto">{linkedTitle}</span>
                              </span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* 1-Tap 3-Status Switcher (Neu | In Arbeit | Erledigt) */}
                      <div className="grid grid-cols-3 w-full lg:w-auto items-stretch p-1 rounded-full bg-surface dark:bg-slate-950 border border-primary/[0.08] dark:border-white/10 gap-1 shrink-0">
                        {SIMPLE_STATUS_OPTIONS.map((opt) => {
                          const active = simpleStatus === opt.value;
                          const activeClass =
                            opt.value === "new"
                              ? "bg-white dark:bg-accent/25 text-accent dark:text-accent-light ring-1 ring-accent/25 shadow-2xs"
                              : opt.value === "in_progress"
                              ? "bg-white dark:bg-amber-500/20 text-amber-800 dark:text-amber-200 ring-1 ring-amber-200 dark:ring-amber-400/35 shadow-2xs"
                              : "bg-white dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-200 ring-1 ring-emerald-200 dark:ring-emerald-400/35 shadow-2xs";

                          return (
                            <button
                              key={opt.value}
                              type="button"
                              data-compact-label="true"
                              onClick={() => {
                                if (opt.value === "completed" && simpleStatus !== "completed") {
                                  openCompletionModal(ticket);
                                  return;
                                }
                                void updateTicket(
                                  ticket.id,
                                  { status: opt.value },
                                  `Status auf „${opt.label}“ gesetzt`,
                                  ticket
                                );
                              }}
                              className={`min-h-[38px] px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center justify-center gap-1 ${
                                active
                                  ? activeClass
                                  : "text-ink-muted hover:text-primary dark:hover:text-white"
                              }`}
                            >
                              {active && <Check className="w-3.5 h-3.5 stroke-[2.25] shrink-0" />}
                              <span>{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 2. Pure Client Data (Gerät, Problem + optional Termin/Preis/Notiz only if set) */}
                    <div className="py-4 border-b border-primary/[0.06] dark:border-white/8 space-y-2.5">
                      <dl className="space-y-2 text-sm">
                        <div className="grid grid-cols-[68px_1fr] items-baseline gap-2">
                          <dt className="text-xs font-medium text-ink-muted">Gerät</dt>
                          <dd className="font-semibold text-primary dark:text-white">
                            <span dir="auto">{deviceHeading}</span>
                            {ticket.model && (
                              <span dir="ltr" translate="no" className="notranslate ml-1.5 text-xs font-mono font-normal text-ink-muted">
                                ({ticket.model})
                              </span>
                            )}
                          </dd>
                        </div>
                        <div className="grid grid-cols-[68px_1fr] items-baseline gap-2">
                          <dt className="text-xs font-medium text-ink-muted">Problem</dt>
                          <dd dir="auto" className="text-ink/90 dark:text-slate-200 leading-relaxed">
                            {ticket.problem}
                          </dd>
                        </div>
                      </dl>

                      {(formattedShortDate || totals.grossTotal > 0 || ticket.technicianNotes) && (
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-1.5 text-xs text-ink-muted">
                          {formattedShortDate && (
                            <span className="inline-flex items-center gap-1.5 font-medium text-ink tabular-nums">
                              <Calendar className="w-3.5 h-3.5 text-accent shrink-0" />
                              <span>
                                {formattedShortDate}
                                {ticket.scheduledSlot &&
                                ticket.scheduledSlot !== "Nach Vereinbarung"
                                  ? ` · ${ticket.scheduledSlot}`
                                  : ""}
                              </span>
                            </span>
                          )}
                          {formattedShortDate && (totals.grossTotal > 0 || (ticket.technicianNotes && !isScheduleOpen)) && (
                            <span aria-hidden="true" className="text-ink-faint">·</span>
                          )}
                          {totals.grossTotal > 0 && (
                            <span
                              dir="ltr"
                              translate="no"
                              className="notranslate font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums"
                            >
                              {formatEuro(totals.grossTotal)}
                            </span>
                          )}
                          {totals.grossTotal > 0 && ticket.technicianNotes && !isScheduleOpen && (
                            <span aria-hidden="true" className="text-ink-faint">·</span>
                          )}
                          {ticket.technicianNotes && !isScheduleOpen && (
                            <span dir="auto" className="text-ink-muted truncate max-w-[300px]">
                              {ticket.technicianNotes}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Collapsible Termin, Uhrzeit, Preis & Notiz Drawer (Opens cleanly on demand) */}
                    {isScheduleOpen && (
                    <div className="grid py-4 border-b border-primary/[0.06] dark:border-white/8 grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 items-end bg-surface/80 dark:bg-slate-950/60 -mx-5 px-5 sm:-mx-6 sm:px-6">
                      {/* Appointment Date Picker + Quick Today/Tomorrow */}
                      <div className="lg:col-span-3">
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <label
                            htmlFor={`date-${ticket.id}`}
                            className="text-xs font-medium text-ink-muted flex items-center gap-1.5"
                          >
                            <Calendar className="w-3.5 h-3.5 text-accent dark:text-accent-light" />
                            Termin
                          </label>
                          <div className="flex items-center gap-1 text-xs">
                            <button
                              type="button"
                              onClick={() =>
                                void updateTicket(
                                  ticket.id,
                                  {
                                    scheduledDate: getTodayIsoDate(0),
                                    status:
                                      simpleStatus === "new"
                                        ? "in_progress"
                                        : ticket.status,
                                  },
                                  "Termin auf Heute gesetzt"
                                )
                              }
                              className="min-h-[36px] sm:min-h-[28px] px-2.5 py-0.5 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 hover:border-accent text-primary dark:text-white font-medium cursor-pointer transition-colors"
                            >
                              Heute
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void updateTicket(
                                  ticket.id,
                                  {
                                    scheduledDate: getTodayIsoDate(1),
                                    status:
                                      simpleStatus === "new"
                                        ? "in_progress"
                                        : ticket.status,
                                  },
                                  "Termin auf Morgen gesetzt"
                                )
                              }
                              className="min-h-[36px] sm:min-h-[28px] px-2.5 py-0.5 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 hover:border-accent text-primary dark:text-white font-medium cursor-pointer transition-colors"
                            >
                              Morgen
                            </button>
                          </div>
                        </div>
                        <input
                          id={`date-${ticket.id}`}
                          type="date"
                          value={ticket.scheduledDate || ""}
                          onChange={(e) =>
                            void updateTicket(
                              ticket.id,
                              {
                                scheduledDate: e.target.value,
                                status:
                                  e.target.value && simpleStatus === "new"
                                    ? "in_progress"
                                    : ticket.status,
                              },
                              "Termin-Datum gespeichert"
                            )
                          }
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-primary/[0.12] dark:border-white/12 text-base sm:text-sm font-mono text-ink tabular-nums focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-colors"
                        />
                      </div>

                      {/* Time Slot Picker */}
                      <div className="lg:col-span-3">
                        <label
                          htmlFor={`slot-${ticket.id}`}
                          className="block text-xs font-medium text-ink-muted mb-1.5 flex items-center gap-1.5"
                        >
                          <Clock className="w-3.5 h-3.5 text-accent dark:text-accent-light" />
                          Uhrzeit
                        </label>
                        <select
                          id={`slot-${ticket.id}`}
                          value={ticket.scheduledSlot || "Nach Vereinbarung"}
                          onChange={(e) =>
                            void updateTicket(
                              ticket.id,
                              { scheduledSlot: e.target.value as AdminTimeSlot },
                              "Uhrzeit gespeichert"
                            )
                          }
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-primary/[0.12] dark:border-white/12 text-base sm:text-sm text-ink focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-colors"
                        >
                          {ADMIN_TIME_SLOTS.map((slot) => (
                            <option key={slot} value={slot}>
                              {slot}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Simple Total Price (€ inkl. MwSt.) */}
                      <div className="lg:col-span-2">
                        <label
                          htmlFor={`price-${ticket.id}`}
                          className="block text-xs font-medium text-ink-muted mb-1.5"
                        >
                          Preis (€)
                        </label>
                        <div className="relative">
                          <input
                            id={`price-${ticket.id}`}
                            type="text"
                            inputMode="decimal"
                            value={draft.grossPriceInput}
                            onChange={(e) =>
                              setDraftsById((prev) => ({
                                ...prev,
                                [ticket.id]: {
                                  ...draft,
                                  grossPriceInput: e.target.value,
                                },
                              }))
                            }
                            onBlur={() => handleSavePriceAndNote(ticket)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleSavePriceAndNote(ticket, true);
                              }
                            }}
                            placeholder="z. B. 89"
                            className="w-full min-h-[42px] pl-3 pr-7 py-2 rounded-xl bg-white dark:bg-slate-900 border border-primary/[0.12] dark:border-white/12 text-base sm:text-sm font-mono font-semibold text-ink tabular-nums focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-colors"
                          />
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-mono text-ink-muted pointer-events-none">
                            €
                          </span>
                        </div>
                      </div>

                      {/* Short Note / Performed Work + Explicit Save Button */}
                      <div className="lg:col-span-4">
                        <label
                          htmlFor={`note-${ticket.id}`}
                          className="block text-xs font-medium text-ink-muted mb-1.5"
                        >
                          Notiz
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            id={`note-${ticket.id}`}
                            type="text"
                            value={draft.noteInput}
                            onChange={(e) =>
                              setDraftsById((prev) => ({
                                ...prev,
                                [ticket.id]: {
                                  ...draft,
                                  noteInput: e.target.value,
                                },
                              }))
                            }
                            onBlur={() => handleSavePriceAndNote(ticket)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                handleSavePriceAndNote(ticket, true);
                              }
                            }}
                            placeholder="Kurze Notiz…"
                            className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-primary/[0.12] dark:border-white/12 text-base sm:text-sm text-ink focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 transition-colors"
                          />
                          <button
                            type="button"
                            onClick={() => handleSavePriceAndNote(ticket, true)}
                            className={`min-h-[42px] px-4 py-2 rounded-full text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                              isDirty
                                ? "bg-accent hover:bg-accent-hover text-white"
                                : "border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 text-ink-muted hover:text-primary dark:hover:text-white"
                            }`}
                            title="Preis und Notiz speichern"
                          >
                            <Save className="w-3.5 h-3.5" />
                            <span key={isDirty ? "dirty" : "clean"}>
                              {isDirty ? "Speichern" : "OK"}
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                    )}

                    {/* 4. Clean Everyday Actions */}
                    <div className="pt-4 flex flex-col gap-2.5">
                      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch gap-2">
                        {/* 1-Click Call (Primary CTA when phone exists) */}
                        {hasPhone && (
                          <a
                            href={`tel:${cleanTel}`}
                            className="min-h-[40px] px-4 py-2 rounded-full bg-accent hover:bg-accent-hover text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                          >
                            <Phone className="w-4 h-4 shrink-0" />
                            <span>Anrufen</span>
                          </a>
                        )}

                        {/* 1-Click WhatsApp + Clean Template Menu (only when valid phone exists) */}
                        {hasPhone && whatsappHref && (
                          <div className="relative inline-flex items-stretch">
                            <a
                              href={whatsappHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[40px] flex-1 px-4 py-2 rounded-l-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                            >
                              <MessageCircle className="w-4 h-4 shrink-0" />
                              <span translate="no" className="notranslate">WhatsApp</span>
                            </a>
                            <button
                              type="button"
                              onClick={() =>
                                setOpenWaMenuId((prev) =>
                                  prev === ticket.id ? null : ticket.id
                                )
                              }
                              aria-label="WhatsApp-Vorlage wählen"
                              aria-expanded={openWaMenuId === ticket.id}
                              data-testid={`whatsapp-template-toggle-${ticket.id}`}
                              className="min-h-[40px] min-w-[38px] px-2.5 rounded-r-full bg-emerald-700 hover:bg-emerald-800 border-l border-emerald-500/40 text-white inline-flex items-center justify-center cursor-pointer transition-colors"
                              title="Fertige WhatsApp-Vorlage wählen"
                            >
                              <ChevronDown className="w-4 h-4" />
                            </button>

                            {openWaMenuId === ticket.id && (
                              <>
                                <div
                                  className="sm:hidden fixed inset-0 z-40 bg-primary-dark/50"
                                  onClick={() => setOpenWaMenuId(null)}
                                  aria-hidden="true"
                                />
                                <div
                                  role="menu"
                                  className="fixed inset-x-3 bottom-[76px] z-50 sm:inset-x-auto sm:absolute sm:left-0 sm:bottom-full sm:mb-1.5 sm:z-30 sm:w-72 rounded-[22px] border border-primary/[0.1] dark:border-white/15 bg-white dark:bg-slate-900 shadow-xl p-2 space-y-1"
                                >
                                  <div className="px-2.5 py-1.5 flex items-center justify-between text-xs font-semibold text-ink-muted border-b border-primary/[0.06] dark:border-white/10">
                                    <span>
                                      <span translate="no" className="notranslate">WhatsApp</span>-Vorlage an{" "}
                                      <span dir="auto">{ticket.name}</span>
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => setOpenWaMenuId(null)}
                                      className="min-h-[34px] min-w-[34px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center hover:text-ink cursor-pointer"
                                      aria-label="Menü schließen"
                                    >
                                      <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                                    </button>
                                  </div>
                                  {WHATSAPP_TEMPLATE_OPTIONS.map((tpl) => (
                                    <a
                                      key={tpl.id}
                                      href={buildAdminWhatsAppReplyUrl(
                                        resolvedForTotals,
                                        tpl.id
                                      )}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      onClick={() => {
                                        setOpenWaMenuId(null);
                                        // Keep the order status in step with what the customer was told
                                        if (tpl.id === "part_ordered" && ticket.status !== "completed") {
                                          void updateTicket(ticket.id, { status: "parts_ordered" }, "Status: Ersatzteil bestellt");
                                        } else if (tpl.id === "part_arrived" && ticket.status === "parts_ordered") {
                                          void updateTicket(ticket.id, { status: "in_progress" }, "Status: Ersatzteil ist da");
                                        }
                                      }}
                                      className="min-h-[42px] sm:min-h-0 flex flex-col justify-center rounded-xl px-3 py-2 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition-colors"
                                    >
                                      <div className="text-sm sm:text-xs font-semibold text-primary dark:text-white">
                                        {tpl.label}
                                      </div>
                                      <div className="text-xs sm:text-[11px] text-ink-muted">
                                        {tpl.shortDesc}
                                      </div>
                                    </a>
                                  ))}
                                </div>
                              </>
                            )}
                          </div>
                        )}

                        {/* 1-Click E-Mail Reply (Primary CTA when email-only, calm secondary when phone also exists) */}
                        {emailHref && (
                          <a
                            href={emailHref}
                            className={`min-h-[40px] px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                              hasPhone
                                ? "border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 hover:border-accent/40 hover:bg-surface dark:hover:bg-slate-800 text-primary dark:text-white"
                                : "bg-accent hover:bg-accent-hover text-white"
                            }`}
                          >
                            <Mail className={`w-4 h-4 shrink-0 ${hasPhone ? "text-accent dark:text-accent-light" : ""}`} />
                            <span>E-Mail antworten</span>
                          </a>
                        )}

                        {/* 1-Tap Complete Button (Only when open) */}
                        {!isCompleted && (
                          <button
                            type="button"
                            onClick={() => openCompletionModal(ticket)}
                            data-testid={`confirm-repaired-btn-${ticket.id}`}
                            className="min-h-[40px] px-4 py-2 rounded-full bg-emerald-50/80 dark:bg-emerald-500/12 hover:bg-emerald-600 border border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-300 hover:text-white text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>Abschließen</span>
                          </button>
                        )}

                        {/* Termin & Preis Toggle */}
                        <button
                          type="button"
                          onClick={() => toggleScheduleForTicket(ticket.id)}
                          aria-expanded={isScheduleOpen}
                          className={`min-h-[40px] px-4 py-2 rounded-full border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                            isScheduleOpen || isDirty
                              ? "border-accent/50 bg-accent/10 text-accent dark:text-accent-light"
                              : "border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 text-primary dark:text-white hover:border-accent/40 hover:bg-surface dark:hover:bg-slate-800"
                          }`}
                        >
                          <Calendar className="w-4 h-4 text-accent dark:text-accent-light shrink-0" />
                          <span>Termin / Preis</span>
                        </button>

                        {/* 1-Click Beleg / PDF */}
                        <button
                          type="button"
                          onClick={() => handleOpenPrintPreview(ticket)}
                          data-testid={`export-ticket-btn-${ticket.id}`}
                          className="min-h-[40px] px-4 py-2 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 hover:border-accent/40 hover:bg-surface dark:hover:bg-slate-800 text-xs sm:text-sm font-semibold text-primary dark:text-white transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <FileText className="w-4 h-4 text-accent dark:text-accent-light shrink-0" />
                          <span>Beleg</span>
                        </button>

                        {/* More Toggle */}
                        <button
                          type="button"
                          onClick={() => toggleDetailsForTicket(ticket.id)}
                          data-testid={`ticket-details-btn-${ticket.id}`}
                          aria-expanded={isDetailsOpen}
                          className={`col-span-2 sm:col-span-1 sm:ml-auto min-h-[40px] px-4 py-2 rounded-full border text-xs sm:text-sm font-semibold transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                            isDetailsOpen
                              ? "border-accent bg-accent text-white"
                              : "border-primary/[0.12] dark:border-white/12 bg-surface dark:bg-slate-950 text-ink-muted hover:text-primary dark:hover:text-white hover:border-accent/40"
                          }`}
                        >
                          <span>{isDetailsOpen ? "Weniger" : "Mehr"}</span>
                          {isDetailsOpen ? (
                            <ChevronUp className="w-4 h-4 shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 shrink-0" />
                          )}
                        </button>
                      </div>

                      {/* Compact Secondary Actions & Extra Data Only */}
                      {isDetailsOpen && (
                        <div
                          data-testid={`ticket-details-panel-${ticket.id}`}
                          className="mt-1 rounded-2xl border border-primary/[0.08] dark:border-white/10 bg-surface/80 dark:bg-slate-950/70 p-4 space-y-3"
                        >
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-muted">
                            <span className="font-mono">
                              Beleg:{" "}
                              <strong dir="ltr" translate="no" className="notranslate font-semibold text-primary dark:text-white">
                                {ticket.invoiceNumber}
                              </strong>
                            </span>
                            {(comp?.partsOrSerial || ticket.model) && (
                              <span className="font-mono">
                                E-Nr.:{" "}
                                <strong dir="ltr" translate="no" className="notranslate font-semibold text-primary dark:text-white">
                                  {comp?.partsOrSerial || ticket.model}
                                </strong>
                              </span>
                            )}
                            {totals.grossTotal > 0 && (
                              <span className="font-mono tabular-nums">
                                Betrag:{" "}
                                <strong dir="ltr" translate="no" className="notranslate font-semibold text-primary dark:text-white">
                                  {formatEuro(totals.grossTotal)}
                                </strong>
                              </span>
                            )}
                            {comp?.warrantyMonths ? (
                              <span>
                                Garantie: <strong className="font-semibold text-primary dark:text-white">{comp.warrantyMonths} Mon.</strong>
                              </span>
                            ) : null}
                          </div>

                          {(comp?.workOrSaleSummary || ticket.technicianNotes) && (
                            <p dir="auto" className="text-xs text-ink bg-white dark:bg-slate-900 border border-primary/[0.08] dark:border-white/10 rounded-xl px-3.5 py-2.5 leading-relaxed">
                              {comp?.workOrSaleSummary || ticket.technicianNotes}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-primary/[0.08] dark:border-white/10">
                            {ticket.visitType === "home_visit" && (
                              <a
                                href={
                                  isSafeGoogleMapsUrl(ticket.mapsLocationUrl)
                                    ? ticket.mapsLocationUrl
                                    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                                        [ticket.streetAddress, safeCleanZip(ticket.zip)]
                                          .filter(Boolean)
                                          .join(", ")
                                      )}`
                                }
                                target="_blank"
                                rel="noopener noreferrer"
                                className="min-h-[38px] px-3.5 py-1.5 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 hover:border-accent/40 text-xs font-semibold text-primary dark:text-white inline-flex items-center gap-1.5 transition-colors"
                              >
                                <MapPin className="w-3.5 h-3.5 text-accent dark:text-accent-light" />
                                <span>Route starten</span>
                              </a>
                            )}

                            {customerKey && (
                              <button
                                type="button"
                                onClick={() => setCustomerHistoryKey(customerKey)}
                                data-testid={`customer-history-btn-${ticket.id}`}
                                className="min-h-[38px] px-3.5 py-1.5 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 hover:border-accent/40 text-xs font-semibold text-primary dark:text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                              >
                                <History className="w-3.5 h-3.5 text-accent dark:text-accent-light" />
                                <span>
                                  {customerOrderCount > 1
                                    ? `Kundenakte (${customerOrderCount})`
                                    : "Kundenakte"}
                                </span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => openEditOrderModal(ticket)}
                              className="min-h-[38px] px-3.5 py-1.5 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 hover:border-accent/40 text-xs font-semibold text-primary dark:text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5 text-accent dark:text-accent-light" />
                              <span>Daten bearbeiten</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => openCompletionModal(ticket, "sold")}
                              data-testid={`confirm-sold-btn-${ticket.id}`}
                              className="min-h-[38px] px-3.5 py-1.5 rounded-full border border-primary/[0.12] dark:border-white/12 bg-white dark:bg-slate-900 hover:border-accent/40 text-xs font-semibold text-primary dark:text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                            >
                              <ShoppingBag className="w-3.5 h-3.5 text-accent dark:text-accent-light" />
                              <span>
                                {isCompleted ? "Abschluss bearbeiten" : "Als verkauft bestätigen"}
                              </span>
                            </button>

                            <div className="sm:ml-auto">
                              {confirmDeleteId === ticket.id ? (
                                <div className="min-h-[38px] inline-flex items-center gap-1.5 bg-red-50 dark:bg-red-500/15 border border-red-200 dark:border-red-500/30 rounded-full px-3 py-1">
                                  <span className="text-xs font-semibold text-red-700 dark:text-red-300">
                                    Wirklich löschen?
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteTicket(ticket.id)}
                                    className="min-h-[28px] px-2.5 py-0.5 rounded-full bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
                                  >
                                    Ja
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="min-h-[28px] px-2 py-0.5 rounded-full text-xs font-medium text-ink-muted hover:text-ink cursor-pointer"
                                  >
                                    Nein
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(ticket.id)}
                                  className="min-h-[38px] px-3.5 py-1.5 rounded-full text-ink-muted hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Auftrag löschen</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </section>
          )}
            </>
          )}
        </main>

        {/* ── FLOATING BULK ACTION BAR (Hovers cleanly above mobile bottom tab bar) ── */}
        {selectedTicketIds.length > 0 && (
          <div
            role="region"
            aria-label="Sammelaktionen für ausgewählte Aufträge"
            className="fixed bottom-[76px] md:bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1rem)] sm:w-[calc(100%-1.5rem)] max-w-4xl bg-hero-gradient text-white rounded-[22px] px-4 py-3 shadow-2xl border border-white/15 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 sm:gap-3"
          >
            {/* Left: Selected Count & Clear Selection */}
            <div className="flex items-center justify-between sm:justify-start gap-2.5">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center justify-center min-w-[26px] h-6 sm:min-w-[28px] sm:h-7 px-2 rounded-full bg-accent text-white font-mono font-bold text-xs tabular-nums">
                  {selectedTicketIds.length}
                </span>
                <span
                  key={selectedTicketIds.length === 1 ? "sel-1" : "sel-n"}
                  className="text-xs sm:text-sm font-semibold whitespace-nowrap"
                >
                  {selectedTicketIds.length === 1
                    ? "Auftrag ausgewählt"
                    : "Aufträge ausgewählt"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedTicketIds([]);
                  setConfirmBulkDelete(false);
                }}
                className="min-h-[32px] px-2 text-xs text-white/80 hover:text-white underline whitespace-nowrap cursor-pointer"
              >
                Aufheben
              </button>
            </div>

            {/* Right: Mass Status Update + Bulk PDF Export + Bulk CSV + Bulk Delete */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <div className="flex items-center gap-1 bg-white/10 p-1 rounded-full">
                <span className="text-[11px] font-medium text-white/80 px-2.5 hidden sm:inline whitespace-nowrap">
                  Status:
                </span>
                <button
                  type="button"
                  onClick={() => void handleBulkStatusUpdate("new")}
                  className="min-h-[32px] px-3 py-1 rounded-full bg-accent hover:bg-accent-hover text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Neu
                </button>
                <button
                  type="button"
                  onClick={() => void handleBulkStatusUpdate("in_progress")}
                  className="min-h-[32px] px-3 py-1 rounded-full bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Arbeit
                </button>
                <button
                  type="button"
                  onClick={() => void handleBulkStatusUpdate("completed")}
                  className="min-h-[32px] px-3 py-1 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Erledigt
                </button>
              </div>

              <button
                type="button"
                onClick={handleBulkPdfExport}
                className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-accent hover:bg-accent-hover text-white text-xs font-bold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span className="sm:hidden">
                  <span translate="no" className="notranslate">PDF</span> ({selectedTicketIds.length})
                </span>
                <span className="hidden sm:inline">
                  Sammel-<span translate="no" className="notranslate">PDF</span> / Drucken ({selectedTicketIds.length})
                </span>
              </button>

              <button
                type="button"
                onClick={handleBulkCsvExport}
                className="min-h-[38px] px-3 py-1.5 rounded-full border border-white/20 hover:bg-white/10 text-white text-xs font-semibold transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span translate="no" className="notranslate">CSV</span>
              </button>

              {confirmBulkDelete ? (
                <div className="inline-flex items-center gap-1.5 bg-red-500/20 border border-red-400/40 rounded-full px-3 py-1">
                  <span className="text-xs font-bold text-red-200">
                    {selectedTicketIds.length} löschen?
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleBulkDelete()}
                    className="min-h-[28px] px-2.5 py-0.5 rounded-full bg-red-600 text-white text-xs font-bold hover:bg-red-500 cursor-pointer"
                  >
                    Ja
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmBulkDelete(false)}
                    className="min-h-[28px] px-1.5 py-0.5 text-xs text-white/80 hover:text-white cursor-pointer"
                  >
                    Nein
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmBulkDelete(true)}
                  title="Ausgewählte Aufträge löschen"
                  aria-label="Ausgewählte Aufträge löschen"
                  className="min-h-[38px] min-w-[38px] px-2.5 py-1.5 rounded-full border border-white/20 hover:bg-red-600/80 text-white/80 hover:text-white text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Modal: "+ Neuer Auftrag" / "Auftrag bearbeiten" (Mobile-Safe Sticky Footer Sheet) */}
        {isOrderModalOpen && (
          <div className="fixed inset-0 z-50 bg-primary-dark/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
            <div className="bg-white dark:bg-slate-900 border border-primary/[0.08] dark:border-white/12 rounded-t-[28px] sm:rounded-[28px] max-w-lg w-full max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-primary/[0.08] dark:border-white/10 shrink-0 bg-white dark:bg-slate-900">
                <div className="min-w-0">
                  <h2
                    key={orderForm.editingTicketId ? "edit" : "new"}
                    className="text-lg font-bold text-primary dark:text-white tracking-tight truncate"
                  >
                    {orderForm.editingTicketId ? (
                      <>
                        Auftrag{" "}
                        <span dir="ltr" translate="no" className="notranslate">
                          {orderForm.editingTicketId}
                        </span>{" "}
                        bearbeiten
                      </>
                    ) : (
                      "Neuer Auftrag"
                    )}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOrderModalOpen(false)}
                  className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-full text-ink-muted hover:text-primary dark:hover:text-white hover:bg-surface dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                  aria-label="Schließen"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={(e) => void handleSaveOrderModal(e)} className="flex flex-col flex-1 min-h-0">
                <div className="overflow-y-auto p-4 sm:p-5 space-y-4 flex-1">
                  {orderFormError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:text-red-300"
                    >
                      {orderFormError}
                    </div>
                  )}

                  {/* Core Fields Matching RepairForm.tsx 1-to-1 */}
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                      Vor- &amp; Nachname *
                    </label>
                    <input
                      type="text"
                      required
                      value={orderForm.name}
                      onChange={(e) =>
                        setOrderForm({ ...orderForm, name: e.target.value })
                      }
                      placeholder="z. B. Maria Meyer"
                      className="w-full min-h-[44px] px-3 py-2.5 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-base sm:text-sm text-ink focus:outline-none focus:border-accent"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-ink mb-1">
                        E-Mail
                      </label>
                      <input
                        type="email"
                        value={orderForm.email}
                        onChange={(e) =>
                          setOrderForm({ ...orderForm, email: e.target.value })
                        }
                        placeholder="z. B. kunde@beispiel.de"
                        className="w-full min-h-[44px] px-3 py-2.5 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-base sm:text-sm text-ink focus:outline-none focus:border-accent"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-ink mb-1">
                        Telefon (optional)
                      </label>
                      <input
                        type="tel"
                        value={orderForm.phone}
                        onChange={(e) =>
                          setOrderForm({ ...orderForm, phone: e.target.value })
                        }
                        placeholder="z. B. 0541 123456"
                        className="w-full min-h-[44px] px-3 py-2.5 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-base sm:text-sm font-mono text-ink focus:outline-none focus:border-accent"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1.5">
                      Gerät *
                    </label>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {ADMIN_QUICK_DEVICE_CHIPS.map((chip) => {
                        const selected =
                          orderForm.device.trim().toLowerCase() === chip.value.toLowerCase();
                        return (
                          <button
                            key={chip.value}
                            type="button"
                            onClick={() =>
                              setOrderForm({ ...orderForm, device: chip.value })
                            }
                            className={`min-h-[34px] px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                              selected
                                ? "border-accent bg-accent text-white"
                                : "border-primary/[0.12] dark:border-white/12 bg-surface dark:bg-slate-950 text-ink-muted hover:text-primary dark:hover:text-white hover:border-accent/50"
                            }`}
                          >
                            {chip.label}
                          </button>
                        );
                      })}
                    </div>
                    <input
                      type="text"
                      required
                      list="admin-device-suggestions"
                      value={orderForm.device}
                      onChange={(e) =>
                        setOrderForm({ ...orderForm, device: e.target.value })
                      }
                      placeholder="z. B. Bosch Waschmaschine oder Ersatzteil"
                      className="w-full min-h-[44px] px-3 py-2.5 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-base sm:text-sm text-ink focus:outline-none focus:border-accent"
                    />
                    <datalist id="admin-device-suggestions">
                      {deviceTypes.map((d) => (
                        <option key={d} value={d} />
                      ))}
                    </datalist>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                      Problem / Anliegen
                    </label>
                    <textarea
                      rows={3}
                      value={orderForm.problem}
                      onChange={(e) =>
                        setOrderForm({ ...orderForm, problem: e.target.value })
                      }
                      placeholder="z. B. Laugenpumpe, Türdichtung, E-Nr. oder gesuchtes Gerät"
                      className="w-full px-3 py-2.5 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-base sm:text-sm text-ink focus:outline-none focus:border-accent"
                    />
                  </div>

                  {/* Clean Toggle for Optional Details (Marke, Modell, Termin, Preis, Adresse) */}
                  <button
                    type="button"
                    onClick={() => setShowOrderExtraFields((prev) => !prev)}
                    aria-expanded={showOrderExtraFields}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-primary/15 dark:border-white/15 bg-background dark:bg-slate-950 hover:border-accent text-xs font-bold text-ink flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <span>Weitere Angaben (Marke, Modell, Termin, Preis, Adresse)</span>
                    {showOrderExtraFields ? (
                      <ChevronUp className="w-4 h-4 text-ink-muted" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-ink-muted" />
                    )}
                  </button>

                  {showOrderExtraFields && (
                    <div className="space-y-4 pt-2 border-t border-primary/10 dark:border-white/10">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-ink mb-1">
                            Marke (optional)
                          </label>
                          <input
                            type="text"
                            list="admin-brand-suggestions"
                            value={orderForm.brand}
                            onChange={(e) =>
                              setOrderForm({ ...orderForm, brand: e.target.value })
                            }
                            placeholder="z. B. Miele, Bosch, Siemens"
                            className="w-full min-h-[44px] px-3 py-2.5 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-base sm:text-sm text-ink"
                          />
                          <datalist id="admin-brand-suggestions">
                            {popularBrands.map((b) => (
                              <option key={b} value={b} />
                            ))}
                          </datalist>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-ink mb-1">
                            Modell / E-Nr. (optional)
                          </label>
                          <input
                            type="text"
                            value={orderForm.model}
                            onChange={(e) =>
                              setOrderForm({ ...orderForm, model: e.target.value })
                            }
                            placeholder="z. B. W1 / Serie 6"
                            className="w-full min-h-[44px] px-3 py-2.5 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-base sm:text-sm text-ink"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-ink mb-1">
                            Übergabe-Art
                          </label>
                          <div className="grid grid-cols-2 items-stretch gap-1 p-1 rounded-xl bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15">
                            <button
                              type="button"
                              data-compact-label="true"
                              onClick={() =>
                                setOrderForm({ ...orderForm, visitType: "workshop" })
                              }
                              className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-bold leading-tight text-center inline-flex items-center justify-center transition-colors cursor-pointer ${
                                orderForm.visitType === "workshop"
                                  ? "bg-primary text-white dark:bg-white dark:text-slate-900 shadow-xs"
                                  : "text-ink-muted hover:text-ink"
                              }`}
                            >
                              Übergabe
                            </button>
                            <button
                              type="button"
                              data-compact-label="true"
                              onClick={() =>
                                setOrderForm({ ...orderForm, visitType: "home_visit" })
                              }
                              className={`min-h-[40px] px-2.5 py-1.5 rounded-lg text-xs font-bold leading-tight text-center inline-flex items-center justify-center transition-colors cursor-pointer ${
                                orderForm.visitType === "home_visit"
                                  ? "bg-primary text-white dark:bg-white dark:text-slate-900 shadow-xs"
                                  : "text-ink-muted hover:text-ink"
                              }`}
                            >
                              Lieferung vor Ort
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-ink mb-1">
                            Dringlichkeit
                          </label>
                          <div className="grid grid-cols-3 items-stretch gap-1 p-1 rounded-xl bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15">
                            {(["normal", "express", "notfall"] as const).map((urg) => (
                              <button
                                key={urg}
                                type="button"
                                data-compact-label="true"
                                onClick={() => setOrderForm({ ...orderForm, urgency: urg })}
                                className={`min-h-[40px] px-2 py-1.5 rounded-lg text-xs font-bold leading-tight text-center inline-flex items-center justify-center transition-colors cursor-pointer ${
                                  orderForm.urgency === urg
                                    ? urg === "notfall"
                                      ? "bg-red-600 text-white shadow-xs"
                                      : urg === "express"
                                      ? "bg-amber-600 text-white shadow-xs"
                                      : "bg-primary text-white dark:bg-white dark:text-slate-900 shadow-xs"
                                    : "text-ink-muted hover:text-ink"
                                }`}
                              >
                                {ADMIN_URGENCY_META[urg].label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {orderForm.visitType === "home_visit" && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-ink mb-1">
                              PLZ / Ort
                            </label>
                            <select
                              value={orderForm.zip}
                              onChange={(e) =>
                                setOrderForm({ ...orderForm, zip: e.target.value })
                              }
                              className="w-full min-h-[44px] px-3 py-2.5 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-base sm:text-sm text-ink"
                            >
                              {osnabrueckServiceAreas.map((area) => (
                                <option key={area.value} value={area.value}>
                                  {area.label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-ink mb-1">
                              Straße &amp; Hausnummer
                            </label>
                            <input
                              type="text"
                              value={orderForm.streetAddress}
                              onChange={(e) =>
                                setOrderForm({
                                  ...orderForm,
                                  streetAddress: e.target.value,
                                })
                              }
                              placeholder="z. B. Iburger Straße 5"
                              className="w-full min-h-[44px] px-3 py-2.5 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-base sm:text-sm text-ink"
                            />
                          </div>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-ink mb-1">
                            Termin-Datum
                          </label>
                          <input
                            type="date"
                            value={orderForm.scheduledDate}
                            onChange={(e) =>
                              setOrderForm({
                                ...orderForm,
                                scheduledDate: e.target.value,
                              })
                            }
                            className="w-full min-h-[44px] px-3 py-2.5 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-base sm:text-sm font-mono text-ink"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-ink mb-1">
                            Uhrzeit
                          </label>
                          <select
                            value={orderForm.scheduledSlot}
                            onChange={(e) =>
                              setOrderForm({
                                ...orderForm,
                                scheduledSlot: e.target.value as AdminTimeSlot,
                              })
                            }
                            className="w-full min-h-[44px] px-3 py-2.5 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-base sm:text-sm text-ink"
                          >
                            {ADMIN_TIME_SLOTS.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-ink mb-1">
                            Preis (€ optional)
                          </label>
                          <input
                            type="text"
                            inputMode="decimal"
                            value={orderForm.totalGross}
                            onChange={(e) =>
                              setOrderForm({ ...orderForm, totalGross: e.target.value })
                            }
                            placeholder="z. B. 89"
                            className="w-full min-h-[44px] px-3 py-2.5 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-base sm:text-sm font-mono text-ink"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-ink mb-1">
                          Notiz (optional)
                        </label>
                        <input
                          type="text"
                          value={orderForm.technicianNotes}
                          onChange={(e) =>
                            setOrderForm({
                              ...orderForm,
                              technicianNotes: e.target.value,
                            })
                          }
                          placeholder="z. B. E-Nr. abgeglichen, Übergabetermin vereinbart…"
                          className="w-full min-h-[44px] px-3 py-2.5 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-base sm:text-sm text-ink"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="shrink-0 px-6 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-primary/[0.08] dark:border-white/10 bg-white dark:bg-slate-900 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsOrderModalOpen(false)}
                    className="min-h-[42px] px-5 py-2 rounded-full border border-primary/[0.12] dark:border-white/12 text-xs font-semibold text-ink-muted hover:text-primary dark:hover:text-white hover:bg-surface dark:hover:bg-slate-800 cursor-pointer transition-colors"
                  >
                    Abbrechen
                  </button>
                  <button
                    type="submit"
                    className="min-h-[42px] flex-1 sm:flex-none px-6 py-2 rounded-full bg-accent hover:bg-accent-hover text-white font-semibold text-sm cursor-pointer transition-colors"
                  >
                    <span key={orderForm.editingTicketId ? "save-edit" : "save-new"}>
                      {orderForm.editingTicketId
                        ? "Änderungen speichern"
                        : "Auftrag speichern"}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Confirm Sold ("Verkauft") or Service ("Service / Garantie") & Save on Website */}
        {completionModal && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Auftrag als verkauft oder Service bestätigen"
            className="fixed inset-0 z-50 bg-primary-dark/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div className="bg-white dark:bg-slate-900 border border-primary/[0.08] dark:border-white/12 rounded-t-[28px] sm:rounded-[28px] max-w-lg w-full max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-primary/[0.08] dark:border-white/10 shrink-0 bg-white dark:bg-slate-900">
                <div className="min-w-0">
                  <h2 className="text-lg font-bold text-primary dark:text-white tracking-tight truncate">
                    Abschluss ({completionModal.ticket.id})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setCompletionModal(null)}
                  className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-full text-ink-muted hover:text-primary dark:hover:text-white hover:bg-surface dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                  aria-label="Schließen"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form
                onSubmit={(e) => void handleConfirmCompletion(e)}
                className="flex flex-col flex-1 min-h-0"
              >
                <div className="overflow-y-auto p-4 sm:p-5 space-y-4 flex-1">
                {/* Outcome Picker: Sold vs Repaired */}
                <div>
                  <label className="block text-xs font-bold text-ink mb-2">
                    Was möchten Sie bestätigen?
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 items-stretch gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        setCompletionModal((prev) => {
                          if (!prev) return null;
                          const nextWarranty =
                            prev.warrantyMonths === 6 ? 12 : prev.warrantyMonths;
                          return {
                            ...prev,
                            outcome: "sold",
                            warrantyMonths: nextWarranty,
                            workOrSaleSummary: prev.hasCustomSummary
                              ? prev.workOrSaleSummary
                              : buildCompletionSummaryTemplate(
                                  prev.ticket,
                                  "sold",
                                  nextWarranty
                                ),
                          };
                        })
                      }
                      className={`min-h-[54px] flex items-center px-4 py-3 rounded-2xl border text-left transition-all cursor-pointer ${
                        completionModal.outcome === "sold"
                          ? "border-accent bg-accent text-white shadow-sm"
                          : "border-primary/[0.12] dark:border-white/15 bg-surface dark:bg-slate-950 text-ink hover:border-accent"
                      }`}
                    >
                      <div className="flex items-center gap-2 font-bold text-sm">
                        <ShoppingBag
                          className={`w-4 h-4 shrink-0 ${
                            completionModal.outcome === "sold"
                              ? "text-white"
                              : "text-accent dark:text-accent-light"
                          }`}
                        />
                        <span>Verkauft</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setCompletionModal((prev) => {
                          if (!prev) return null;
                          const nextWarranty =
                            prev.warrantyMonths === 12 ? 6 : prev.warrantyMonths;
                          return {
                            ...prev,
                            outcome: "repaired",
                            warrantyMonths: nextWarranty,
                            workOrSaleSummary: prev.hasCustomSummary
                              ? prev.workOrSaleSummary
                              : buildCompletionSummaryTemplate(
                                  prev.ticket,
                                  "repaired",
                                  nextWarranty
                                ),
                          };
                        })
                      }
                      className={`min-h-[54px] flex items-center px-4 py-3 rounded-2xl border text-left transition-all cursor-pointer ${
                        completionModal.outcome === "repaired"
                          ? "border-emerald-600 bg-emerald-700 text-white shadow-sm"
                          : "border-primary/[0.12] dark:border-white/15 bg-surface dark:bg-slate-950 text-ink hover:border-emerald-500"
                      }`}
                    >
                      <div className="flex items-center gap-2 font-bold text-sm">
                        <ClipboardList className="w-4 h-4 shrink-0" />
                        <span>Übergabe / Garantie</span>
                      </div>
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label
                      key={completionModal.outcome}
                      className="block text-xs font-semibold text-ink"
                    >
                      {completionModal.outcome === "sold"
                        ? "Verkaufter Artikel & Übergabe-Details *"
                        : "Teileübergabe / Hannachi-Garantie-Details *"}
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setCompletionModal((prev) =>
                          prev
                            ? {
                                ...prev,
                                hasCustomSummary: false,
                                workOrSaleSummary: buildCompletionSummaryTemplate(
                                  prev.ticket,
                                  prev.outcome,
                                  prev.warrantyMonths
                                ),
                              }
                            : null
                        )
                      }
                      className="text-xs font-bold text-accent-hover dark:text-accent hover:underline cursor-pointer"
                    >
                      Vorlage neu einfügen
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    required
                    value={completionModal.workOrSaleSummary}
                    onChange={(e) =>
                      setCompletionModal({
                        ...completionModal,
                        hasCustomSummary: true,
                        workOrSaleSummary: e.target.value,
                      })
                    }
                    placeholder={
                      completionModal.outcome === "sold"
                        ? "z. B. Miele W1 übergeben, Lieferung nach Termin, inkl. 12 Monate Verkäufergarantie"
                        : "z. B. Original-Ersatzteil nach E-Nr. übergeben oder Garantiefall für bei Hannachi gekauftes Gerät erledigt"
                    }
                    className="w-full px-3 py-2.5 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-base sm:text-sm text-ink focus:outline-none focus:border-accent"
                  />
                  {/* 1-Tap Quick Append Phrases to minimize typing */}
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {(completionModal.outcome === "sold"
                      ? [
                          "Inkl. schriftl. Garantiebeleg",
                          "Zustand wie besichtigt",
                          "Persönliche Übergabe",
                          "Lieferung nach Termin",
                        ]
                      : [
                          "Original-Ersatzteil übergeben",
                          "Typenschild (E-Nr.) abgeglichen",
                          "Garantiefall (Hannachi-Kauf)",
                          "Austauschgerät übergeben",
                        ]
                    ).map((phrase) => (
                      <button
                        key={phrase}
                        type="button"
                        onClick={() =>
                          setCompletionModal((prev) => {
                            if (!prev) return null;
                            if (prev.workOrSaleSummary.includes(phrase)) return prev;
                            const sep = prev.workOrSaleSummary.trim().endsWith(".")
                              ? " "
                              : " · ";
                            return {
                              ...prev,
                              hasCustomSummary: true,
                              workOrSaleSummary: prev.workOrSaleSummary.trim()
                                ? `${prev.workOrSaleSummary.trim()}${sep}${phrase}.`
                                : `${phrase}.`,
                            };
                          })
                        }
                        className="min-h-[34px] px-2.5 py-1 rounded-md border border-primary/15 dark:border-white/15 bg-background dark:bg-slate-950 hover:border-accent text-xs font-semibold text-ink-muted hover:text-ink transition-colors cursor-pointer"
                      >
                        + {phrase}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                      E-Nr. / Serien-Nr. / Ersatzteil
                    </label>
                    <input
                      type="text"
                      value={completionModal.partsOrSerial}
                      onChange={(e) =>
                        setCompletionModal({
                          ...completionModal,
                          partsOrSerial: e.target.value,
                        })
                      }
                      placeholder="z. B. E-Nr. WDB030WCS / Pumpe 00651956"
                      className="w-full min-h-[44px] px-3 py-2.5 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-base sm:text-sm font-mono text-ink"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                      Endbetrag inkl. MwSt. (€)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={completionModal.finalGrossInput}
                      onChange={(e) =>
                        setCompletionModal({
                          ...completionModal,
                          finalGrossInput: e.target.value,
                        })
                      }
                      placeholder="z. B. 149"
                      className="w-full min-h-[44px] px-3 py-2.5 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-base sm:text-sm font-mono font-bold text-ink"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                      Garantie / Gewährleistung
                    </label>
                    <select
                      value={completionModal.warrantyMonths}
                      onChange={(e) => {
                        const nextWarranty = Number(e.target.value) || 0;
                        setCompletionModal((prev) =>
                          prev
                            ? {
                                ...prev,
                                warrantyMonths: nextWarranty,
                                workOrSaleSummary: prev.hasCustomSummary
                                  ? prev.workOrSaleSummary
                                  : buildCompletionSummaryTemplate(
                                      prev.ticket,
                                      prev.outcome,
                                      nextWarranty
                                    ),
                              }
                            : null
                        );
                      }}
                      className="w-full min-h-[44px] px-3 py-2.5 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-base sm:text-sm text-ink"
                    >
                      <option value={12}>12 Monate schriftliche Garantie</option>
                      <option value={24}>24 Monate Garantie / Gewährleistung</option>
                      <option value={6}>6 Monate Funktionsgarantie</option>
                      <option value={0}>Ohne gesonderte Garantiezeit</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-ink mb-1">
                      Bestätigt durch
                    </label>
                    <input
                      type="text"
                      value={completionModal.confirmedBy}
                      onChange={(e) =>
                        setCompletionModal({
                          ...completionModal,
                          confirmedBy: e.target.value,
                        })
                      }
                      className="w-full min-h-[44px] px-3 py-2.5 rounded-lg bg-background dark:bg-slate-950 border border-primary/15 dark:border-white/15 text-base sm:text-sm text-ink"
                    />
                  </div>
                </div>
                </div>

                <div className="shrink-0 px-6 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-primary/[0.08] dark:border-white/10 bg-white dark:bg-slate-900 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setCompletionModal(null)}
                    className="min-h-[42px] px-5 py-2 rounded-full border border-primary/[0.12] dark:border-white/12 text-xs font-semibold text-ink-muted hover:text-primary dark:hover:text-white hover:bg-surface dark:hover:bg-slate-800 cursor-pointer transition-colors"
                  >
                    Abbrechen
                  </button>
                  <button
                    type="submit"
                    disabled={savingCompletion}
                    data-testid="confirm-completion-save-btn"
                    className="min-h-[42px] flex-1 sm:flex-none px-5 sm:px-6 py-2 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-colors"
                  >
                    <BadgeCheck className="w-4 h-4 shrink-0" />
                    <span key={savingCompletion ? "c-busy" : "c-idle"}>
                      {savingCompletion
                        ? "Wird gespeichert…"
                        : "Speichern & Abschließen"}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Customer History Drawer (All orders & total turnover for phone or email) */}
        {customerHistoryKey && (() => {
          const histTickets = ticketsByCustomer.get(customerHistoryKey) || [];
          const primaryTicket = histTickets[0];
          const primaryContactLabel = [
            hasCallablePhone(primaryTicket?.phone) ? primaryTicket?.phone : "",
            primaryTicket?.email?.trim() || "",
          ]
            .filter(Boolean)
            .join(" · ");
          const totalRevenue = histTickets.reduce((sum, item) => {
            const totals = calculateTicketTotals(
              resolveTicketWithDraft(item).invoiceItems || []
            );
            return sum + totals.grossTotal;
          }, 0);

          return (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Kundenhistorie und bisherige Aufträge"
              className="fixed inset-0 z-50 bg-primary-dark/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
            >
              <div className="bg-white dark:bg-slate-900 border border-primary/[0.08] dark:border-white/12 rounded-t-[28px] sm:rounded-[28px] max-w-2xl w-full max-h-[90dvh] flex flex-col shadow-2xl overflow-hidden">
                <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-primary/[0.08] dark:border-white/10 shrink-0">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-accent dark:text-accent-light">
                      Kundenakte
                    </div>
                    <h2 className="text-lg font-bold text-primary dark:text-white tracking-tight mt-0.5 truncate">
                      <span dir="auto">{primaryTicket?.name || "Kunde"}</span>
                      {primaryContactLabel && (
                        <>
                          {" "}·{" "}
                          <span
                            dir="ltr"
                            translate="no"
                            className="notranslate font-mono text-sm font-normal text-ink-muted"
                          >
                            {primaryContactLabel}
                          </span>
                        </>
                      )}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCustomerHistoryKey(null)}
                    className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-full text-ink-muted hover:text-primary dark:hover:text-white hover:bg-surface dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                    aria-label="Schließen"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="overflow-y-auto p-5 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4">
                  {/* Customer Summary Stats */}
                  <div className="grid grid-cols-3 gap-2.5 rounded-2xl border border-primary/[0.08] dark:border-white/10 bg-surface dark:bg-slate-950 p-4 text-center">
                    <div>
                      <div className="text-[11px] font-semibold text-ink-muted">
                        Aufträge gesamt
                      </div>
                      <div className="text-lg font-mono font-extrabold text-primary dark:text-white tabular-nums">
                        {histTickets.length}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold text-ink-muted">
                        Abgeschlossen
                      </div>
                      <div className="text-lg font-mono font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {
                          histTickets.filter(
                            (t) => normalizeSimpleStatus(t.status) === "completed"
                          ).length
                        }
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-semibold text-ink-muted">
                        Gesamtumsatz
                      </div>
                      <div
                        dir="ltr"
                        translate="no"
                        className="notranslate text-lg font-mono font-extrabold text-primary dark:text-white tabular-nums"
                      >
                        {totalRevenue > 0 ? formatEuro(totalRevenue) : "—"}
                      </div>
                    </div>
                  </div>

                  {/* Chronological List */}
                  <div className="space-y-2.5">
                    {histTickets.map((ht) => {
                      const st = normalizeSimpleStatus(ht.status);
                      const totals = calculateTicketTotals(
                        resolveTicketWithDraft(ht).invoiceItems || []
                      );
                      const devHeading = formatTicketDeviceLabel(ht);

                      return (
                        <div
                          key={ht.id}
                          className="rounded-2xl border border-primary/[0.08] dark:border-white/10 bg-surface dark:bg-slate-950 p-4 space-y-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="flex flex-wrap items-center gap-2 font-mono">
                              <span dir="ltr" translate="no" className="notranslate font-bold text-primary dark:text-white">
                                {ht.id}
                              </span>
                              <span dir="ltr" translate="no" className="notranslate text-ink-muted">
                                {new Date(ht.createdAt).toLocaleDateString("de-DE")}
                              </span>
                              <span
                                key={`${st}-${ht.completionDetails?.outcome}`}
                                className={`font-sans font-bold text-[11px] ${
                                  st === "completed"
                                    ? "text-emerald-700 dark:text-emerald-400"
                                    : st === "in_progress"
                                    ? "text-amber-700 dark:text-amber-300"
                                    : "text-accent dark:text-accent-light"
                                }`}
                              >
                                ·{" "}
                                {st === "completed"
                                  ? ht.completionDetails?.outcome === "sold"
                                    ? "Verkauft"
                                    : "Erledigt"
                                  : st === "in_progress"
                                  ? "In Arbeit"
                                  : "Neu"}
                              </span>
                            </div>
                            <span
                              key={totals.grossTotal > 0 ? "ht-g" : "ht-o"}
                              className="font-mono font-extrabold text-primary dark:text-white tabular-nums"
                            >
                              {totals.grossTotal > 0 ? (
                                <span dir="ltr" translate="no" className="notranslate">
                                  {formatEuro(totals.grossTotal)}
                                </span>
                              ) : (
                                "Ohne Betrag"
                              )}
                            </span>
                          </div>

                          <div className="text-xs sm:text-sm font-bold text-primary dark:text-white">
                            <span dir="auto">{devHeading}</span>
                            {ht.model ? (
                              <>
                                {" "}
                                (
                                <span dir="ltr" translate="no" className="notranslate">
                                  {ht.model}
                                </span>
                                )
                              </>
                            ) : (
                              ""
                            )}
                          </div>
                          <p dir="auto" className="text-xs text-ink-muted">
                            {ht.completionDetails?.workOrSaleSummary || ht.problem}
                          </p>

                          <div className="pt-1.5 flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setCustomerHistoryKey(null);
                                handleOpenPrintPreview(ht);
                              }}
                              className="min-h-[36px] px-4 py-1 rounded-full bg-accent hover:bg-accent-hover text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>Beleg exportieren</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCustomerHistoryKey(null);
                                setActiveTab("orders");
                                setStatusFilter("all");
                                setScopeFilter("all");
                                setSearchQuery(ht.id);
                                setExpandedDetailsIds((prev) => ({
                                  ...prev,
                                  [ht.id]: true,
                                }));
                              }}
                              className="min-h-[36px] px-4 py-1 rounded-full border border-primary/[0.12] dark:border-white/15 bg-white dark:bg-slate-900 text-xs font-semibold text-primary dark:text-white hover:border-accent inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5 text-accent dark:text-accent-light" />
                              <span>Auftrag öffnen</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* ── 3. INTERACTIVE TICKET EXPORT & PRINT STUDIO (PC + Smartphone) ── */}
      {printTickets.length > 0 && (
        <div
          className={
            isPrintPreviewOpen
              ? "fixed inset-0 z-50 bg-primary-dark/85 backdrop-blur-xs overflow-y-auto p-3 sm:p-8 print:static print:bg-white print:p-0 print:overflow-visible"
              : "hidden print:block bg-white text-slate-900"
          }
        >
          {/* Screen-Only Pro Export Toolbar (Hidden during actual print) */}
          {isPrintPreviewOpen && (
            <div className="print:hidden max-w-3xl mx-auto mb-4 bg-hero-gradient text-white rounded-[24px] p-4 sm:p-5 shadow-2xl border border-white/15 space-y-3.5 sticky top-2 z-10">
              <div className="flex items-start justify-between gap-3">
                <div className="text-sm sm:text-base font-bold tracking-tight">
                  Beleg (
                  <span key={printTickets.length === 1 ? "pt-1" : "pt-n"}>
                    {printTickets.length}
                  </span>
                  )
                </div>
                <button
                  type="button"
                  onClick={() => setIsPrintPreviewOpen(false)}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  <span className="hidden sm:inline">Schließen</span>
                </button>
              </div>

              {/* Document Type Selector (Auftragsbeleg vs Kauf- & Garantiebeleg) */}
              <div className="grid grid-cols-2 items-stretch gap-1 p-1 rounded-full bg-white/10">
                <button
                  type="button"
                  data-compact-label="true"
                  onClick={() => setTicketDocType("service")}
                  className={`min-h-[42px] px-3 py-2 rounded-full text-xs font-bold leading-tight text-center inline-flex items-center justify-center transition-colors cursor-pointer ${
                    ticketDocType === "service"
                      ? "bg-white text-primary shadow-xs"
                      : "text-white/80 hover:text-white"
                  }`}
                >
                  Auftrags- &amp; Servicebeleg
                </button>
                <button
                  type="button"
                  data-compact-label="true"
                  onClick={() => setTicketDocType("warranty_sale")}
                  className={`min-h-[42px] px-3 py-2 rounded-full text-xs font-bold leading-tight text-center inline-flex items-center justify-center transition-colors cursor-pointer ${
                    ticketDocType === "warranty_sale"
                      ? "bg-accent text-white shadow-xs"
                      : "text-white/80 hover:text-white"
                  }`}
                >
                  Kauf- &amp; Garantiebeleg
                </button>
              </div>

              {/* Multi-Format Export Action Buttons */}
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-stretch gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-[42px] px-4 py-2 rounded-full bg-accent hover:bg-accent-hover text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Printer className="w-4 h-4 shrink-0" />
                  <span>Drucken / PDF</span>
                </button>

                {printTickets.length === 1 && (
                  <>
                    <button
                      type="button"
                      disabled={exportBusy}
                      onClick={async () => {
                        setExportBusy(true);
                        const ok = await exportTicketAsPng(
                          printTickets[0],
                          ticketDocType
                        );
                        setExportBusy(false);
                        showToast(
                          ok
                            ? `Ticket ${printTickets[0].id} als Bild (PNG) gespeichert`
                            : "PNG-Export fehlgeschlagen"
                        );
                      }}
                      data-testid="export-ticket-png-btn"
                      className="min-h-[42px] px-4 py-2 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <ImageDown className="w-4 h-4 shrink-0" />
                      <span>Als Bild (PNG)</span>
                    </button>

                    <button
                      type="button"
                      disabled={exportBusy}
                      onClick={async () => {
                        setExportBusy(true);
                        const res = await shareTicketNative(
                          printTickets[0],
                          ticketDocType
                        );
                        setExportBusy(false);
                        showToast(
                          res === "shared"
                            ? "Ticket zum Teilen geöffnet"
                            : "Ticket-Bild gespeichert (bereit zum Versenden)"
                        );
                      }}
                      data-testid="share-ticket-mobile-btn"
                      className="min-h-[42px] px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <Share2 className="w-4 h-4 shrink-0" />
                      <span>Teilen (Handy)</span>
                    </button>

                    {hasCallablePhone(printTickets[0].phone) && (
                      <a
                        href={buildAdminWhatsAppReplyUrl(
                          printTickets[0],
                          ticketDocType === "warranty_sale" ? "sold_thanks" : "price_estimate"
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[42px] px-4 py-2 rounded-full bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <MessageCircle className="w-4 h-4 shrink-0" />
                        <span>Per WhatsApp senden</span>
                      </a>
                    )}

                    {buildAdminEmailReplyUrl(printTickets[0]) && (
                      <a
                        href={buildAdminEmailReplyUrl(printTickets[0])}
                        className="min-h-[42px] px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Mail className="w-4 h-4 shrink-0" />
                        <span>Per E-Mail senden</span>
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        const txt = formatTicketTextSummary(
                          printTickets[0],
                          ticketDocType
                        );
                        void handleCopyText(txt, "Ticket-Text");
                      }}
                      className="min-h-[42px] px-4 py-2 rounded-full border border-white/25 hover:bg-white/10 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                      <span>Text kopieren</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    downloadPrintableReceiptsHtml(printTickets, ticketDocType);
                    showToast("HTML-Druckbeleg heruntergeladen");
                  }}
                  className="min-h-[42px] px-4 py-2 rounded-full border border-white/25 hover:bg-white/10 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  <span>HTML-Beleg</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    exportTicketsToCsv(printTickets);
                    showToast("Excel / CSV exportiert");
                  }}
                  className="min-h-[42px] px-4 py-2 rounded-full border border-white/25 hover:bg-white/10 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Excel / CSV</span>
                </button>
              </div>
            </div>
          )}

          {/* DIN A4 Receipt Sheets (Phone-Responsive Preview + Print-Accurate Sheet) */}
          {printTickets.map((printTicket, index) => {
            const totals = calculateTicketTotals(printTicket.invoiceItems || []);
            const isLast = index === printTickets.length - 1;
            const originUrl =
              typeof window !== "undefined" && window.location.origin
                ? window.location.origin
                : business.url;
            const ticketLookupUrl = `${originUrl}/admin?ticket=${encodeURIComponent(
              printTicket.id
            )}`;
            const isWarrantyDoc = ticketDocType === "warranty_sale";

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
                      Inhaber: {business.owner} · {business.street},{" "}
                      {business.zip} {business.city}
                    </p>
                    <p dir="ltr" translate="no" className="notranslate text-xs text-slate-600">
                      Tel.: {business.phoneDisplay} · {business.email}
                    </p>
                  </div>
                  <div className="flex items-start justify-between sm:justify-end w-full sm:w-auto gap-4 shrink-0">
                    <div className="text-left sm:text-right print:text-right font-mono text-xs tabular-nums">
                      <div key={isWarrantyDoc ? "w" : "s"} className="font-bold text-sm">
                        {isWarrantyDoc
                          ? "KAUF- & GARANTIEBELEG"
                          : "HANDELS- & ÜBERGABEBELEG"}
                      </div>
                      <div className="mt-1">
                        Auftrags-Nr.:{" "}
                        <span dir="ltr" translate="no" className="notranslate">
                          {printTicket.id}
                        </span>
                      </div>
                      <div>
                        Beleg-Nr.:{" "}
                        <span dir="ltr" translate="no" className="notranslate">
                          {printTicket.invoiceNumber}
                        </span>
                      </div>
                      <div>
                        Datum:{" "}
                        <span dir="ltr" translate="no" className="notranslate">
                          {new Date().toLocaleDateString("de-DE")}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col items-center border border-slate-300 rounded p-1.5 bg-white shrink-0">
                      <QRCodeSVG
                        value={ticketLookupUrl}
                        size={60}
                        level="M"
                        bgColor="#FFFFFF"
                        fgColor="#0F172A"
                      />
                      <span
                        dir="ltr"
                        translate="no"
                        className="notranslate mt-1 font-mono text-[9px] text-slate-600 tabular-nums leading-none"
                      >
                        {printTicket.id}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-5 sm:gap-6 py-5 sm:py-6 border-b border-slate-300">
                  <div>
                    <div className="text-xs font-bold text-slate-500">KUNDENDATEN</div>
                    <div dir="auto" className="mt-1 font-bold text-base">
                      {printTicket.name}
                    </div>
                    {printTicket.visitType === "home_visit" ? (
                      <>
                        {printTicket.streetAddress && (
                          <div dir="auto">{printTicket.streetAddress}</div>
                        )}
                        <div dir="auto">{safeCleanZip(printTicket.zip) || "Osnabrück"}</div>
                      </>
                    ) : (
                      <div>Übergabe nach Terminvereinbarung</div>
                    )}
                    {hasCallablePhone(printTicket.phone) && (
                      <div className="mt-1 font-mono">
                        Tel.:{" "}
                        <span dir="ltr" translate="no" className="notranslate">
                          {printTicket.phone}
                        </span>
                      </div>
                    )}
                    {printTicket.email?.trim() && (
                      <div className="mt-0.5 font-mono text-xs sm:text-sm break-all">
                        E-Mail:{" "}
                        <span dir="ltr" translate="no" className="notranslate">
                          {printTicket.email.trim()}
                        </span>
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
                        <span dir="ltr" translate="no" className="notranslate">
                          {printTicket.model}
                        </span>
                      </div>
                    )}
                    <div className="mt-0.5 text-slate-600">
                      Übergabe-Art:{" "}
                      <span key={printTicket.visitType}>
                        {printTicket.visitType === "home_visit"
                          ? "Lieferung / Übergabe vor Ort"
                          : "Übergabe nach Termin"}
                      </span>
                    </div>
                    <div className="mt-0.5">
                      Termin:{" "}
                      <span dir="ltr" translate="no" className="notranslate">
                        {printTicket.scheduledDate
                          ? new Date(
                              `${printTicket.scheduledDate}T12:00:00`
                            ).toLocaleDateString("de-DE")
                          : "Nach Vereinbarung"}{" "}
                        ({printTicket.scheduledSlot})
                      </span>
                    </div>
                  </div>
                </div>

                <div className="py-5 border-b border-slate-300">
                  <div
                    key={isWarrantyDoc ? "hdr-w" : "hdr-s"}
                    className="text-xs font-bold text-slate-500"
                  >
                    {isWarrantyDoc
                      ? "GERÄTEDATEN / ÜBERGABE & GARANTIEHINWEIS"
                      : "ANLIEGEN / ÜBERGABE & NOTIZEN"}
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed">
                    <strong>Kundenangabe:</strong>{" "}
                    <span dir="auto">{printTicket.problem}</span>
                  </p>
                  {printTicket.completionDetails && (
                    <p className="mt-2 text-sm leading-relaxed text-emerald-800">
                      <strong>
                        Bestätigter Abschluss (
                        <span key={printTicket.completionDetails.outcome}>
                          {printTicket.completionDetails.outcome === "sold"
                            ? "Verkauft"
                            : "Garantie- / Übergabevorgang"}
                        </span>
                        ):
                      </strong>{" "}
                      <span dir="auto">
                        {printTicket.completionDetails.workOrSaleSummary}
                      </span>
                      {printTicket.completionDetails.warrantyMonths > 0
                        ? ` · ${printTicket.completionDetails.warrantyMonths} Monate Garantie`
                        : ""}
                    </p>
                  )}
                  {printTicket.completionDetails?.partsOrSerial && (
                    <p className="mt-1 text-sm font-mono">
                      <strong>Teile / <span translate="no" className="notranslate">E-Nr.</span>:</strong>{" "}
                      <span dir="ltr" translate="no" className="notranslate">
                        {printTicket.completionDetails.partsOrSerial}
                      </span>
                    </p>
                  )}
                  {!printTicket.completionDetails && printTicket.technicianNotes && (
                    <p className="mt-2 text-sm leading-relaxed">
                      <strong>Übergabe- / Garantienotiz:</strong>{" "}
                      <span dir="auto">{printTicket.technicianNotes}</span>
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
                    <span>
                      zzgl. 19 % <span translate="no" className="notranslate">MwSt.</span>:
                    </span>
                    <span dir="ltr" translate="no" className="notranslate font-mono tabular-nums">
                      {totals.grossTotal > 0
                        ? formatEuro(totals.vatAmount)
                        : "__________ €"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center pt-2 mt-2 border-t border-slate-900 text-base font-bold">
                    <span>
                      Gesamtbetrag (inkl.{" "}
                      <span translate="no" className="notranslate">MwSt.</span>):
                    </span>
                    <span dir="ltr" translate="no" className="notranslate font-mono tabular-nums">
                      {totals.grossTotal > 0
                        ? formatEuro(totals.grossTotal)
                        : "__________ €"}
                    </span>
                  </div>
                </div>

                <div className="pt-6 sm:pt-8 text-xs text-slate-600 space-y-6">
                  <p key={isWarrantyDoc ? "f-w" : "f-s"}>
                    {isWarrantyDoc ? (
                      <>
                        Schriftliche Verkäufergarantie gemäß Kaufbeleg für direkt bei{" "}
                        <span translate="no" className="notranslate">
                          Hannachi Elektrohaushaltsgeräte &amp; Ersatzteile
                        </span>{" "}
                        erworbene Geräte. Handelsgewerbe nach{" "}
                        <span translate="no" className="notranslate">§ 14 GewO</span>{" "}
                        (kein Handwerks- oder Meisterbetrieb).
                      </>
                    ) : (
                      <>
                        Dokumentiert durch{" "}
                        <span translate="no" className="notranslate">
                          Hannachi Elektrohaushaltsgeräte &amp; Ersatzteile · Iburger Straße 5, 49082 Osnabrück
                        </span>{" "}
                        (Handelsgewerbe nach{" "}
                        <span translate="no" className="notranslate">§ 14 GewO</span>, kein Handwerksbetrieb). Vielen Dank für Ihr Vertrauen!
                      </>
                    )}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-8 sm:gap-12 pt-6 sm:pt-8">
                    <div
                      key={isWarrantyDoc ? "s1-w" : "s1-s"}
                      className="border-t border-slate-400 pt-1"
                    >
                      {isWarrantyDoc ? (
                        <>
                          Datum / Unterschrift Verkäufer (
                          <span translate="no" className="notranslate">Hannachi</span>)
                        </>
                      ) : (
                        <>
                          Datum / Unterschrift{" "}
                          <span translate="no" className="notranslate">
                            Hannachi Fachhandel
                          </span>
                        </>
                      )}
                    </div>
                    <div
                      key={isWarrantyDoc ? "s2-w" : "s2-s"}
                      className="border-t border-slate-400 pt-1"
                    >
                      {isWarrantyDoc
                        ? "Datum / Unterschrift Käufer"
                        : "Datum / Unterschrift Kunde"}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
