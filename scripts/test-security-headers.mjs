import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("../security-headers.js", import.meta.url), "utf8");
const moduleUrl = "data:text/javascript;base64," + Buffer.from(source).toString("base64");
const { withTransportSecurity } = await import(moduleUrl);

const original = new Response("ok", { status: 201, headers: { "content-type": "text/plain", "x-test": "preserved" } });
const secure = withTransportSecurity(original, new Request("https://pixprompts.com/"));
assert.equal(secure.headers.get("strict-transport-security"), "max-age=31536000");
assert.equal(secure.headers.get("content-type"), "text/plain");
assert.equal(secure.headers.get("x-test"), "preserved");
assert.equal(secure.status, 201);
assert.equal(await secure.text(), "ok");

const plain = new Response("ok");
const http = withTransportSecurity(plain, new Request("http://pixprompts.com/"));
assert.equal(http.headers.has("strict-transport-security"), false, "HSTS must only be sent over HTTPS");
assert.equal(http, plain, "HTTP responses should be returned unchanged");

console.log("HTTPS transport security header tests passed.");
