// Cloudflare Worker entry: serves the static site from this folder and runs the
// /api/* backend. It keeps the API in the api-*.js files next to it.
import * as prompts from "./api-prompts.js";
import * as contact from "./api-contact.js";
import * as subscribe from "./api-subscribe.js";
import * as inbox from "./api-inbox.js";
import * as imgUpload from "./api-img-upload.js";
import * as imgGet from "./api-img-get.js";
import * as posts from "./api-posts.js";
import { blogIndex, blogPost, sitemap } from "./blog-pages.js";
import { withTransportSecurity } from "./security-headers.js";

// Same precedence as Pages Functions: onRequestGet/Post/... first, then onRequest.
const call = (mod, request, env, ctx, params = {}) => {
  const h = mod["onRequest" + request.method.charAt(0) + request.method.slice(1).toLowerCase()] || mod.onRequest;
  if (!h) return new Response("method not allowed", { status: 405 });
  return h({ request, env, params, waitUntil: ctx.waitUntil.bind(ctx), next: () => env.ASSETS.fetch(request) });
};

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    const p = pathname.replace(/\/+$/, "") || "/";
    let response;

    if (p === "/api/auth-config" && request.method === "GET") {\n      const configured = Boolean(env.PIXPROMPTS_SUPABASE_URL && env.PIXPROMPTS_SUPABASE_ANON_KEY);\n      response = new Response(JSON.stringify(configured ? { url: env.PIXPROMPTS_SUPABASE_URL, anonKey: env.PIXPROMPTS_SUPABASE_ANON_KEY } : { configured: false }), {\n        status: 200, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }\n      });\n    }\n    else if (p === "/api/prompts") response = await call(prompts, request, env, ctx);
    else if (p === "/api/contact") response = await call(contact, request, env, ctx);
    else if (p === "/api/subscribe") response = await call(subscribe, request, env, ctx);
    else if (p === "/api/inbox") response = await call(inbox, request, env, ctx);
    else if (p === "/api/img") response = await call(imgUpload, request, env, ctx);
    else if (p === "/api/posts") response = await call(posts, request, env, ctx);
    else {
      const m = /^\/api\/img\/([^/]+)$/.exec(p);
      if (m) response = await call(imgGet, request, env, ctx, { name: decodeURIComponent(m[1]) });
      else if (p.startsWith("/api/")) response = new Response("not found", { status: 404 });
      else if (request.method === "GET" || request.method === "HEAD") {
        if (p === "/blog") response = await blogIndex(request, env);
        else {
          const bm = /^\/blog\/([^/]+)$/.exec(p);
          if (bm) {
            let slug = "";
            try { slug = decodeURIComponent(bm[1]); } catch { slug = ""; }
            response = await blogPost(request, env, slug);
          } else if (p === "/sitemap.xml") response = await sitemap(request, env);
        }
      }
      if (!response) response = await env.ASSETS.fetch(request);
    }

    return withTransportSecurity(response, request);
  },
};
