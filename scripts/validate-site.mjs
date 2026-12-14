import assert from "node:assert/strict";
import { access, readFile, readdir } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const read = (name) => readFile(path.join(root, name), "utf8");
const exists = async (name) => access(path.join(root, name)).then(() => true, () => false);

const seed = JSON.parse(await read("prompts.json"));
const extra = JSON.parse(await read("prompts-extra.json"));
assert.ok(Array.isArray(seed) && Array.isArray(extra), "Prompt data must be JSON arrays.");

const prompts = [...seed, ...extra];
assert.ok(prompts.length > 0, "The prompt library must not be empty.");
const titles = new Set();
const ids = new Set();
for (const [index, prompt] of prompts.entries()) {
  assert.ok(prompt && typeof prompt === "object", `Prompt ${index} must be an object.`);
  assert.ok(prompt.title && prompt.category && prompt.text, `Prompt ${index} needs title, category and text.`);
  const title = prompt.title.trim().toLowerCase();
  const id = String(prompt.id || "").trim();
  assert.ok(!titles.has(title), `Duplicate prompt title: ${prompt.title}`);
  assert.ok(id && !ids.has(id), `Missing or duplicate prompt ID: ${prompt.title}`);
  titles.add(title);
  ids.add(id);
  if (prompt.imageSpriteIndex !== undefined && prompt.imageSpriteIndex !== null) {
    assert.ok(Number.isInteger(prompt.imageSpriteIndex) && prompt.imageSpriteIndex >= 0 && prompt.imageSpriteIndex < 16,
      `Invalid sprite index on ${prompt.title}`);
  }
  if (prompt.layout === "showcase") {
    assert.ok(Array.isArray(prompt.exampleImages) && prompt.exampleImages.length >= 2,
      `Showcase card needs two examples: ${prompt.title}`);
    for (const sample of prompt.exampleImages.slice(0, 2)) {
      assert.ok(Number.isInteger(sample.spriteCol) && sample.spriteCol >= 0 && sample.spriteCol < 4,
        `Invalid sprite column on ${prompt.title}`);
      assert.ok(Number.isInteger(sample.spriteRow) && sample.spriteRow >= 0 && sample.spriteRow < 4,
        `Invalid sprite row on ${prompt.title}`);
    }
  }
}
if (prompts.some((p) => Number.isInteger(p.imageSpriteIndex) || p.layout === "showcase")) {
  assert.ok(await exists("assets/indian-models-sprite.jpg"), "The prompt sprite image is missing.");
}

const publicPages = (await readdir(root)).filter((name) =>
  name.endsWith(".html") && name !== "admin.html" && name !== "admin-blog.html"
);
const cssVersions = new Set();
for (const page of publicPages) {
  const html = await read(page);
  const match = html.match(/href="\/site\.css\?v=(\d+)"/);
  assert.ok(match, `${page} must reference the shared versioned stylesheet.`);
  cssVersions.add(match[1]);
}
assert.equal(cssVersions.size, 1, "Public pages must use one consistent site.css cache version.");

for (const page of ["about.html", "contact.html", "privacy.html", "terms.html", "disclaimer.html", "affiliate-disclosure.html"]) {
  assert.ok(await exists(page), `Required information page is missing: ${page}`);
}
for (const page of ["contact.html", "privacy.html", "terms.html", "disclaimer.html", "affiliate-disclosure.html"]) {
  assert.ok(!(await read(page)).includes("adsbygoogle.js"), `Ad code should not load on ${page}`);
}
assert.ok((await read("index.html")).includes("adsbygoogle.js"), "Homepage must retain the AdSense site verification code.");
const publisher = (await read("index.html")).match(/ca-pub-(\d+)/)?.[1];
assert.ok(publisher, "AdSense publisher ID is missing from the homepage.");
assert.ok((await read("ads.txt")).includes(`pub-${publisher}`), "ads.txt publisher ID must match the homepage.");
assert.ok((await read("robots.txt")).includes("https://pixprompts.com/sitemap.xml"), "robots.txt must reference the sitemap.");
assert.ok((await read("sitemap.xml")).includes("<urlset"), "sitemap.xml must be a valid URL-set document.");

const contactApi = await read("api-contact.js");
const subscribeApi = await read("api-subscribe.js");
assert.ok(contactApi.includes("sameOrigin") && contactApi.includes("isRateLimited"), "Contact endpoint needs origin checks and rate limiting.");
assert.ok(subscribeApi.includes("sameOrigin") && subscribeApi.includes("isRateLimited") && subscribeApi.includes('f.consent !== "yes"'),
  "Newsletter endpoint needs origin checks, rate limiting and explicit consent.");

console.log(`PixPrompts checks passed: ${prompts.length} prompts, ${publicPages.length} public HTML pages, one stylesheet version, AdSense ID/ads.txt match, and public-form safeguards.`);
