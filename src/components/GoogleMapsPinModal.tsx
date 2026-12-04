"use client";

// Location picker for the inquiry form.
//
// UX: the red pin stays fixed in the middle of the map and the customer
// moves the map underneath it (like ride-hailing apps). When the map stops,
// the address under the pin is looked up. Full screen on phones.
//
// Map engine: Google Maps JS when a key is configured, otherwise a small
// built-in OpenStreetMap tile map (no extra library). Its tiles are served
// through our own domain (/api/map-tile), so no visitor data reaches a third
// party. Google Maps would need consent, so it stays behind the consent gate.

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { APIProvider, Map as GoogleMap, useMap } from "@vis.gl/react-google-maps";
import { Check, Loader2, MapPin, Minus, Navigation, Pencil, Plus, Search, X } from "lucide-react";
import { triggerHapticFeedback } from "@/lib/haptics";
import {
  formatCoordinatesDisplay,
  geocodePlaceQuery,
  osnabrueckServiceAreas,
  reverseGeocodePosition,
  type VerifiedLocationInfo,
} from "@/lib/repairRequest";
import { useUserPlace } from "@/lib/userPlace";
import { useConsent } from "@/lib/consent";
import OsmTileMap, { MAX_ZOOM, MIN_ZOOM, clampZoom, type CenterPinMapProps, type LatLng, type MapCommand } from "@/components/OsmTileMap";

export interface GoogleMapsPinModalProps {
  isOpen: boolean;
  initialLat?: number;
  initialLng?: number;
  initialZip?: string;
  initialStreet?: string;
  onClose: () => void;
  onConfirm: (location: VerifiedLocationInfo) => void;
}


const round6 = (n: number) => Number(n.toFixed(6));

function resolveInitialPosition(
  initialLat?: number,
  initialLng?: number,
  initialZip?: string
): { pos: LatLng; defaultZip: string; hasCoords: boolean } {
  const cleanZip = (initialZip || "").trim().toLowerCase();
  const area =
    osnabrueckServiceAreas.find(
      (a) =>
        cleanZip.includes(a.zip) ||
        cleanZip.includes(a.city.toLowerCase()) ||
        cleanZip === a.value.toLowerCase()
    ) || osnabrueckServiceAreas[0];
  const hasCoords =
    typeof initialLat === "number" &&
    Number.isFinite(initialLat) &&
    typeof initialLng === "number" &&
    Number.isFinite(initialLng);
  return {
    pos: hasCoords ? { lat: initialLat!, lng: initialLng! } : { lat: area.lat, lng: area.lng },
    defaultZip: initialZip?.trim() || area.value,
    hasCoords,
  };
}

/* ───────────────────────── Google Maps (when a key exists) ───────────────────────── */

function GoogleCameraSync({ command }: { command: MapCommand }) {
  const map = useMap();
  useEffect(() => {
    if (!map) return;
    map.panTo(command.center);
    if (map.getZoom() !== command.zoom) map.setZoom(command.zoom);
  }, [map, command]);
  return null;
}

function GoogleCenterPinMap({ command, onMoveStart, onMoveEnd }: CenterPinMapProps) {
  const moving = useRef(false);
  return (
    <div className="absolute inset-0">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={command.center}
        defaultZoom={command.zoom}
        minZoom={MIN_ZOOM}
        maxZoom={MAX_ZOOM}
        gestureHandling="greedy"
        clickableIcons={false}
        disableDefaultUI
        onCameraChanged={() => {
          if (!moving.current) {
            moving.current = true;
            onMoveStart();
          }
        }}
        onIdle={(ev) => {
          moving.current = false;
          const c = ev.map.getCenter();
          const z = ev.map.getZoom();
          if (c) onMoveEnd({ lat: c.lat(), lng: c.lng() }, typeof z === "number" ? Math.round(z) : command.zoom);
        }}
        style={{ width: "100%", height: "100%" }}
      >
        <GoogleCameraSync command={command} />
      </GoogleMap>
    </div>
  );
}

/* ───────────────────────────────── Dialog ───────────────────────────────── */

export default function GoogleMapsPinModal({
  isOpen,
  initialLat,
  initialLng,
  initialZip,
  initialStreet,
  onClose,
  onConfirm,
}: GoogleMapsPinModalProps) {
  const { detectMyPlace, setDetectedPlace } = useUserPlace();
  const { canLoadExternalMedia, saveCustomPreferences } = useConsent();
  const prefersReducedMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);

  const init = resolveInitialPosition(initialLat, initialLng, initialZip);
  const [command, setCommand] = useState<MapCommand>({ center: init.pos, zoom: 15, tick: 0 });
  const [pinPos, setPinPos] = useState<LatLng>(init.pos);
  const [zoom, setZoom] = useState(15);
  const [isMoving, setIsMoving] = useState(false);
  const [hasMoved, setHasMoved] = useState(false);
  const [street, setStreet] = useState(initialStreet || "");
  const [zip, setZip] = useState(init.defaultZip);
  const [isResolving, setIsResolving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [query, setQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [gpsLocating, setGpsLocating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const lookupSeq = useRef(0);
  const lookupTimer = useRef<number | undefined>(undefined);

  const mapsApiKey = String(import.meta.env?.VITE_GOOGLE_MAPS_API_KEY || "").trim();
  const useGoogle = Boolean(mapsApiKey && !mapsApiKey.startsWith("MY_GOOGLE_MAPS"));
  const mapAllowed = useGoogle ? canLoadExternalMedia : true;

  useEffect(() => setMounted(true), []);

  const lookupAddress = useCallback((pos: LatLng) => {
    const seq = ++lookupSeq.current;
    window.clearTimeout(lookupTimer.current);
    setIsResolving(true);
    lookupTimer.current = window.setTimeout(async () => {
      try {
        const info = await reverseGeocodePosition(pos.lat, pos.lng, 10);
        if (lookupSeq.current !== seq) return;
        setStreet(info.streetAddress);
        if (info.zipAndCity) setZip(info.zipAndCity);
      } finally {
        if (lookupSeq.current === seq) setIsResolving(false);
      }
    }, 350);
  }, []);

  // Reset whenever the dialog opens
  useEffect(() => {
    if (!isOpen) return;
    const start = resolveInitialPosition(initialLat, initialLng, initialZip);
    const z = start.hasCoords ? 17 : 14;
    setCommand((c) => ({ center: start.pos, zoom: z, tick: c.tick + 1 }));
    setPinPos(start.pos);
    setZoom(z);
    setStreet(initialStreet?.trim() || "");
    setZip(start.defaultZip);
    setQuery("");
    setNotice(null);
    setEditing(false);
    setHasMoved(false);
    setIsMoving(false);
    if (!initialStreet?.trim()) lookupAddress(start.pos);
  }, [isOpen, initialLat, initialLng, initialZip, initialStreet, lookupAddress]);

  // Lock page scroll + Escape to close
  useEffect(() => {
    if (!isOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, { capture: true });
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey, { capture: true });
    };
  }, [isOpen, onClose]);

  const moveCamera = (pos: LatLng, z: number) => {
    setPinPos(pos);
    setZoom(z);
    setCommand((c) => ({ center: pos, zoom: z, tick: c.tick + 1 }));
  };

  const handleMoveStart = useCallback(() => {
    setIsMoving(true);
    setHasMoved(true);
  }, []);

  const handleMoveEnd = useCallback(
    (center: LatLng, z: number) => {
      const pos = { lat: round6(center.lat), lng: round6(center.lng) };
      setIsMoving(false);
      setZoom(z);
      setPinPos((prev) => {
        if (Math.abs(prev.lat - pos.lat) < 1e-6 && Math.abs(prev.lng - pos.lng) < 1e-6) return prev;
        triggerHapticFeedback(15);
        lookupAddress(pos);
        return pos;
      });
    },
    [lookupAddress]
  );

  const handleSearch = async () => {
    const q = query.trim();
    if (q.length < 2) {
      setNotice("Bitte geben Sie Ort, PLZ oder Straße ein.");
      return;
    }
    setIsSearching(true);
    setNotice(null);
    try {
      const result = await geocodePlaceQuery(q);
      if (!result.ok) {
        setNotice(result.error || "Die Adresse wurde nicht gefunden. Schauen Sie bitte kurz drüber.");
        return;
      }
      const found = result.location;
      lookupSeq.current += 1;
      setIsResolving(false);
      moveCamera({ lat: round6(found.lat), lng: round6(found.lng) }, found.streetAddress ? 17 : 14);
      setStreet(found.streetAddress);
      if (found.zipAndCity) setZip(found.zipAndCity);
      (document.activeElement as HTMLElement | null)?.blur?.();
      triggerHapticFeedback(40);
    } finally {
      setIsSearching(false);
    }
  };

  const handleLocateMe = async () => {
    setGpsLocating(true);
    setNotice(null);
    const outcome = await detectMyPlace();
    setGpsLocating(false);
    if (!outcome.ok) {
      setNotice(outcome.message);
      return;
    }
    const p = outcome.place;
    lookupSeq.current += 1;
    setIsResolving(false);
    moveCamera({ lat: round6(p.lat), lng: round6(p.lng) }, 17);
    setStreet(p.streetAddress);
    if (p.zipAndCity) setZip(p.zipAndCity);
    triggerHapticFeedback(50);
  };

  const allowMap = () => {
    triggerHapticFeedback(30);
    saveCustomPreferences(true);
  };

  const handleConfirm = () => {
    const lat = round6(pinPos.lat);
    const lng = round6(pinPos.lng);
    const verified: VerifiedLocationInfo = {
      lat,
      lng,
      accuracy: 10,
      formattedCoords: formatCoordinatesDisplay(lat, lng),
      streetAddress: street.trim(),
      zipAndCity: zip.trim() || "49082 Osnabrück",
      mapsUrl: `https://www.google.com/maps?q=${lat},${lng}`,
      source: "map-pin",
    };
    setDetectedPlace(verified);
    onConfirm(verified);
  };

  if (!mounted || typeof document === "undefined") return null;

  const mapProps: CenterPinMapProps = { command, onMoveStart: handleMoveStart, onMoveEnd: handleMoveEnd };
  const roundBtn =
    "flex h-11 w-11 items-center justify-center rounded-full bg-white text-primary shadow-lg ring-1 ring-black/5 active:scale-95 transition-transform disabled:opacity-40 dark:bg-slate-900 dark:text-slate-100 dark:ring-white/10 cursor-pointer";

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100000] flex sm:items-center sm:justify-center sm:p-4" data-testid="google-maps-pin-modal">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
            aria-hidden="true"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Standort auf der Karte wählen"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex h-[100dvh] w-full flex-col overflow-hidden bg-white dark:bg-slate-900 sm:h-[min(760px,92dvh)] sm:max-w-xl sm:rounded-3xl sm:border sm:border-primary/15 sm:shadow-2xl dark:sm:border-white/15"
          >
            {/* Header + search */}
            <div className="shrink-0 space-y-2.5 border-b border-black/[0.08] px-3 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] dark:border-white/10 sm:px-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Schließen"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X size={20} />
                </button>
                <h3 className="min-w-0 flex-1 truncate text-base font-semibold text-primary dark:text-slate-100">
                  Standort wählen
                </h3>
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  void handleSearch();
                }}
                className="flex items-center gap-2"
              >
                <div className="relative min-w-0 flex-1">
                  <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
                  <input
                    type="search"
                    enterKeyHint="search"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      if (notice) setNotice(null);
                    }}
                    placeholder="Straße, PLZ oder Ort"
                    aria-label="Straße, PLZ oder Ort suchen"
                    className="h-11 w-full rounded-xl border border-primary/15 bg-surface pl-9 pr-3 text-[16px] text-primary placeholder:text-ink-faint focus:border-accent focus:outline-none dark:border-white/15 dark:bg-slate-800 dark:text-slate-100 sm:text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSearching}
                  className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-primary px-4 text-sm font-semibold text-white disabled:opacity-60 dark:bg-accent cursor-pointer"
                >
                  {isSearching ? <Loader2 size={16} className="animate-spin" /> : "Suchen"}
                </button>
              </form>
              {notice && (
                <p role="status" className="rounded-lg bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-800 dark:text-amber-200">
                  {notice}
                </p>
              )}
            </div>

            {/* Map */}
            <div className="relative min-h-[220px] flex-1 bg-slate-100 dark:bg-slate-800">
              {mapAllowed ? (
                <>
                  {useGoogle ? (
                    <APIProvider apiKey={mapsApiKey} language="de" region="DE">
                      <GoogleCenterPinMap {...mapProps} />
                    </APIProvider>
                  ) : (
                    <OsmTileMap {...mapProps} />
                  )}

                  {/* Fixed centre pin: lifts while the map moves */}
                  <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-full" aria-hidden="true">
                    <div
                      className="flex flex-col items-center transition-transform duration-200 ease-out"
                      style={{ transform: isMoving ? "translateY(-10px)" : "translateY(0)" }}
                    >
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-red-600 text-white shadow-lg ring-[3px] ring-white">
                        <MapPin size={22} strokeWidth={2.4} />
                      </div>
                      <div className="-mt-1 h-3.5 w-[3px] rounded-b bg-red-700" />
                    </div>
                  </div>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-1/2 z-[9] h-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/35 blur-[1px] transition-all duration-200"
                    style={{ width: isMoving ? 8 : 14, opacity: isMoving ? 0.5 : 0.9 }}
                  />

                  {!hasMoved && (
                    <div className="pointer-events-none absolute left-1/2 top-3 z-10 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-900/85 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md">
                      Karte verschieben, der rote Pin bleibt in der Mitte
                    </div>
                  )}

                  <div className="absolute bottom-4 right-3 z-10 flex flex-col gap-2">
                    <button type="button" onClick={() => void handleLocateMe()} disabled={gpsLocating} aria-label="Mein Standort" className={roundBtn}>
                      {gpsLocating ? <Loader2 size={18} className="animate-spin text-accent" /> : <Navigation size={18} className="text-accent" />}
                    </button>
                    <button type="button" onClick={() => moveCamera(pinPos, clampZoom(zoom + 1))} disabled={zoom >= MAX_ZOOM} aria-label="Heranzoomen" className={roundBtn}>
                      <Plus size={18} />
                    </button>
                    <button type="button" onClick={() => moveCamera(pinPos, clampZoom(zoom - 1))} disabled={zoom <= MIN_ZOOM} aria-label="Herauszoomen" className={roundBtn}>
                      <Minus size={18} />
                    </button>
                  </div>
                </>
              ) : (
                <div className="absolute inset-0 flex items-center justify-center p-5">
                  <div className="w-full max-w-sm space-y-3 rounded-[22px] border border-black/[0.08] bg-white p-5 text-center shadow-sm dark:border-white/10 dark:bg-slate-900">
                    <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-red-600 text-white">
                      <MapPin size={22} />
                    </span>
                    <p className="text-sm font-semibold text-primary dark:text-slate-100">Karte anzeigen?</p>
                    <p className="text-xs leading-relaxed text-ink-muted">
                      Die Karte wird von <strong>Google Maps</strong> geladen. Dabei wird Ihre IP-Adresse an den
                      Anbieter übertragen.{" "}
                      <a href="/datenschutz" className="underline underline-offset-2">
                        Datenschutz
                      </a>
                    </p>
                    <button
                      type="button"
                      onClick={allowMap}
                      className="inline-flex h-11 w-full items-center justify-center rounded-full bg-primary text-sm font-semibold text-white dark:bg-accent cursor-pointer"
                    >
                      Karte laden
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleLocateMe()}
                      disabled={gpsLocating}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-primary/15 text-sm font-semibold text-primary dark:border-white/15 dark:text-slate-100 cursor-pointer"
                    >
                      {gpsLocating ? <Loader2 size={16} className="animate-spin" /> : <Navigation size={16} />}
                      Ohne Karte: Mein Standort
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Address + confirm */}
            <div className="shrink-0 space-y-2.5 border-t border-black/[0.08] bg-white px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 dark:border-white/10 dark:bg-slate-900 sm:px-4">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-400">
                  <MapPin size={18} />
                </span>
                <div className="min-w-0 flex-1" aria-live="polite">
                  {isResolving || isMoving ? (
                    <p className="flex h-9 items-center gap-2 text-sm text-ink-muted">
                      <Loader2 size={14} className="animate-spin" /> Adresse wird gesucht…
                    </p>
                  ) : (
                    <>
                      <p className="truncate text-sm font-semibold text-primary dark:text-slate-100">
                        {street || "Straße noch nicht erkannt, einfach kurz ergänzen"}
                      </p>
                      <p className="truncate text-xs text-ink-muted">{zip}</p>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setEditing((v) => !v)}
                  aria-expanded={editing}
                  aria-label="Adresse bearbeiten"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Pencil size={16} />
                </button>
              </div>

              {editing && (
                <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
                  <input
                    type="text"
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="Straße & Hausnr."
                    aria-label="Straße und Hausnummer"
                    className="h-11 w-full rounded-xl border border-primary/15 bg-surface px-3 text-[16px] text-primary focus:border-accent focus:outline-none dark:border-white/15 dark:bg-slate-800 dark:text-slate-100 sm:text-sm"
                  />
                  <input
                    type="text"
                    value={zip}
                    onChange={(e) => setZip(e.target.value)}
                    placeholder="PLZ & Ort"
                    aria-label="PLZ und Ort"
                    className="h-11 w-full rounded-xl border border-primary/15 bg-surface px-3 text-[16px] text-primary focus:border-accent focus:outline-none dark:border-white/15 dark:bg-slate-800 dark:text-slate-100 sm:text-sm"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  triggerHapticFeedback(50);
                  handleConfirm();
                }}
                disabled={isMoving}
                data-testid="map-picker-confirm-btn"
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-red-600 text-[15px] font-semibold text-white shadow-md shadow-red-600/20 transition-colors hover:bg-red-700 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
              >
                <Check size={18} strokeWidth={2.75} />
                Diesen Standort übernehmen
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
