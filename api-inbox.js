import { json, isAuthorized, noKV } from "./util.js";

// GET /api/inbox?type=messages|subscribers&limit=50&cursor=... (admin only)
export const onRequestGet = async ({ request, env }) => {
  if (!env.PIXPROMPTS) return noKV();
  if (!(await isAuthorized(request, env))) return json({ error: "unauthorized" }, 401, { "cache-control": "no-store" });
  const q = new URL(request.url).searchParams;
  const type = q.get("type") === "subscribers" ? "subscribers" : "messages";
  const prefix = type === "subscribers" ? "sub:" : "msg:";
  const limit = Math.min(100, Math.max(1, Number.parseInt(q.get("limit") || "50", 10) || 50));
  const options = { prefix, limit };
  const cursor = q.get("cursor");
  if (cursor) options.cursor = cursor;
  const page = await env.PIXPROMPTS.list(options);
  const rows = await Promise.all(page.keys.map(async (k) => {
    try { return await env.PIXPROMPTS.get(k.name, "json"); } catch { return null; }
  }));
  const items = rows.filter(Boolean);
  if (type === "subscribers") items.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  return json({ type, items, cursor: page.cursor || null, hasMore: !page.list_complete }, 200, { "cache-control": "no-store" });
};

export const onRequest = () => json({ error: "method not allowed" }, 405, { allow: "GET" });
