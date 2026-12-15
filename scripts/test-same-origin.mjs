import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../util.js", import.meta.url), "utf8");
const moduleUrl = "data:text/javascript;base64," + Buffer.from(source).toString("base64");
const { sameOrigin } = await import(moduleUrl);
const makeRequest = (origin, url = "https://pixprompts.com/api/contact") =>
  new Request(url, { method: "POST", headers: origin === null ? {} : { origin } });

assert.equal(sameOrigin(makeRequest("https://pixprompts.com")), true, "Exact same origin should pass.");
assert.equal(sameOrigin(makeRequest("https://evil.example")), false, "Different host should fail.");
assert.equal(sameOrigin(makeRequest("http://pixprompts.com")), false, "Different scheme should fail.");
assert.equal(sameOrigin(makeRequest("https://pixprompts.com:8443")), false, "Different port should fail.");
assert.equal(sameOrigin(makeRequest(null)), false, "Missing Origin must fail closed.");
console.log("Origin validation tests passed.");
