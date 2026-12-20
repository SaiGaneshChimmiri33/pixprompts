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
assert.doesNotMatch(homepage, /action="\/api\/subscribe"|name="email"[^>]*type="email"/i, "Homepage must not collect newsletter signups until automated delivery is active.");
assert.doesNotMatch(homepage, /Unsubscribe anytime|every week/i, "Signup copy must not promise unavailable email behavior.");
assert.match(privacy, /up to 180 days/i, "Privacy policy must disclose contact message retention.");
assert.match(privacy, /do not currently offer email newsletter signup/i, "Privacy policy must accurately state that newsletter signup is inactive.");
assert.match(privacy, /personal-data requests/i, "Privacy policy must explain how users can make personal-data requests.");
for (const [name, page] of Object.entries({contact:contactPage,privacy,terms,disclaimer,affiliate})) {
  assert.doesNotMatch(page, /adsbygoogle\.js/, "AdSense loader must not appear on " + name + " page.");
}
assert.match(sitemap, /<urlset/, "Sitemap URL set is missing.");
const sitemapDate = (page, label) => {
  const match = page.match(/"dateModified":"(\d{4}-\d{2}-\d{2})"/);
  assert.ok(match, label + " page must declare dateModified.");
  return match[1];
};
const assertSitemapDate = (path, page, label) => {
  const date = sitemapDate(page, label);
  assert.match(
    sitemap,
    new RegExp("<loc>https://pixprompts\\.com/" + path + "</loc><lastmod>" + date + "</lastmod>"),
    label + " sitemap date must match the page dateModified."
  );
};
assertSitemapDate("contact", contactPage, "Contact");
assertSitemapDate("privacy", privacy, "Privacy");
console.log("PixPrompts form, consent, privacy and sitemap checks passed.");
