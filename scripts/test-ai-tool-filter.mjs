import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL("../" + path, import.meta.url), "utf8");
const [homepage, app] = await Promise.all([read("index.html"), read("app.js")]);

assert.match(homepage, /<select id="tool-filter"[^>]*aria-label="Filter prompts by AI tool"/, "Prompt library must expose an accessible AI tool filter.");
assert.ok(homepage.includes('<option value="All">All tools</option>'), "Missing All tools option.");
for (const tool of ["ChatGPT", "Gemini", "Midjourney"]) {
  assert.ok(homepage.includes('<option value="' + tool + '"'), "Missing AI tool option: " + tool);
}
assert.match(app, /toolFilter\.addEventListener\("change"/, "Changing the tool filter must update the prompt list.");
assert.match(app, /p\.tools === "All tools"/, "Prompts marked for all tools must remain visible for every selected tool.");
assert.match(app, /p\.tools\.split\(","\)\.some/, "Tool filtering must support prompts compatible with multiple AI tools.");
assert.match(app, /selectedTool === "All"/, "The all-tools option must reset the tool filter.");

console.log("AI tool filter checks passed.");
