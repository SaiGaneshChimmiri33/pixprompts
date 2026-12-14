import fs from "node:fs";
const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const collections = [readJson("prompts.json"), readJson("prompts-extra.json")];
const errors = [];
let promptCount = 0;
for (const prompts of collections) {
  if (!Array.isArray(prompts)) { errors.push("Prompt data must be a JSON array."); continue; }
  for (const prompt of prompts) {
    promptCount += 1;
    for (const field of ["title", "category", "text"]) {
      if (!String(prompt[field] || "").trim()) errors.push("Missing " + field + " on prompt: " + (prompt.title || "(untitled)"));
    }
    for (const field of ["image", "imageAlt", "imageSpriteIndex", "exampleImages", "layout", "summary"]) {
      if (Object.hasOwn(prompt, field)) errors.push("Removed image/showcase field " + field + " remains on prompt: " + prompt.title);
    }
  }
}
const homepage = fs.readFileSync("index.html", "utf8");
const seedMatch = homepage.match(/<script type="application\/json" id="seed">([\s\S]*?)<\/script>/);
if (!seedMatch) errors.push("Homepage prompt seed block is missing.");
else {
  try {
    const seed = JSON.parse(seedMatch[1]);
    if (!Array.isArray(seed)) errors.push("Homepage prompt seed must be an array.");
    for (const prompt of seed) if (prompt.image || prompt.exampleImages || prompt.layout) errors.push("Homepage seed still contains image data: " + prompt.title);
  } catch { errors.push("Homepage prompt seed is not valid JSON."); }
}
if (/<img[^>]*class=["']pi["']/.test(homepage)) errors.push("Homepage prompt cards must not contain preview images.");
if (homepage.includes("/assets/")) errors.push("Homepage still references removed prompt assets.");
const app = fs.readFileSync("app.js", "utf8");
if (/showcase-card|showcase-example|imageSpriteIndex|exampleImages|p\.image/.test(app)) errors.push("Prompt renderer still contains image/showcase code.");
if (!app.includes("navigator.clipboard") || !app.includes('document.execCommand("copy")')) errors.push("Copy Prompt must retain clipboard API and fallback.");
const styles = fs.readFileSync("site.css", "utf8");
if (/showcase-card|showcase-pair|showcase-example|sprite-photo/.test(styles)) errors.push("Unused image showcase styles remain.");
if (!/@media\s*\(max-width:\s*560px\)[\s\S]*?\.grid\s*\{[^}]*repeat\(2,minmax\(0,1fr\)\)/.test(styles)) errors.push("Mobile gallery should use two columns up to 560px.");
if (!/@media\s*\(max-width:\s*359px\)[\s\S]*?\.grid\s*\{[^}]*minmax\(0,1fr\)/.test(styles)) errors.push("Very narrow screens should use one column.");
if (!homepage.includes('id="toast" role="status"')) errors.push("Copy feedback status region is missing.");
if (fs.readFileSync("post-template.html", "utf8").includes("/layout.js")) errors.push("Post template references missing /layout.js.");
if (/<label for="im">Preview image/.test(fs.readFileSync("admin.html", "utf8"))) errors.push("Prompt admin still offers image uploads.");
if (errors.length) {
  console.error("PixPrompts validation failed:");
  for (const error of errors) console.error(" - " + error);
  process.exit(1);
}
console.log("PixPrompts validation passed: " + promptCount + " text-only prompts checked.");
