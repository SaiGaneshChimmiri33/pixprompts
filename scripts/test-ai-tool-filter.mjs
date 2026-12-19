import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL("../" + path, import.meta.url), "utf8");
const [homepage, app] = await Promise.all([read("index.html"), read("app.js")]);

assert.match(homepage, /<select id="tool-filter"[^>]*aria-label="Filter prompts by AI tool"/, "Prompt library must expose an accessible AI tool filter.");
assert.ok(homepage.includes('<option value="All">All tools</option>'), "Missing All tools option.");
for (const tool of ["ChatGPT", "Gemini", "Midjourney", "Meta AI"]) {
  assert.ok(homepage.includes('<option value="' + tool + '"'), "Missing AI tool option: " + tool);
}
assert.match(app, /toolFilter\.addEventListener\("change"/, "Changing the tool filter must update the prompt list.");
assert.match(app, /p\.tools === "All tools"/, "Prompts marked for all tools must remain visible for every selected tool.");
assert.match(app, /p\.tools\.split\(","\)\.some/, "Tool filtering must support prompts compatible with multiple AI tools.");
assert.match(app, /selectedTool === "All"/, "The all-tools option must reset the tool filter.");

console.log("AI tool filter checks passed.");

assert.ok(app.includes("function primaryTool("), "Cards must select a matching AI tool shortcut.");
assert.ok(app.includes("function toolUrl("), "AI tool shortcuts must open the matching provider.");
assert.match(app, /alreadyPreservesIdentity/, "Copy must avoid duplicating existing face-preservation instructions.");
for (const category of ["IPL Teams", "Political Parties", "Andhra Pradesh Parties", "Cricket Moments"]) assert.ok(!homepage.includes('data-c="' + category + '"'), "Empty category must not be shown: " + category);
assert.ok(!homepage.includes(">Prompt copied</div>"), "Hero must not imply a copy action happened before interaction.");
assert.ok(!homepage.includes("No automated emails are sent yet"), "Signup must not collect addresses before email delivery is active.");
assert.ok(homepage.includes('mailto:saiganeshchimmiri2003@gmail.com'), "The confirmed public PixPrompts contact email must appear in the footer.");

assert.ok(homepage.includes('id="photo-filter"'), "Prompt library must expose a reference-photo filter.");
assert.ok(app.includes('selectedPhoto === "All" || p.referencePhoto === selectedPhoto'), "Reference-photo filter must apply to prompt metadata.");
assert.match(app, /Array\.isArray\(x\.tags\)/, "Prompt normalization must retain tags.");
assert.match(app, /tagMarkup\(p\)/, "Prompt cards must display searchable prompt tags.");
assert.match(app, /dialog-details/, "Prompt details must expose structured metadata.");
assert.ok(app.includes('(p.tags || []).join(" ")'), "Search must include prompt tags.");
