import {
  handleApiRequest,
  SECURITY_HEADERS,
  type EdgeApiEnv,
  type EdgeExecutionContext,
} from "./src/server/repairApiEdge.ts";
import { isMissingFileFallback } from "./src/server/assetFallback.ts";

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

