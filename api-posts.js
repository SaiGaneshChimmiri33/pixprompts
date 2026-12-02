import { json, isAuthorized, sameOrigin, noKV } from "./util.js";
import { slugify } from "./blog-render.js";

// Storage (same KV namespace as your prompts):
//   posts:index   -> small list of every post (no body), newest first
//   post:<slug>   -> one full post including its body
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_POSTS = 300;
const noStore = { "cache-control": "no-store" };

const imageOk = (v) => (/^\/api\/img\/[\w.\-]+$/.test(v || "") ? v : "");
const text = (v, n) => String(v ?? "").trim().slice(0, n);

const readIndex = async (env) => (await env.PIXPROMPTS.get("posts:index", "json")) || [];

const unauthorized = async () => {
  await new Promise((r) => setTimeout(r, 800)); // slow down password guessing
  return json({ error: "unauthorized" }, 401, noStore);
};

// GET /api/posts                -> published posts (public, cached 60s)
// GET /api/posts?all=1          -> all posts incl. hidden (admin)
// GET /api/posts?slug=my-post   -> one full post to edit (admin)
export const onRequestGet = async ({ request, env }) => {
  if (!env.PIXPROMPTS) return noKV();
  const q = new URL(request.url).searchParams;
  const slug = q.get("slug");

  if (slug) {
    if (!(await isAuthorized(request, env))) return json({ error: "unauthorized" }, 401, noStore);
    if (!SLUG_RE.test(slug)) return json({ error: "bad slug" }, 400, noStore);
    const post = await env.PIXPROMPTS.get("post:" + slug, "json");
    return post ? json({ post }, 200, noStore) : json({ error: "not found" }, 404, noStore);
  }

  const all = q.get("all") === "1";
  if (all && !(await isAuthorized(request, env))) return json({ error: "unauthorized" }, 401, noStore);
  const index = await readIndex(env);
  return json(
    { posts: all ? index : index.filter((p) => p.published) },
    200,
    { "cache-control": all ? "no-store" : "public, max-age=60" },
  );
};

// PUT /api/posts  { post: {...}, previousSlug?: "old-slug" }   (admin only)
export const onRequestPut = async ({ request, env }) => {
  if (!env.PIXPROMPTS) return noKV();
  if (!(await isAuthorized(request, env)) || !sameOrigin(request)) return unauthorized();

  let body;
  try { body = await request.json(); } catch { return json({ error: "bad json" }, 400, noStore); }
  const x = body && body.post;
  if (!x || typeof x !== "object") return json({ error: "invalid" }, 400, noStore);

  const title = text(x.title, 120);
  const postBody = String(x.body ?? "").trim().slice(0, 40000);
  if (!title || !postBody) return json({ error: "Title and body are required." }, 400, noStore);

  const slug = text(x.slug, 80) ? slugify(x.slug) : slugify(title);
  if (!slug || !SLUG_RE.test(slug)) return json({ error: "Could not make a valid web address from that title." }, 400, noStore);

  const previousSlug = body.previousSlug && SLUG_RE.test(body.previousSlug) ? body.previousSlug : "";
  const existing = await env.PIXPROMPTS.get("post:" + slug, "json");
  if (existing && previousSlug !== slug) {
    return json({ error: "That web address is already used by another post." }, 409, noStore);
  }
  const prev = previousSlug && previousSlug !== slug ? await env.PIXPROMPTS.get("post:" + previousSlug, "json") : existing;

  const now = new Date().toISOString();
  const post = {
    slug,
    title,
    summary: text(x.summary, 300),
    category: text(x.category, 30),
    image: imageOk(x.image),
    body: postBody,
    published: x.published !== false,
    date: (prev && prev.date) || now,
    updated: now,
  };

  const index = (await readIndex(env)).filter((p) => p.slug !== slug && p.slug !== previousSlug);
  if (index.length >= MAX_POSTS) return json({ error: "Post limit reached." }, 400, noStore);
  const { body: _omit, ...meta } = post;
  index.push(meta);
  index.sort((a, b) => String(b.date).localeCompare(String(a.date)));

  await env.PIXPROMPTS.put("post:" + slug, JSON.stringify(post));
  if (previousSlug && previousSlug !== slug) await env.PIXPROMPTS.delete("post:" + previousSlug);
  await env.PIXPROMPTS.put("posts:index", JSON.stringify(index));
  return json({ ok: true, slug }, 200, noStore);
};

// DELETE /api/posts?slug=my-post   (admin only)
export const onRequestDelete = async ({ request, env }) => {
  if (!env.PIXPROMPTS) return noKV();
  if (!(await isAuthorized(request, env)) || !sameOrigin(request)) return unauthorized();
  const slug = new URL(request.url).searchParams.get("slug") || "";
  if (!SLUG_RE.test(slug)) return json({ error: "bad slug" }, 400, noStore);
  const index = (await readIndex(env)).filter((p) => p.slug !== slug);
  await env.PIXPROMPTS.delete("post:" + slug);
  await env.PIXPROMPTS.put("posts:index", JSON.stringify(index));
  return json({ ok: true }, 200, noStore);
};

export const onRequest = () =>
  json({ error: "method not allowed" }, 405, { allow: "GET, PUT, DELETE" });
