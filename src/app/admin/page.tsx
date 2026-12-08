"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Globe,
  LogOut,
  Moon,
  Package,
  Plus,
  RefreshCw,
  Sun,
} from "lucide-react";
import Link from "@/shims/next-link";
import {
  buildSingleGrossInvoiceItems,
  calculateTicketTotals,
  cleanTicketBrand,
  computePipelineStats,
  formatTicketDeviceLabel,
  getCustomerIdentityKey,
  hasCallablePhone,
  normalizeWorkflowStatus,
  sortPipelineTickets,
  type AdminRepairTicket,
  type PipelineSortMode,
  type TicketCompletionDetails,
  type TicketCompletionOutcome,
  type WorkflowAdminStatus,
} from "@/lib/adminTypes";
import {
  clearAdminToken,
  getSavedAdminToken,
  mergeServerAndLocalTickets,
  removePendingSyncId,
  resolveCoordinatesForZip,
  saveAdminToken,
  type TicketExportType,
} from "@/lib/adminClient";
import {
  publishAppliancesUpdated,
  publishSparePartsUpdated,
  usePartsShop,
  usePublicAppliances,
  usePublicSpareParts,
} from "@/lib/usePartners";
import { useTheme } from "@/components/ThemeProvider";
import AdminWebsiteControl from "@/components/AdminWebsiteControl";
import AdminLoginGate from "@/components/admin/AdminLoginGate";
import AdminInventoryWorkspace from "@/components/admin/AdminInventoryWorkspace";
import AdminOrdersWorkspace, { type TicketDraftFields } from "@/components/admin/AdminOrdersWorkspace";
import AdminScheduleView from "@/components/admin/AdminScheduleView";
import AdminReceiptModal from "@/components/admin/AdminReceiptModal";
import {
  CompletionModal,
  CustomerHistoryModal,
  EMPTY_ORDER_FORM,
  OrderFormModal,
  type CatalogQuickOption,
  type CompletionModalState,
  type OrderFormState,
} from "@/components/admin/AdminOrderModals";

const ADMIN_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TICKETS_POLL_MS = 30_000;

function safeDeviceLabel(device?: string | null, customDevice?: string | null): string {
  const raw = typeof device === "string" ? device : "";
  if (raw.includes("Anderes")) return (customDevice || "").trim() || "Hausgerät";
  return raw || "Hausgerät";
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
  const knownIdsRef = useRef<Set<string> | null>(null);
  const { isDark, toggleTheme } = useTheme();
  const partsShop = usePartsShop();
  const publicAppliances = usePublicAppliances();
  const publicParts = usePublicSpareParts();

  const [activeTab, setActiveTab] = useState<"orders" | "schedule" | "inventory" | "website">("orders");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<WorkflowAdminStatus | "all">("all");
  const [sortMode, setSortMode] = useState<PipelineSortMode>("priority");
  const [draftsById, setDraftsById] = useState<Record<string, TicketDraftFields>>({});
  const draftsRef = useRef(draftsById);
  draftsRef.current = draftsById;
  const ticketsRef = useRef(tickets);
  ticketsRef.current = tickets;
  const [saveToast, setSaveToast] = useState<string | null>(null);

  // Modals
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [orderForm, setOrderForm] = useState<OrderFormState>(EMPTY_ORDER_FORM);
  const [orderFormError, setOrderFormError] = useState<string | null>(null);
  const [completionModal, setCompletionModal] = useState<CompletionModalState | null>(null);
  const [savingCompletion, setSavingCompletion] = useState(false);
  const [customerHistoryKey, setCustomerHistoryKey] = useState<string | null>(null);
  const [printTickets, setPrintTickets] = useState<AdminRepairTicket[]>([]);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
  const [ticketDocType, setTicketDocType] = useState<TicketExportType>("service");

  const showToast = useCallback((msg: string) => {
    setSaveToast(msg);
    window.setTimeout(() => {
      setSaveToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${label}: ${text}`);
    } catch {
      showToast(`${label}: ${text}`);
    }
  };

  const isTicketDraftDirty = useCallback((ticket: AdminRepairTicket): boolean => {
    const draft = draftsRef.current[ticket.id];
    if (!draft) return false;
    const savedTotals = calculateTicketTotals(ticket.invoiceItems || []);
    const savedGrossStr = savedTotals.grossTotal > 0 ? String(savedTotals.grossTotal) : "";
    const parsedDraft = parseFloat(draft.grossPriceInput.replace(",", ".").trim());
    const normalizedDraftStr = Number.isFinite(parsedDraft) && parsedDraft > 0 ? String(parsedDraft) : "";
    return draft.noteInput.trim() !== (ticket.technicianNotes || "").trim() || normalizedDraftStr !== savedGrossStr;
  }, []);

  const syncDraftsPreservingDirty = useCallback(
    (incoming: AdminRepairTicket[]) => {
      const prevById = new Map(ticketsRef.current.map((t) => [t.id, t]));
      setDraftsById((prevDrafts) => {
        const next: Record<string, TicketDraftFields> = {};
        for (const t of incoming) {
          const prevTicket = prevById.get(t.id);
          const existingDraft = prevDrafts[t.id];
          if (prevTicket && existingDraft && isTicketDraftDirty(prevTicket)) {
            next[t.id] = existingDraft;
          } else {
            const totals = calculateTicketTotals(t.invoiceItems || []);
            next[t.id] = {
              grossPriceInput: totals.grossTotal > 0 ? String(totals.grossTotal) : "",
              noteInput: t.technicianNotes || "",
            };
          }
        }
        return next;
      });
    },
    [isTicketDraftDirty]
  );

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
    async (activeToken?: string | null, silent = false) => {
      if (!silent) setLoadingTickets(true);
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
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as { tickets?: AdminRepairTicket[] };
          if (Array.isArray(data.tickets)) {
            const authoritative = mergeServerAndLocalTickets(data.tickets, []);
            const nextIds = new Set(authoritative.map((t) => t.id));
            if (silent && knownIdsRef.current) {
              const newIncoming = authoritative.filter((t) => !knownIdsRef.current!.has(t.id));
              if (newIncoming.length > 0) {
                showToast(
                  newIncoming.length === 1
                    ? `Neue Anfrage: ${newIncoming[0].name}`
                    : `${newIncoming.length} neue Anfragen eingegangen`
                );
              }
            }
            knownIdsRef.current = nextIds;
            setTickets(authoritative);
            syncDraftsPreservingDirty(authoritative);
          }
        }
      } catch {
        // Keep current list on transient error
      } finally {
        if (!silent) setLoadingTickets(false);
      }
    },
    [buildAdminHeaders, showToast, syncDraftsPreservingDirty]
  );

  useEffect(() => {
    let active = true;
    if (typeof window !== "undefined") {
      const scanned = new URLSearchParams(window.location.search).get("ticket")?.trim();
      if (scanned) setSearchQuery(scanned);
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
        const res = await fetch("/api/admin/session", { cache: "no-store", credentials: "include" });
        if (res.ok) {
          const data = (await res.json()) as { authenticated?: boolean };
          if (active && data.authenticated) {
            setIsAuthenticated(true);
            void fetchTickets(null);
          }
        }
      } catch {
        // Login required
      } finally {
        if (active) setAuthReady(true);
      }
    };

    void restoreSession();
    return () => {
      active = false;
    };
  }, [fetchTickets]);

  // Live background polling so new website inquiries appear without refreshing
  useEffect(() => {
    if (!isAuthenticated) return undefined;
    const poll = () => {
      if (document.visibilityState === "visible") {
        void fetchTickets(token, true);
      }
    };
    const timer = window.setInterval(poll, TICKETS_POLL_MS);
    window.addEventListener("focus", poll);
    window.addEventListener("online", poll);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", poll);
      window.removeEventListener("online", poll);
    };
  }, [isAuthenticated, token, fetchTickets]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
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
        return;
      }
      const errData = (await res.json().catch(() => null)) as { error?: string } | null;
      setAuthError(errData?.error || "Ungültiges Passwort. Bitte erneut versuchen.");
    } catch {
      setAuthError("Verbindung zum Server fehlgeschlagen.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    const activeToken = token;
    clearAdminToken();
    setToken(null);
    setIsAuthenticated(false);
    knownIdsRef.current = null;
    void fetch("/api/admin/logout", {
      method: "POST",
      credentials: "include",
      headers: activeToken ? { Authorization: `Bearer ${activeToken}` } : undefined,
    }).catch(() => undefined);
  };

  const updateTicket = async (
    ticketId: string,
    patch: Partial<AdminRepairTicket>,
    toastMessage = "Gespeichert",
    upsertBaseTicket?: AdminRepairTicket
  ): Promise<AdminRepairTicket | null> => {
    const nowIso = new Date().toISOString();
    let optimistic: AdminRepairTicket | null = null;
    setTickets((prev) =>
      prev.map((t) => {
        if (t.id !== ticketId) return t;
        optimistic = { ...t, ...patch, updatedAt: nowIso };
        return optimistic;
      })
    );
    if (!isAuthenticated) {
      showToast(toastMessage);
      return optimistic;
    }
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
        return null;
      }
      if (res.ok) {
        const data = (await res.json()) as { ok?: boolean; ticket?: AdminRepairTicket };
        if (data.ok && data.ticket) {
          setTickets((prev) => prev.map((t) => (t.id === ticketId ? data.ticket! : t)));
          showToast(toastMessage);
          return data.ticket;
        }
        showToast(toastMessage);
        return optimistic;
      }
      showToast("Speichern auf dem Server fehlgeschlagen");
      void fetchTickets(token);
      return null;
    } catch {
      showToast("Verbindungsfehler beim Speichern");
      void fetchTickets(token);
      return null;
    }
  };

  const handleSavePriceAndNote = (ticket: AdminRepairTicket, forceToast = false) => {
    const draft = draftsById[ticket.id];
    if (!draft || (!forceToast && !isTicketDraftDirty(ticket))) return;
    const parsed = parseFloat(draft.grossPriceInput.replace(",", ".").trim());
    const grossVal = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    const description =
      draft.noteInput.trim() || `Elektrohaushaltsgerät / Original-Ersatzteil (${formatTicketDeviceLabel(ticket)})`;
    void updateTicket(
      ticket.id,
      {
        technicianNotes: draft.noteInput.trim(),
        invoiceItems: buildSingleGrossInvoiceItems(grossVal, description),
      },
      "Preis & Notiz gespeichert"
    );
  };

  const handleDeleteTicket = async (ticketId: string) => {
    removePendingSyncId(ticketId);
    if (isAuthenticated) {
      try {
        const res = await fetch(`/api/admin/tickets/${encodeURIComponent(ticketId)}`, {
          method: "DELETE",
          credentials: "include",
          headers: buildAdminHeaders(token, false),
        });
        if (!res.ok) {
          showToast("Vorgang konnte nicht gelöscht werden");
          return;
        }
      } catch {
        showToast("Serverfehler beim Löschen");
        return;
      }
    }
    knownIdsRef.current?.delete(ticketId);
    setTickets((prev) => prev.filter((t) => t.id !== ticketId));
    showToast("Vorgang gelöscht");
  };

  const catalogQuickOptions = useMemo<CatalogQuickOption[]>(() => {
    const appOpts = publicAppliances.map((a) => ({
      id: a.id,
      label: `Gerät: ${a.title}${a.priceCents !== null ? ` (${(a.priceCents / 100).toFixed(0)} €)` : ""}`,
      title: a.title,
      device: a.category || "Hausgerät",
      brand: a.brand || "",
      model: a.modelNumber || "",
      priceStr: a.priceCents !== null ? (a.priceCents / 100).toFixed(2).replace(".", ",") : "",
    }));
    const partOpts = publicParts.map((p) => ({
      id: p.id,
      label: `Teil: ${p.title}${p.priceCents !== null ? ` (${(p.priceCents / 100).toFixed(0)} €)` : ""}`,
      title: p.title,
      device: p.device || "Ersatzteil",
      brand: p.brand || "",
      model: p.partNumber || "",
      priceStr: p.priceCents !== null ? (p.priceCents / 100).toFixed(2).replace(".", ",") : "",
    }));
    return [...appOpts, ...partOpts];
  }, [publicAppliances, publicParts]);

  const openNewOrderModal = () => {
    setOrderForm(EMPTY_ORDER_FORM);
    setOrderFormError(null);
    setIsOrderModalOpen(true);
  };

  const openEditOrderModal = (ticket: AdminRepairTicket) => {
    const totals = calculateTicketTotals(ticket.invoiceItems || []);
    setOrderForm({
      editingTicketId: ticket.id,
      name: ticket.name || "",
      phone: hasCallablePhone(ticket.phone) ? ticket.phone : "",
      email: ticket.email || "",
      visitType: ticket.visitType || "workshop",
      urgency: ticket.urgency || "normal",
      device: safeDeviceLabel(ticket.device, ticket.customDevice),
      brand: cleanTicketBrand(ticket.brand),
      model: ticket.model || "",
      problem: ticket.problem || "",
      zip: ticket.zip || "49082 Osnabrück",
      streetAddress: ticket.visitType === "home_visit" ? ticket.streetAddress || "" : "",
      scheduledDate: ticket.scheduledDate || "",
      scheduledSlot: ticket.scheduledSlot || "Nach Vereinbarung",
      totalGross: totals.grossTotal > 0 ? String(totals.grossTotal) : "",
      technicianNotes: ticket.technicianNotes || "",
      marketplaceItemId: ticket.marketplaceItemId || "",
      marketplaceItemTitle: ticket.marketplaceItemTitle || "",
    });
    setOrderFormError(null);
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
      setOrderFormError("Bitte eine gültige E-Mail-Adresse eingeben.");
      return;
    }
    if (cleanPhone && !hasCallablePhone(cleanPhone)) {
      setOrderFormError("Bitte eine gültige Telefonnummer (mind. 6 Ziffern) eingeben.");
      return;
    }
    setOrderFormError(null);

    const parsedGross = parseFloat(orderForm.totalGross.replace(",", ".").trim());
    const grossVal = Number.isFinite(parsedGross) && parsedGross > 0 ? parsedGross : 0;
    const deviceSummary = formatTicketDeviceLabel({ brand: cleanBrand, device: cleanDevice, customDevice: "" });
    const description =
      orderForm.technicianNotes.trim() || `Elektrohaushaltsgerät / Original-Ersatzteil (${deviceSummary})`;
    const nextInvoiceItems = buildSingleGrossInvoiceItems(grossVal, description);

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
        zip: orderForm.visitType === "home_visit" ? orderForm.zip : "49082 Osnabrück",
        streetAddress: orderForm.visitType === "home_visit" ? orderForm.streetAddress.trim() : "",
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
      await updateTicket(targetId, patch, `Vorgang ${targetId} aktualisiert`);
      return;
    }

    const nowIso = new Date().toISOString();
    const randomId = `HN-${Math.floor(1000 + Math.random() * 9000)}`;
    const coords = resolveCoordinatesForZip(orderForm.zip, null);
    let createdTicket: AdminRepairTicket = {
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
      zip: orderForm.visitType === "home_visit" ? orderForm.zip : "49082 Osnabrück",
      streetAddress: orderForm.visitType === "home_visit" ? orderForm.streetAddress.trim() : "",
      mapsLocationUrl: `https://www.google.com/maps?q=${coords.lat},${coords.lng}`,
      locationVerified: true,
      coordinates: coords,
      name: cleanName,
      phone: cleanPhone,
      email: cleanEmail,
      photoName: null,
      ...(orderForm.marketplaceItemId ? { marketplaceItemId: orderForm.marketplaceItemId } : {}),
      ...(orderForm.marketplaceItemTitle ? { marketplaceItemTitle: orderForm.marketplaceItemTitle } : {}),
      status: orderForm.scheduledDate ? "in_progress" : "new",
      scheduledDate: orderForm.scheduledDate,
      scheduledSlot: orderForm.scheduledSlot,
      technicianNotes: orderForm.technicianNotes.trim(),
      invoiceNumber: `RE-${new Date().getFullYear()}-${randomId.replace("HN-", "")}`,
      invoiceItems: nextInvoiceItems,
    };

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
          if (data.ticket) createdTicket = data.ticket;
        } else {
          const errData = (await res.json().catch(() => null)) as { error?: string } | null;
          setOrderFormError(errData?.error || "Vorgang konnte nicht gespeichert werden.");
          return;
        }
      } catch {
        setOrderFormError("Server nicht erreichbar. Vorgang nicht gespeichert.");
        return;
      }
    }

    knownIdsRef.current?.add(createdTicket.id);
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
    showToast(`Vorgang ${createdTicket.id} angelegt`);
  };

  const resolveTicketWithDraft = useCallback(
    (ticket: AdminRepairTicket): AdminRepairTicket => {
      const draft = draftsById[ticket.id];
      if (!draft) return ticket;
      const parsed = parseFloat(draft.grossPriceInput.replace(",", ".").trim());
      const grossVal = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
      const description =
        draft.noteInput.trim() || `Elektrohaushaltsgerät / Original-Ersatzteil (${formatTicketDeviceLabel(ticket)})`;
      return {
        ...ticket,
        technicianNotes: draft.noteInput.trim(),
        invoiceItems: buildSingleGrossInvoiceItems(grossVal, description),
      };
    },
    [draftsById]
  );

  const handleOpenPrintPreview = (ticket: AdminRepairTicket) => {
    if (isTicketDraftDirty(ticket)) handleSavePriceAndNote(ticket);
    const resolved = resolveTicketWithDraft(ticket);
    setTicketDocType(resolved.completionDetails?.outcome === "sold" ? "warranty_sale" : "service");
    setPrintTickets([resolved]);
    setIsPrintPreviewOpen(true);
  };

  const buildCompletionTemplate = (
    ticket: AdminRepairTicket,
    outcome: TicketCompletionOutcome,
    warrantyMonths: number
  ): string => {
    const subject = formatTicketDeviceLabel(ticket);
    const modelStr = ticket.model?.trim() ? ` (${ticket.model.trim()})` : "";
    const warrantySuffix =
      warrantyMonths > 0
        ? ` Inklusive ${warrantyMonths} Monate schriftlicher Verkäufergarantie gemäß Beleg.`
        : "";
    const base =
      outcome === "sold"
        ? `${subject}${modelStr} verkauft und persönlich übergeben.${warrantySuffix}`
        : `Übergabe / Hannachi Verkäufergarantie für ${subject}${modelStr}: Original-Ersatzteil übergeben bzw. Garantiefall abgeschlossen.`;
    const note = ticket.technicianNotes?.trim();
    return note && !base.toLowerCase().includes(note.toLowerCase()) ? `${base} (${note})` : base;
  };

  const openCompletionModal = (ticket: AdminRepairTicket, preferredOutcome?: TicketCompletionOutcome) => {
    const resolved = resolveTicketWithDraft(ticket);
    const totals = calculateTicketTotals(resolved.invoiceItems || []);
    const outcome: TicketCompletionOutcome = preferredOutcome || resolved.completionDetails?.outcome || "sold";
    const warrantyMonths = resolved.completionDetails?.warrantyMonths ?? (outcome === "sold" ? 12 : 6);
    const savedSummary = resolved.completionDetails?.workOrSaleSummary?.trim();
    const hasLinkedStock = Boolean(
      resolved.marketplaceItemId?.startsWith("g-") || resolved.marketplaceItemId?.startsWith("p-")
    );
    setCompletionModal({
      ticket: resolved,
      outcome,
      workOrSaleSummary: savedSummary || buildCompletionTemplate(resolved, outcome, warrantyMonths),
      hasCustomSummary: Boolean(savedSummary),
      partsOrSerial: resolved.completionDetails?.partsOrSerial || resolved.model || "",
      finalGrossInput: totals.grossTotal > 0 ? String(totals.grossTotal) : "",
      warrantyMonths,
      confirmedBy: resolved.completionDetails?.confirmedBy || "Kamal Hannachi",
      updateWebsiteStock: hasLinkedStock,
      openReceiptAfter: outcome === "sold" || totals.grossTotal > 0,
    });
  };

  const syncWebsiteStockAfterSale = async (itemId: string) => {
    try {
      if (itemId.startsWith("g-")) {
        const res = await fetch(`/api/admin/appliances/${encodeURIComponent(itemId)}`, {
          method: "PATCH",
          credentials: "include",
          headers: buildAdminHeaders(token, true),
          body: JSON.stringify({ status: "verkauft" }),
        });
        if (res.ok) publishAppliancesUpdated();
      } else if (itemId.startsWith("p-")) {
        const listRes = await fetch("/api/admin/spare-parts", {
          cache: "no-store",
          credentials: "include",
          headers: buildAdminHeaders(token, false),
        });
        if (!listRes.ok) return;
        const data = (await listRes.json()) as { parts?: Array<{ id: string; quantity: number }> };
        const found = data.parts?.find((p) => p.id === itemId);
        if (!found) return;
        const patchRes = await fetch(`/api/admin/spare-parts/${encodeURIComponent(itemId)}`, {
          method: "PATCH",
          credentials: "include",
          headers: buildAdminHeaders(token, true),
          body: JSON.stringify({ quantity: Math.max(0, found.quantity - 1) }),
        });
        if (patchRes.ok) publishSparePartsUpdated();
      }
    } catch {
      // Non-blocking stock sync
    }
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
      updateWebsiteStock,
      openReceiptAfter,
    } = completionModal;

    const parsed = parseFloat(finalGrossInput.replace(",", ".").trim());
    const grossVal = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    const cleanSummary =
      workOrSaleSummary.trim() || `Verkauft & übergeben (${formatTicketDeviceLabel(ticket)})`;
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

    const savedTicket = await updateTicket(
      ticket.id,
      {
        status: "completed",
        model: partsOrSerial.trim() || ticket.model,
        technicianNotes: cleanSummary,
        invoiceItems: nextItems,
        completionDetails,
      },
      `Abgeschlossen & gespeichert (${ticket.id})`,
      ticket
    );

    if (updateWebsiteStock && ticket.marketplaceItemId) {
      await syncWebsiteStockAfterSale(ticket.marketplaceItemId);
    }

    setSavingCompletion(false);
    setCompletionModal(null);

    if (openReceiptAfter) {
      const targetForReceipt = savedTicket || {
        ...ticket,
        status: "completed" as const,
        model: partsOrSerial.trim() || ticket.model,
        technicianNotes: cleanSummary,
        invoiceItems: nextItems,
        completionDetails,
      };
      setTicketDocType(outcome === "sold" ? "warranty_sale" : "service");
      setPrintTickets([targetForReceipt]);
      setIsPrintPreviewOpen(true);
    }
  };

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

  const scheduledTickets = useMemo(
    () =>
      tickets
        .filter((t) => Boolean(t.scheduledDate) && normalizeWorkflowStatus(t.status) !== "completed")
        .sort((a, b) => (a.scheduledDate || "").localeCompare(b.scheduledDate || "")),
    [tickets]
  );

  const unscheduledOpenTickets = useMemo(
    () => tickets.filter((t) => !t.scheduledDate && normalizeWorkflowStatus(t.status) !== "completed"),
    [tickets]
  );

  const stats = useMemo(() => computePipelineStats(tickets), [tickets]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = tickets.filter((t) => {
      if (statusFilter !== "all" && normalizeWorkflowStatus(t.status) !== statusFilter) return false;
      if (!q) return true;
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
        t.technicianNotes,
        t.marketplaceItemTitle || "",
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
    return sortPipelineTickets(list, sortMode);
  }, [tickets, statusFilter, searchQuery, sortMode]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-surface dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="text-sm font-medium text-ink-muted">Auftragsbuch wird geladen…</div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <AdminLoginGate
        pinInput={pinInput}
        onPinChange={(v) => {
          setPinInput(v);
          if (authError) setAuthError(null);
        }}
        showPassword={showPassword}
        onToggleShowPassword={() => setShowPassword((p) => !p)}
        authError={authError}
        authLoading={authLoading}
        onSubmit={(e) => void handleLogin(e)}
        isDark={isDark}
        onToggleTheme={toggleTheme}
      />
    );
  }

  return (
    <div className="min-h-screen bg-surface dark:bg-slate-950 text-ink dark:text-slate-100">
      <div className="print:hidden pb-28 md:pb-24">
        <header className="sticky top-0 z-30 border-b border-primary/[0.08] dark:border-white/[0.1] bg-white/88 dark:bg-slate-950/85 backdrop-blur-xl">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-[64px] lg:h-[68px] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Link
                href="/"
                title="Zurück zur Website"
                aria-label="Zurück zur Website"
                className="md:hidden min-h-[42px] min-w-[42px] -ml-1.5 inline-flex items-center justify-center rounded-full text-primary/70 dark:text-slate-300 hover:text-accent shrink-0"
              >
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <Link href="/admin" className="group inline-flex flex-col items-stretch whitespace-nowrap py-1">
                <span
                  dir="ltr"
                  translate="no"
                  style={{ fontFamily: '"Georgia", "Times New Roman", Times, serif' }}
                  className="notranslate select-none italic font-bold tracking-[-0.015em] text-[24px] sm:text-[26px] leading-[0.95] text-[#003399] dark:text-white"
                >
                  Hannachi
                </span>
                <span className="mt-[3px] h-[2px] w-full rounded-full bg-gradient-to-r from-[#003399] via-[#0055D4] to-[#60A5FA]" />
                <span className="mt-[3px] text-[8.5px] font-bold uppercase tracking-[0.14em] leading-none text-[#003399]/90 dark:text-sky-200/90">
                  Admin · Auftragsbuch
                </span>
              </Link>
            </div>

            <nav className="hidden md:flex items-center gap-6 text-[13.5px] font-medium text-primary/75 dark:text-slate-300">
              <Link href="/" className="hover:text-accent dark:hover:text-white transition-colors">
                Website öffnen
              </Link>
              <button
                type="button"
                onClick={() => {
                  void fetchTickets(token);
                  showToast("Aktualisiert");
                }}
                className="hover:text-accent dark:hover:text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingTickets ? "animate-spin" : ""}`} />
                <span>Aktualisieren</span>
              </button>
            </nav>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? "Hellmodus" : "Dunkelmodus"}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-primary/70 dark:text-slate-300 hover:text-accent cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={openNewOrderModal}
                className="min-h-[40px] px-4 sm:px-5 py-2 rounded-full bg-accent hover:bg-accent-hover text-white font-semibold text-xs sm:text-sm inline-flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.25]" />
                <span className="sm:hidden">Neu</span>
                <span className="hidden sm:inline">Neuer Vorgang</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                title="Abmelden"
                aria-label="Abmelden"
                className="min-h-[40px] min-w-[40px] sm:min-w-0 px-2.5 sm:px-3.5 py-2 rounded-full border border-primary/[0.12] dark:border-white/15 text-xs font-semibold text-ink-muted hover:text-primary dark:hover:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                <span className="hidden sm:inline">Abmelden</span>
              </button>
            </div>
          </div>
        </header>

        {saveToast && (
          <div className="fixed top-[72px] inset-x-3 sm:inset-x-auto sm:top-20 sm:right-5 mx-auto sm:mx-0 max-w-sm z-50 bg-primary dark:bg-slate-800 text-white px-4 py-2.5 rounded-full shadow-lg border border-white/15 flex items-center gap-2 text-xs font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span dir="auto" className="truncate">{saveToast}</span>
          </div>
        )}

        <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 space-y-5">
          <nav
            aria-label="Admin Bereiche"
            className="fixed bottom-0 inset-x-0 z-40 border-t border-primary/[0.08] dark:border-white/10 bg-white/92 dark:bg-slate-950/90 backdrop-blur-xl px-1.5 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] grid grid-cols-4 gap-1 shadow-[0_-4px_20px_rgba(11,28,61,0.06)] md:static md:rounded-full md:border md:border-primary/[0.08] md:dark:border-white/10 md:bg-white md:dark:bg-slate-900 md:p-1.5 md:shadow-[0_2px_10px_rgba(11,28,61,0.03)]"
          >
            {[
              { id: "orders" as const, label: `Vorgänge (${stats.all})`, mobile: "Vorgänge", icon: ClipboardList },
              { id: "schedule" as const, label: `Termine (${scheduledTickets.length})`, mobile: "Termine", icon: CalendarDays },
              { id: "inventory" as const, label: "Geräte & Teile", mobile: "Lager", icon: Package },
              { id: "website" as const, label: "Website & Partner", mobile: "Website", icon: Globe },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  data-testid={`admin-tab-${tab.id}-btn`}
                  className={`min-h-[46px] md:min-h-[42px] rounded-xl md:rounded-full px-1.5 md:px-4 py-1.5 md:py-2 text-[11px] md:text-sm font-semibold transition-colors flex flex-col md:flex-row items-center justify-center gap-0.5 md:gap-2 cursor-pointer tabular-nums ${
                    active
                      ? "bg-accent text-white shadow-xs"
                      : "text-ink-muted hover:text-primary dark:hover:text-white hover:bg-surface dark:hover:bg-slate-800/60"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="md:hidden truncate max-w-full">{tab.mobile}</span>
                  <span className="hidden md:inline truncate">{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {activeTab === "inventory" ? (
            <AdminInventoryWorkspace token={token} onToast={showToast} />
          ) : activeTab === "website" ? (
            <AdminWebsiteControl token={token} onToast={showToast} />
          ) : activeTab === "schedule" ? (
            <AdminScheduleView
              scheduledTickets={scheduledTickets}
              unscheduledOpenTickets={unscheduledOpenTickets}
              resolveTicketWithDraft={resolveTicketWithDraft}
              onUpdateTicket={(id, patch, msg) => void updateTicket(id, patch, msg)}
              onOpenCompletion={(t) => openCompletionModal(t)}
              onOpenReceipt={handleOpenPrintPreview}
            />
          ) : (
            <AdminOrdersWorkspace
              tickets={tickets}
              filteredTickets={filteredTickets}
              stats={stats}
              statusFilter={statusFilter}
              onChangeStatusFilter={setStatusFilter}
              sortMode={sortMode}
              onChangeSortMode={setSortMode}
              searchQuery={searchQuery}
              onChangeSearchQuery={setSearchQuery}
              partsShop={partsShop}
              draftsById={draftsById}
              onChangeDraft={(id, next) => setDraftsById((prev) => ({ ...prev, [id]: next }))}
              isTicketDraftDirty={isTicketDraftDirty}
              resolveTicketWithDraft={resolveTicketWithDraft}
              ticketsByCustomer={ticketsByCustomer}
              onUpdateTicket={(id, patch, msg, upsert) => void updateTicket(id, patch, msg, upsert)}
              onSavePriceAndNote={handleSavePriceAndNote}
              onDeleteTicket={(id) => void handleDeleteTicket(id)}
              onOpenNewOrder={openNewOrderModal}
              onOpenEditOrder={openEditOrderModal}
              onOpenCompletion={openCompletionModal}
              onOpenReceipt={handleOpenPrintPreview}
              onOpenCustomerHistory={setCustomerHistoryKey}
              onGoToSchedule={() => setActiveTab("schedule")}
              onCopyText={(txt, lbl) => void handleCopyText(txt, lbl)}
            />
          )}
        </main>

        <OrderFormModal
          isOpen={isOrderModalOpen}
          form={orderForm}
          error={orderFormError}
          catalogItems={catalogQuickOptions}
          onChange={setOrderForm}
          onClose={() => setIsOrderModalOpen(false)}
          onSubmit={(e) => void handleSaveOrderModal(e)}
        />

        <CompletionModal
          state={completionModal}
          saving={savingCompletion}
          buildTemplate={buildCompletionTemplate}
          onChange={setCompletionModal}
          onClose={() => setCompletionModal(null)}
          onSubmit={(e) => void handleConfirmCompletion(e)}
        />

        <CustomerHistoryModal
          histTickets={customerHistoryKey ? ticketsByCustomer.get(customerHistoryKey) || null : null}
          resolveTicketWithDraft={resolveTicketWithDraft}
          onClose={() => setCustomerHistoryKey(null)}
          onOpenReceipt={(ht) => {
            setCustomerHistoryKey(null);
            handleOpenPrintPreview(ht);
          }}
          onFocusTicket={(id) => {
            setCustomerHistoryKey(null);
            setActiveTab("orders");
            setStatusFilter("all");
            setSearchQuery(id);
          }}
        />
      </div>

      <AdminReceiptModal
        tickets={printTickets}
        isOpen={isPrintPreviewOpen}
        docType={ticketDocType}
        onChangeDocType={setTicketDocType}
        onClose={() => setIsPrintPreviewOpen(false)}
        onCopyText={(txt, lbl) => void handleCopyText(txt, lbl)}
      />
    </div>
  );
}
