import { json, isAuthorized, sameOrigin, noKV } from "./util.js";

const color = (v) => (/^#[0-9a-fA-F]{6}$/.test(v) ? v : "#FFB6C9");
const assetPath = (v) => typeof v === "string" && /^\/assets\/[A-Za-z0-9._/-]+$/.test(v) && !v.includes("..") ? v : "";
const clean = (x) => ({
  id: String(x.id || crypto.randomUUID()).slice(0, 60),
  title: String(x.title || "").trim().slice(0, 80),
  category: String(x.category || "").trim().slice(0, 30),
  tools: String(x.tools || "All tools").slice(0, 60),
  colors: [color((x.colors || [])[0]), color((x.colors || [])[1])],
  text: String(x.text || "").trim().slice(0, 1500),
  image: assetPath(x.image) || (/^\/api\/img\/[\w.\-]+$/.test(x.image || "") ? x.image : ""),
  imageAlt: String(x.imageAlt || "").trim().slice(0, 160),
  imageSpriteIndex: Number.isInteger(x.imageSpriteIndex) && x.imageSpriteIndex >= 0 && x.imageSpriteIndex < 16 ? x.imageSpriteIndex : null,
  layout: x.layout === "showcase" ? "showcase" : "",
  summary: String(x.summary || "").trim().slice(0, 180),
  exampleImages: Array.isArray(x.exampleImages) ? x.exampleImages.slice(0, 2).map((sample) => ({
    label: String(sample?.label || "Example").slice(0, 40),
    alt: String(sample?.alt || "").slice(0, 160),
    src: assetPath(sample?.src),
    spriteCol: Number.isInteger(sample?.spriteCol) && sample.spriteCol >= 0 && sample.spriteCol < 4 ? sample.spriteCol : 0,
    spriteRow: Number.isInteger(sample?.spriteRow) && sample.spriteRow >= 0 && sample.spriteRow < 4 ? sample.spriteRow : 0,
  })) : [],
  featured: x.featured === true,
  published: x.published !== false,
});

// GET /api/prompts          -> published prompts (public, cached 60s)
// GET /api/prompts?all=1    -> everything incl. hidden (admin only)
export const onRequestGet = async ({ request, env }) => {
  if (!env.PIXPROMPTS) return noKV();
  const all = new URL(request.url).searchParams.get("all") === "1";
  if (all && !(await isAuthorized(request, env))) {
    return json({ error: "unauthorized" }, 401, { "cache-control": "no-store" });
  }
  const list = await env.PIXPROMPTS.get("list", "json");
  if (!list) return json({ prompts: null }, 200, { "cache-control": "no-store" });
  return json(
    { prompts: all ? list : list.filter((p) => p.published) },
    200,
    { "cache-control": all ? "no-store" : "public, max-age=60" },
  );
};

// PUT /api/prompts  { prompts: [...] }  (admin only)
export const onRequestPut = async ({ request, env }) => {
  if (!env.PIXPROMPTS) return noKV();
  if (!(await isAuthorized(request, env)) || !sameOrigin(request)) {
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return json({ error: "unauthorized" }, 401, { "cache-control": "no-store" });
  }
  let body;
  try { body = await request.json(); } catch { return json({ error: "bad json" }, 400); }
  if (!Array.isArray(body.prompts) || body.prompts.length > 500) return json({ error: "invalid" }, 400);
  const prompts = body.prompts.map(clean).filter((p) => p.title && p.text && p.category);
  await env.PIXPROMPTS.put("list", JSON.stringify(prompts));
  return json({ ok: true, count: prompts.length }, 200, { "cache-control": "no-store" });
};

export const onRequest = () =>
  json({ error: "method not allowed" }, 405, { allow: "GET, PUT" });
