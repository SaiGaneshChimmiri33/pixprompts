import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL("../" + path, import.meta.url), "utf8");
const [contactApi, subscribeApi, homepage, contactPage, privacy, terms, disclaimer, affiliate, sitemap] =
  await Promise.all([
    read("api-contact.js"), read("api-subscribe.js"), read("index.html"),
    read("contact.html"), read("privacy.html"), read("terms.html"),
    read("disclaimer.html"), read("affiliate-disclosure.html"), read("sitemap.xml")
  ]);

assert.match(contactApi, /sameOrigin\(request\)/, "Contact endpoint must validate request origin.");
assert.match(contactApi, /rateLimit\(request/, "Contact endpoint must retain rate limiting.");
assert.match(subscribeApi, /sameOrigin\(request\)/, "Newsletter endpoint must validate request origin.");
assert.match(subscribeApi, /f\.consent\s*!==\s*"yes"/, "Newsletter endpoint must enforce explicit consent.");
assert.match(subscribeApi, /rateLimit\(request/, "Newsletter endpoint must retain rate limiting.");
assert.match(homepage, /name="consent"\s+value="yes"\s+required/, "Homepage must show a required, unchecked consent checkbox.");
assert.doesNotMatch(homepage, /Unsubscribe anytime|every week/i, "Signup copy must not promise unavailable email behavior.");
assert.match(privacy, /up to 180 days/i, "Privacy policy must disclose contact message retention.");
assert.match(privacy, /no automated newsletter emails are sent/i, "Privacy policy must disclose current email behavior.");
assert.match(privacy, /request deletion/i, "Privacy policy must explain deletion requests.");
for (const [name, page] of Object.entries({contact:contactPage,privacy,terms,disclaimer,affiliate})) {
  assert.doesNotMatch(page, /adsbygoogle\.js/, "AdSense loader must not appear on " + name + " page.");
}
assert.match(sitemap, /<urlset/, "Sitemap URL set is missing.");
assert.match(sitemap, /<loc>https:\/\/pixprompts\.com\/contact<\/loc><lastmod>2026-12-15/, "Contact sitemap date must match the page update.");
assert.match(sitemap, /<loc>https:\/\/pixprompts\.com\/privacy<\/loc><lastmod>2026-12-15/, "Privacy sitemap date must match the page update.");
console.log("PixPrompts form, consent, privacy and sitemap checks passed.");
