/**
 * EXIT AUTO FARM CLOUD - Cloudflare Worker backend
 * Keep XCLOUD_API_TOKEN in Worker Secrets. Never put it in index.html.
 *
 * Routes:
 *   GET  /api/health
 *   GET  /api/me
 *   GET  /api/sessions
 *   GET  /api/flows
 *   GET  /api/runs
 *   POST /api/run       body: exact XCloudPhone POST /renters/auto-flow-runs JSON
 *   POST /api/cancel/:runId
 */
const API = "https://api.xcloudphone.net";

function cors(origin, env) {
  const allowed = (env.ALLOWED_ORIGIN || "").split(",").map(s => s.trim()).filter(Boolean);
  const ok = allowed.includes(origin) || allowed.includes("*");
  return {
    "Access-Control-Allow-Origin": ok ? origin : "null",
    "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Dashboard-Key",
    "Vary": "Origin"
  };
}
function json(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { "Content-Type": "application/json; charset=utf-8", ...headers }
  });
}
export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = cors(origin, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (!env.XCLOUD_API_TOKEN) return json({ error: "Missing Worker Secret XCLOUD_API_TOKEN" }, 500, headers);
    if (!env.DASHBOARD_KEY) return json({ error: "Missing Worker Secret DASHBOARD_KEY" }, 500, headers);
    const suppliedKey = (request.headers.get("X-Dashboard-Key") || "").trim();
    const configuredKey = String(env.DASHBOARD_KEY || "").trim();
    if (!suppliedKey || suppliedKey !== configuredKey) return json({ error: "Unauthorized dashboard access" }, 401, headers);
    if (origin && headers["Access-Control-Allow-Origin"] === "null") return json({ error: "Origin not allowed" }, 403, headers);

    const url = new URL(request.url);
    const path = url.pathname;
    if (path === "/api/health" && request.method === "GET") {
      try {
        const probe = await fetch(API + "/auth/renters/me", {
          method: "GET",
          headers: { "Authorization": "Bearer " + env.XCLOUD_API_TOKEN, "Accept": "application/json" }
        });
        return json({
          ok: probe.ok,
          service: "EXIT AUTO FARM CLOUD",
          xcloud_status: probe.status,
          connected: probe.ok
        }, probe.ok ? 200 : 502, headers);
      } catch (error) {
        return json({ ok: false, service: "EXIT AUTO FARM CLOUD", error: String(error) }, 502, headers);
      }
    }

    const routes = {
      "/api/me": ["/auth/renters/me", "GET"],
      "/api/sessions": ["/renters/rental-sessions", "GET"],
      "/api/flows": ["/renters/auto-flows/search", "GET"],
      "/api/flow-catalog": ["/renters/auto-flows/catalog", "GET"],
      "/api/runs": ["/renters/auto-flow-runs/search", "GET"]
    };
    let target = routes[path];
    const flowDetail = path.match(/^\/api\/flows\/([^/]+)$/);
    if (flowDetail && request.method === "GET") target = ["/renters/auto-flows/" + encodeURIComponent(flowDetail[1]), "GET"];
    if (flowDetail && request.method === "PATCH") target = ["/renters/auto-flows/" + encodeURIComponent(flowDetail[1]), "PATCH"];
    const runDetail = path.match(/^\/api\/runs\/([^/]+)$/);
    if (runDetail && request.method === "GET") target = ["/renters/auto-flow-runs/" + encodeURIComponent(runDetail[1]), "GET"];
    const uiDump = path.match(/^\/api\/runs\/([^/]+)\/ui-dump$/);
    if (uiDump && request.method === "GET") target = ["/renters/auto-flow-runs/" + encodeURIComponent(uiDump[1]) + "/ui-dump", "GET"];
    if (path === "/api/run" && request.method === "POST") target = ["/renters/auto-flow-runs", "POST"];
    if (path === "/api/flows" && request.method === "POST") target = ["/renters/auto-flows", "POST"];
    if (path === "/api/ai-flow/status" && request.method === "GET") target = ["/renters/ai-gen-flow/status", "GET"];
    if (path === "/api/ai-flow/generate" && request.method === "POST") target = ["/renters/ai-gen-flow/generate", "POST"];
    const cancel = path.match(/^\/api\/cancel\/([^/]+)$/);
    if (cancel && request.method === "POST") target = ["/renters/auto-flow-runs/" + encodeURIComponent(cancel[1]) + "/cancel", "POST"];

    if (!target || request.method !== target[1]) return json({ error: "Route not found" }, 404, headers);

    let body;
    if (target[1] === "POST" || target[1] === "PATCH") {
      const raw = await request.text();
      if (raw.length > 20000) return json({ error: "Request too large" }, 413, headers);
      try { body = raw ? JSON.parse(raw) : {}; } catch { return json({ error: "Body must be valid JSON" }, 400, headers); }
    }

    try {
      const upstream = await fetch(API + target[0] + (target[1] === "GET" ? url.search : ""), {
        method: target[1],
        headers: {
          "Authorization": "Bearer " + env.XCLOUD_API_TOKEN,
          "Accept": "application/json",
          ...(target[1] === "POST" || target[1] === "PATCH" ? { "Content-Type": "application/json" } : {})
        },
        ...(target[1] === "POST" || target[1] === "PATCH" ? { body: JSON.stringify(body) } : {})
      });
      const responseText = await upstream.text();
      return new Response(responseText, {
        status: upstream.status,
        headers: { ...headers, "Content-Type": upstream.headers.get("Content-Type") || "application/json" }
      });
    } catch (error) {
      return json({ error: "XCloudPhone upstream request failed", details: String(error) }, 502, headers);
    }
  }
};
