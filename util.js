// Shared helpers for Cloudflare Pages Functions.
// Bindings needed (Pages project > Settings > Functions):
//   KV namespace  -> variable name: PIXPROMPTS
//   Secret        -> ADMIN_PASSWORD

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...headers },
  });

const sha256 = async (text) =>
  new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));

// Compare fixed-size digests in constant time so password length/content do not leak.
export const isAuthorized = async (request, env) => {
  const expected = env.ADMIN_PASSWORD || "";
  if (!expected) return false;

  // Short per-client lockout after repeated failed admin-password attempts.
  const ip = request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "unknown";
  const keyDigest = await sha256(ip);
  const bucket = Array.from(keyDigest).slice(0, 12).map((v) => v.toString(16).padStart(2, "0")).join("");
  const rateKey = "authfail:" + bucket;
  const now = Date.now();
  let attempts = 0;
  if (env.PIXPROMPTS) {
    try {
      const record = await env.PIXPROMPTS.get(rateKey, "json");
      if (record && record.until > now) attempts = Number(record.count) || 0;
    } catch { /* Continue to reject invalid credentials if rate-limit state cannot be read. */ }
  }
  if (attempts >= 10) return false;

  const m = /^Bearer\s+(.+)$/i.exec(request.headers.get("authorization") || "");
  const a = await sha256(expected);
  const b = await sha256(m ? m[1] : "");
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  if (diff === 0) {
    if (env.PIXPROMPTS) {
      try { await env.PIXPROMPTS.delete(rateKey); } catch { /* Best-effort reset. */ }
    }
    return true;
  }
  if (env.PIXPROMPTS) {
    try {
      await env.PIXPROMPTS.put(rateKey, JSON.stringify({ count: attempts + 1, until: now + 15 * 60 * 1000 }), { expirationTtl: 15 * 60 });
    } catch { /* Invalid credentials remain unauthorized. */ }
  }
  await new Promise((resolve) => setTimeout(resolve, 800));
  return false;
};

// Require an Origin header on state-changing browser requests and compare the full
// origin (scheme, hostname and port), not only the hostname.
export const sameOrigin = (request) => {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try { return new URL(origin).origin === new URL(request.url).origin; }
  catch { return false; }
};

export const noKV = () =>
  json({ error: "KV binding PIXPROMPTS is not configured. See CLOUDFLARE_SETUP.md." }, 500, { "cache-control": "no-store" });


 // Best-effort public-form rate limit. Visitor IPs are hashed before being used
 // in KV keys; raw IP addresses are not stored by this helper.
 export const rateLimit = async (request, env, namespace, limit, windowSeconds) => {
   const ip = request.headers.get("cf-connecting-ip") || "unknown";
   const digest = await sha256(namespace + ":" + ip);
   const bucket = Array.from(digest).slice(0, 12).map((v) => v.toString(16).padStart(2, "0")).join("");
   const key = "rl:" + namespace + ":" + bucket;
   const now = Date.now();
   try {
     const record = await env.PIXPROMPTS.get(key, "json");
     const count = record && record.resetAt > now ? Number(record.count) || 0 : 0;
     if (count >= limit) return true;
     await env.PIXPROMPTS.put(key, JSON.stringify({ count: count + 1, resetAt: now + windowSeconds * 1000 }), { expirationTtl: windowSeconds });
     return false;
   } catch {
     // Keep public forms available during transient KV failures.
     return false;
   }
 };

// Reverse-timestamp keys so KV's ascending list order returns newest first.
export const newestFirstKey = (prefix) =>
  `${prefix}${String(9999999999999 - Date.now()).padStart(13, "0")}-${crypto.randomUUID().slice(0, 8)}`;

export const readForm = async (request) => {
  const type = request.headers.get("content-type") || "";
  if (type.includes("application/json")) return await request.json();
  const fd = await request.formData();
  return Object.fromEntries(fd.entries());
};

export const redirect = (to) =>
  new Response(null, { status: 303, headers: { location: to, "cache-control": "no-store" } });
