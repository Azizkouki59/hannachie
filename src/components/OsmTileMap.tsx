"use client";

// Small dependency-free OpenStreetMap tile map. Tiles are loaded through our
// own server (/api/map-tile), so no visitor data reaches a third party and no
// consent is needed. Used by the location picker and the contact page.

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

export type LatLng = { lat: number; lng: number };

export const MIN_ZOOM = 5;
export const MAX_ZOOM = 19;
const TILE = 256;
export const clampZoom = (z: number) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));

/* ───────────────────────── Web Mercator helpers ───────────────────────── */

const worldSize = (z: number) => TILE * 2 ** z;
const lngToX = (lng: number, z: number) => ((lng + 180) / 360) * worldSize(z);
const latToY = (lat: number, z: number) => {
  const s = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180);
  return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * worldSize(z);
};
const xToLng = (x: number, z: number) => (x / worldSize(z)) * 360 - 180;
const yToLat = (y: number, z: number) => {
  const n = Math.PI - (2 * Math.PI * y) / worldSize(z);
  return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
};

export type MapCommand = { center: LatLng; zoom: number; tick: number };

export interface CenterPinMapProps {
  /** false = static preview (no gestures, hidden from assistive tech). */
  interactive?: boolean;
  command: MapCommand;
  onMoveStart: () => void;
  onMoveEnd: (center: LatLng, zoom: number) => void;
}

/* ───────────────────── OpenStreetMap tile map (built-in) ───────────────────── */

export default function OsmTileMap({ command, onMoveStart, onMoveEnd, interactive = true }: CenterPinMapProps) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  // View = map centre in world pixels at integer zoom z.
  const [view, setView] = useState(() => ({
    z: command.zoom,
    x: lngToX(command.center.lng, command.zoom),
    y: latToY(command.center.lat, command.zoom),
  }));
  const viewRef = useRef(view);
  viewRef.current = view;
  const [pinchScale, setPinchScale] = useState(1);

  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({ moved: false, lastX: 0, lastY: 0, startDist: 0, scale: 1, lastTap: 0 });
  const wheelLock = useRef(0);

  const emitEnd = useCallback(
    (v: { x: number; y: number; z: number }) => {
      onMoveEnd({ lat: yToLat(v.y, v.z), lng: xToLng(v.x, v.z) }, v.z);
    },
    [onMoveEnd]
  );

  // External camera commands (search, GPS, +/- buttons)
  useEffect(() => {
    const z = clampZoom(command.zoom);
    setView({ z, x: lngToX(command.center.lng, z), y: latToY(command.center.lat, z) });
  }, [command]);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      setSize({ w: entry.contentRect.width, h: entry.contentRect.height });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const zoomBy = useCallback(
    (delta: number) => {
      const v = viewRef.current;
      const z = clampZoom(v.z + delta);
      if (z === v.z) return;
      const f = 2 ** (z - v.z);
      const next = { z, x: v.x * f, y: v.y * f };
      setView(next);
      emitEnd(next);
    },
    [emitEnd]
  );

  useEffect(() => {
    const el = boxRef.current;
    if (!el || !interactive) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const now = Date.now();
      if (now - wheelLock.current < 220) return;
      wheelLock.current = now;
      onMoveStart();
      zoomBy(e.deltaY < 0 ? 1 : -1);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomBy, onMoveStart, interactive]);

  const dist = () => {
    const [a, b] = [...pointers.current.values()];
    return Math.hypot(b.x - a.x, b.y - a.y);
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (pointers.current.size === 2) {
      g.startDist = Math.max(20, dist());
      g.scale = 1;
    } else {
      g.moved = false;
      g.lastX = e.clientX;
      g.lastY = e.clientY;
    }
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (pointers.current.size >= 2) {
      g.scale = Math.max(0.25, Math.min(4, dist() / g.startDist));
      if (!g.moved) onMoveStart();
      g.moved = true;
      setPinchScale(g.scale);
      return;
    }
    const dx = e.clientX - g.lastX;
    const dy = e.clientY - g.lastY;
    if (!g.moved && Math.hypot(dx, dy) < 4) return;
    if (!g.moved) onMoveStart();
    g.moved = true;
    g.lastX = e.clientX;
    g.lastY = e.clientY;
    setView((v) => {
      const max = worldSize(v.z);
      return { ...v, x: v.x - dx, y: Math.max(0, Math.min(max, v.y - dy)) };
    });
  };

  const onPointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    const wasPinch = pointers.current.size >= 2;
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (wasPinch) {
      if (pointers.current.size === 1) {
        // Continue as a pan with the remaining finger.
        const [p] = [...pointers.current.values()];
        g.lastX = p.x;
        g.lastY = p.y;
      }
      const dz = Math.round(Math.log2(g.scale));
      setPinchScale(1);
      g.scale = 1;
      const v = viewRef.current;
      const z = clampZoom(v.z + dz);
      const f = 2 ** (z - v.z);
      const next = { z, x: v.x * f, y: v.y * f };
      setView(next);
      if (pointers.current.size === 0) emitEnd(next);
      return;
    }
    if (pointers.current.size > 0) return;
    if (g.moved) {
      emitEnd(viewRef.current);
      return;
    }
    // Double tap zooms in
    const now = Date.now();
    if (now - g.lastTap < 300) {
      g.lastTap = 0;
      onMoveStart();
      zoomBy(1);
    } else {
      g.lastTap = now;
    }
  };

  // Visible tiles
  const tiles: Array<{ key: string; src: string; left: number; top: number }> = [];
  if (size.w > 0 && size.h > 0) {
    const { x, y, z } = view;
    const n = 2 ** z;
    const left = x - size.w / 2;
    const top = y - size.h / 2;
    const x0 = Math.floor(left / TILE);
    const x1 = Math.floor((left + size.w) / TILE);
    const y0 = Math.max(0, Math.floor(top / TILE));
    const y1 = Math.min(n - 1, Math.floor((top + size.h) / TILE));
    for (let tx = x0; tx <= x1; tx++) {
      for (let ty = y0; ty <= y1; ty++) {
        const wx = ((tx % n) + n) % n;
        tiles.push({
          key: `${z}/${tx}/${ty}`,
          src: `/api/map-tile/${z}/${wx}/${ty}.png`,
          left: Math.round(tx * TILE - left),
          top: Math.round(ty * TILE - top),
        });
      }
    }
  }

  return (
    <div
      ref={boxRef}
      {...(interactive
        ? {
            onPointerDown,
            onPointerMove,
            onPointerUp: onPointerEnd,
            onPointerCancel: onPointerEnd,
            role: "application",
            "aria-label": "Karte. Mit einem Finger verschieben, mit zwei Fingern zoomen.",
          }
        : { "aria-hidden": true })}
      className="absolute inset-0 overflow-hidden bg-[#e8e4dc] dark:bg-slate-800 touch-none select-none cursor-grab active:cursor-grabbing"
    >
      <div
        className="absolute inset-0 origin-center"
        style={{ transform: pinchScale !== 1 ? `scale(${pinchScale})` : undefined }}
      >
        {tiles.map((t) => (
          <img
            key={t.key}
            src={t.src}
            alt=""
            draggable={false}
            width={TILE}
            height={TILE}
            className="absolute max-w-none pointer-events-none"
            style={{ left: t.left, top: t.top, width: TILE, height: TILE }}
          />
        ))}
      </div>
      <a
        href="https://www.openstreetmap.org/copyright"
        target="_blank"
        rel="noopener noreferrer"
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute bottom-0 left-0 z-10 rounded-tr-md bg-white/85 px-1.5 py-0.5 text-[10px] text-slate-700"
      >
        © OpenStreetMap
      </a>
    </div>
  );
}

