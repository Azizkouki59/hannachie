import {
  handleApiRequest,
  SECURITY_HEADERS,
  type EdgeApiEnv,
  type EdgeExecutionContext,
} from "./src/server/repairApiEdge.ts";
import { isMissingFileFallback } from "./src/server/assetFallback.ts";
import { resolveLegacyPath } from "./src/server/legacyUrls.ts";

interface AssetsFetcher {
  fetch(input: Request | string): Promise<Response>;
}

interface CloudflareEnv extends EdgeApiEnv {
  ASSETS: AssetsFetcher;
}

export default {
  async fetch(
    request: Request,
    env: CloudflareEnv,
    ctx: EdgeExecutionContext
  ): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      return handleApiRequest(request, env, ctx);
    }

    const assetResponse = await env.ASSETS.fetch(request);

    // Keine Datei unter dieser Adresse (z. B. alte Seite der früheren Website
    // bei netcup): App-Route → App ausliefern, bekanntes Thema → 301 auf die
    // neue Seite, sonst 410 Gone. Besucher sehen bei 410 wie bisher die
    // „Seite nicht gefunden“-Ansicht der App; Google löscht die alte Adresse.
    if (assetResponse.status === 404 && !url.pathname.startsWith("/assets/")) {
      const legacy = resolveLegacyPath(url.pathname);
      if (legacy.type === "redirect") {
        return new Response(null, {
          status: 301,
          headers: { Location: `${url.origin}${legacy.to}`, ...SECURITY_HEADERS },
        });
      }
      // Leere App-Hülle, nicht index.html: die enthält die vorab gerenderte
      // Startseite und würde hier kurz aufblitzen.
      const appShell = await env.ASSETS.fetch(new Request(`${url.origin}/app-shell`, request));
      const headers = new Headers(appShell.headers);
      for (const [key, value] of Object.entries(SECURITY_HEADERS)) headers.set(key, value);
      headers.set("Cache-Control", "no-cache");
      if (legacy.type === "spa") {
        return new Response(appShell.body, { status: 200, headers });
      }
      headers.set("X-Robots-Tag", "noindex");
      return new Response(appShell.body, { status: 410, statusText: "Gone", headers });
    }

    // SPA fallback must only answer page navigations. A missing file
    // (e.g. /assets/index-<oldhash>.js after a redeploy) would otherwise get
    // index.html with 200, which the browser refuses to run as a script
    // (nosniff) – leaving a blank white page. Return a real 404 instead.
    if (isMissingFileFallback(url.pathname, assetResponse)) {
      return new Response("Not found", {
        status: 404,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "no-store",
          ...SECURITY_HEADERS,
        },
      });
    }

    const headers = new Headers(assetResponse.headers);
    for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
      if (!headers.has(key)) {
        headers.set(key, value);
      }
    }

    return new Response(assetResponse.body, {
      status: assetResponse.status,
      statusText: assetResponse.statusText,
      headers,
    });
  },
};

