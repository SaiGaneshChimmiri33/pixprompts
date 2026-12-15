import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../app.js", import.meta.url), "utf8");
assert.match(source, /var searchTimer;/, "Search should keep one debounce timer");
assert.match(
  source,
  /input\.addEventListener\("input", function \(e\) \{\s*q = e\.target\.value\.trim\(\)\.toLowerCase\(\);\s*clearTimeout\(searchTimer\);\s*searchTimer = setTimeout\(render, 120\);\s*\}\);/,
  "Typing should debounce the full prompt-card render by 120ms"
);
console.log("Prompt search debounce check passed.");
