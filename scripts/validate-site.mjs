import fs from "node:fs";
import path from "node:path";

const errors = [];
const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const collections = [readJson("prompts.json"), readJson("prompts-extra.json")];
let promptCount = 0;
let imageCount = 0;

for (const prompts of collections) {
  if (!Array.isArray(prompts)) {
    errors.push("Prompt data must be a JSON array.");
    continue;
  }
  for (const prompt of prompts) {
    promptCount += 1;
    for (const field of ["title", "category", "text"]) {
      if (!String(prompt[field] || "").trim()) errors.push(`Missing ${field} on prompt: ${prompt.title || "(untitled)"}`);
    }
    const sources = [];
    if (prompt.image) sources.push({ src: prompt.image, alt: prompt.imageAlt, label: prompt.title });
    for (const sample of prompt.exampleImages || []) {
      if (sample.src) sources.push({ src: sample.src, alt: sample.alt, label: prompt.title + " example" });
    }
    if (prompt.layout === "showcase" && (prompt.exampleImages || []).length < 2) {
      errors.push(`Showcase prompt needs two examples: ${prompt.title}`);
    }
    for (const item of sources) {
      imageCount += 1;
      if (!item.src.startsWith("/assets/") || item.src.includes("..")) {
        errors.push(`Unsafe or unsupported image path on ${item.label}: ${item.src}`);
        continue;
      }
      if (!fs.existsSync(path.join(process.cwd(), item.src.slice(1)))) errors.push(`Missing image file: ${item.src}`);
      if (!String(item.alt || "").trim()) errors.push(`Missing image alt text: ${item.src}`);
    }
  }
}

const homepage = fs.readFileSync("index.html", "utf8");
const seedMatch = homepage.match(/<script type="application\\/json" id="seed">([\\s\\S]*?)<\\/script>/);
if (!seedMatch) errors.push("Homepage prompt seed block is missing.");
else {
  try { JSON.parse(seedMatch[1]); } catch { errors.push("Homepage prompt seed is not valid JSON."); }
}
if (homepage.includes("/img/")) errors.push("Homepage still contains stale /img/ image paths.");
if (fs.readFileSync("post-template.html", "utf8").includes("/layout.js")) errors.push("Post template references missing /layout.js.");

const htmlFiles = fs.readdirSync(".").filter((file) => file.endsWith(".html"));
let adPages = 0;
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, "utf8");
  const adTag = html.indexOf("pagead2.googlesyndication.com/pagead/js/adsbygoogle.js");
  if (adTag < 0) continue;
  adPages += 1;
  const consentDefault = html.indexOf('gtag("consent", "default"');
  if (consentDefault < 0 || consentDefault > adTag) {
    errors.push(`Consent defaults must appear before the AdSense tag in ${file}.`);
  }
}
const adsTxt = fs.readFileSync("ads.txt", "utf8");
const publisher = adsTxt.match(/^google\\.com,\\s*(pub-\\d+),\\s*DIRECT,/m);
if (!publisher) errors.push("ads.txt is missing a valid Google publisher record.");
else if (!homepage.includes("client=ca-" + publisher[1])) errors.push("ads.txt publisher ID does not match the homepage AdSense client ID.");

const styles = fs.readFileSync("site.css", "utf8");
if (!/@media\\s*\\(max-width:\\s*560px\\)[\\s\\S]*?\\.grid\\s*\\{[^}]*repeat\\(2,minmax\\(0,1fr\\)\\)/.test(styles)) {
  errors.push("Mobile gallery should use two columns at widths up to 560px.");
}
if (!/@media\\s*\\(max-width:\\s*359px\\)[\\s\\S]*?\\.grid\\s*\\{[^}]*minmax\\(0,1fr\\)/.test(styles)) {
  errors.push("Very narrow screens should fall back to one gallery column.");
}
const app = fs.readFileSync("app.js", "utf8");
if (!app.includes("navigator.clipboard") || !app.includes('document.execCommand("copy")')) {
  errors.push("Copy Prompt must retain both Clipboard API and legacy fallback paths.");
}
if (!homepage.includes('id="toast" role="status"')) errors.push("Copy feedback should be announced through a status region.");

if (errors.length) {
  console.error("PixPrompts validation failed:");
  for (const error of errors) console.error(" - " + error);
  process.exit(1);
}
console.log(`PixPrompts validation passed: ${promptCount} prompts, ${imageCount} image references, ${adPages} AdSense pages, mobile layout and copy fallback checked.`);
