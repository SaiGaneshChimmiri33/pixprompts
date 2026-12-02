import { esc, renderBody } from "./blog-render.js";

const SITE = "https://pixprompts.com";
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HTML = { "content-type": "text/html; charset=utf-8" };

// Fetch one of your static files (follows the redirect Cloudflare adds when it hides ".html").
async function asset(env, request, path) {
  let url = new URL(path, request.url);
  let res = await env.ASSETS.fetch(new Request(url));
  for (let i = 0; i < 3 && res.status >= 300 && res.status < 400 && res.headers.get("location"); i++) {
    url = new URL(res.headers.get("location"), url);
    res = await env.ASSETS.fetch(new Request(url));
  }
  return res;
}

const readIndex = async (env) => {
  try { return (env.PIXPROMPTS && (await env.PIXPROMPTS.get("posts:index", "json"))) || []; }
  catch { return []; }
};

const notFound = async (env, request) => {
  const res = await asset(env, request, "/404.html");
  return new Response(res.ok ? await res.text() : "Not found", { status: 404, headers: HTML });
};

const dateHuman = (iso) => {
  try { return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }); }
  catch { return ""; }
};

// /blog : your existing blog.html with the new posts added in front of the guide cards.
export async function blogIndex(request, env) {
  const res = await asset(env, request, "/blog.html");
  if (!res.ok) return res;
  let html = await res.text();
  const posts = (await readIndex(env)).filter((p) => p.published);
  if (posts.length) {
    const cards = posts
      .map((p) => `<a class="gcard" href="/blog/${esc(p.slug)}"><h2>${esc(p.title)}</h2><p>${esc(p.summary || "")}</p><span class="go">→</span></a>`)
      .join("\n");
    html = html.replace('<div class="gcards">', '<div class="gcards">\n' + cards);
  }
  return new Response(html, { headers: { ...HTML, "cache-control": "public, max-age=60" } });
}

// /blog/<slug> : one post rendered on the server (best for Google and AdSense).
export async function blogPost(request, env, slug) {
  if (!SLUG_RE.test(slug) || !env.PIXPROMPTS) return notFound(env, request);
  let post;
  try { post = await env.PIXPROMPTS.get("post:" + slug, "json"); } catch { post = null; }
  if (!post || post.published === false) return notFound(env, request);

  const tplRes = await asset(env, request, "/post-template.html");
  if (!tplRes.ok) return new Response("Post template missing. Upload post-template.html.", { status: 500 });
  const tpl = (await tplRes.text()).replace('<meta name="robots" content="noindex">', "");

  const url = `${SITE}/blog/${post.slug}`;
  const image = post.image ? SITE + post.image : SITE + "/og.png";
  const desc = post.summary || post.title;
  const ld = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: desc,
    url,
    image,
    datePublished: post.date,
    dateModified: post.updated || post.date,
    mainEntityOfPage: url,
    publisher: { "@type": "Organization", name: "PixPrompts", url: SITE + "/" },
    isPartOf: { "@type": "WebSite", name: "PixPrompts", url: SITE + "/" },
  };
  const edited = post.updated && String(post.updated).slice(0, 10) !== String(post.date).slice(0, 10);

  const vars = {
    TITLE: esc(post.title),
    DESC: esc(desc),
    URL: esc(url),
    IMAGE: esc(image),
    CATEGORY: esc(post.category || "Blog"),
    LEAD: post.summary ? `<p class="lead">${esc(post.summary)}</p>` : "",
    DATE_HUMAN: esc(dateHuman(post.date)),
    UPDATED_NOTE: edited ? ` · Updated ${esc(dateHuman(post.updated))}` : "",
    COVER: post.image ? `<img class="post-cover" src="${esc(post.image)}" alt="${esc(post.title)}">` : "",
    BODY: renderBody(post.body),
    JSONLD: JSON.stringify(ld).replace(/</g, "\\u003c"),
  };
  // One pass, so text inside a post can never be treated as a placeholder.
  const html = tpl.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));
  return new Response(html, { headers: { ...HTML, "cache-control": "public, max-age=60" } });
}

// /sitemap.xml : your existing sitemap plus every published post.
export async function sitemap(request, env) {
  const res = await asset(env, request, "/sitemap.xml");
  if (!res.ok) return res;
  let xml = await res.text();
  const posts = (await readIndex(env)).filter((p) => p.published);
  const extra = posts
    .map((p) => ({ loc: `${SITE}/blog/${p.slug}`, last: String(p.updated || p.date || "").slice(0, 10) }))
    .filter((u) => !xml.includes(`<loc>${u.loc}</loc>`))
    .map((u) => `  <url><loc>${u.loc}</loc>${u.last ? `<lastmod>${u.last}</lastmod>` : ""}</url>`)
    .join("\n");
  if (extra) xml = xml.replace("</urlset>", extra + "\n</urlset>");
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=300" } });
}
