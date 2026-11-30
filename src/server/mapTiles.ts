// Map tile proxy for the location picker.
// The browser loads tiles from our own domain, so visitors' IP addresses are
// never sent to the tile provider (no third-party data transfer, no consent
// banner needed). Shared by the Node server and the Cloudflare Worker.

export const MAP_TILE_PREFIX = "/api/map-tile/";
const MIN_ZOOM = 5;
const MAX_ZOOM = 19;

// OSM tile usage policy: identify the application, keep a valid Referer and
// cache tiles (at least 7 days) instead of re-fetching them.
const UPSTREAM = "https://tile.openstreetmap.org";
const UPSTREAM_HEADERS = {
  "User-Agent": "hannachi.de-location-picker/1.0 (+https://hannachi.de/kontakt)",
  Referer: "https://hannachi.de/",
};
export const TILE_CACHE_SECONDS = 7 * 24 * 60 * 60;

export function parseTilePath(pathname: string): { z: number; x: number; y: number } | null {
  if (!pathname.startsWith(MAP_TILE_PREFIX)) return null;
  const m = /^(\d{1,2})\/(\d{1,7})\/(\d{1,7})(?:\.png)?$/.exec(pathname.slice(MAP_TILE_PREFIX.length));
  if (!m) return null;
  const [z, x, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const n = 2 ** z;
  if (z < MIN_ZOOM || z > MAX_ZOOM || x >= n || y >= n) return null;
  return { z, x, y };
}

/** Fetches one PNG tile from upstream. Returns null when it is unavailable. */
export async function fetchUpstreamTile(t: { z: number; x: number; y: number }): Promise<ArrayBuffer | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${UPSTREAM}/${t.z}/${t.x}/${t.y}.png`, {
      headers: UPSTREAM_HEADERS,
      signal: controller.signal,
    });
    if (!res.ok || !(res.headers.get("content-type") || "").startsWith("image/")) return null;
    return await res.arrayBuffer();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
