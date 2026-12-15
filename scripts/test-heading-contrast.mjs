import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const css = await readFile(new URL("../site.css", import.meta.url), "utf8");
const blog = await readFile(new URL("../blog.html", import.meta.url), "utf8");

assert.match(css, /\.hero h1 em\s*\{color:var\(--orange-text\);/);
assert.match(css, /\.h2 em\s*\{color:var\(--orange-text\);/);
assert.match(blog, /<h1>Ideas and tips for <span style="color:var\(--orange-text\)">/);

function luminance(hex) {
  const channels = hex.match(/[0-9a-f]{2}/gi).map(v => parseInt(v, 16) / 255);
  const linear = channels.map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}
const ratio = (a, b) => {
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (values[0] + 0.05) / (values[1] + 0.05);
};
assert.ok(ratio("#B63D16", "#F6F3EE") >= 4.5, "Heading accent must meet WCAG AA for normal text");
console.log("Heading contrast check passed.");
