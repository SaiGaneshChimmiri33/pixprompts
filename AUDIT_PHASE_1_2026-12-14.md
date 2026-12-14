# PixPrompts Phase 1 Audit Report
Date: 2026-12-14
Repository: SaiGaneshChimmiri33/pixprompts
Audited ref: main @ dee0af04ada15c9002bdfb0b7c462b9a572ff66a
Audit branch: audit/phase-1-review-2026-12-14

## Scope and limitations
Reviewed the recursive repository tree and the homepage, prompt data, frontend JavaScript/CSS, Cloudflare Worker and API handlers, shared utilities, headers, robots.txt, sitemap.xml, ads.txt, admin pages, and policy pages. The live domain could not be retrieved by the available browser/fetch environment in this audit session. No real-browser, production network, Lighthouse, Cloudflare deployment, KV, or AdSense account tests were possible. Findings below distinguish source inspection from runtime verification.

## Architecture observed
- Static HTML/CSS/vanilla JavaScript frontend.
- Cloudflare Worker entry point in worker.js, static assets, and serverless API modules.
- JSON prompt data in prompts.json (16 records) and prompts-extra.json (47 records).
- KV namespace binding PIXPROMPTS and ADMIN_PASSWORD secret expected by server code.
- Admin and blog-admin screens; blog posts are rendered server-side.
- No package.json, automated test suite, build script, or .github/workflows directory was present in the inspected tree.

## Prioritized findings

### High
1. **42 standard prompt cards have no assigned image.** In the homepage seed, 5 of 16 records have neither image nor imageSpriteIndex. In prompts-extra.json, 37 of 47 non-showcase records have neither. Six showcase cards have two sprite coordinates each, and the remaining 15 standard records use sprite indices. This explains why many cards render as gradient placeholders. The 4 standalone generated demo photos in assets/ are not referenced by prompt data. The 12 separate male/female portrait crops are present in assets/ but are not assigned directly to the standard prompt records.
2. **Static no-JavaScript fallback contains 16 stale /img/*.jpg references.** The current repository tree has no /img directory. app.js replaces the initial grid after JavaScript executes, so this is specifically a fallback/initial markup problem; it should not be confused with the runtime data mapping issue in finding 1.
3. **Public contact and newsletter endpoints have no explicit rate limit.** api-contact.js and api-subscribe.js validate basic fields and use a honeypot, but do not limit repeated submissions. Contact messages are stored for 180 days; newsletter addresses have no expiry configured. Recommend abuse controls and a documented retention/deletion approach before scaling.
4. **Dynamic blog posts request a missing script.** post-template.html loads `/layout.js`, but no `layout.js` exists in the current repository tree. This produces a failed asset request on server-rendered blog posts. The template also uses `/site.css?v=5`, while the homepage uses `?v=6` and blog index uses `?v=3`; review cache-busting versions to avoid stale, inconsistent CSS.
5. **Ad consent needs a regional compliance review.** The homepage loads the AdSense library, and ads.txt contains a publisher record. site.js consent controls GA4 analytics only. privacy.html itself notes that this banner is not a substitute for a Google-certified CMP where Google requires one (EEA, UK, Switzerland). Confirm AdSense Privacy & messaging/CMP configuration for the actual audience before serving personalized ads in those regions. Source presence does not prove AdSense approval or serving status.

### Medium
6. **Security headers are incomplete.** _headers includes nosniff, SAMEORIGIN, Referrer-Policy, and a restrictive Permissions-Policy, but no Content-Security-Policy or Strict-Transport-Security. Any CSP should be introduced only after inventorying inline scripts/styles and required Google/AdSense endpoints; test in report-only mode first.
7. **No automated QA/build pipeline is visible.** No package manifest, test scripts, lint config, or GitHub Actions workflow appeared in the repository tree. Add lightweight validation for JSON, HTML references, JavaScript syntax, prompt/image consistency, and deployment smoke tests.
8. **Sitemap freshness should be reviewed.** Most static sitemap entries use 2026-11-28 and one uses 2026-12-12. Refresh lastmod only when the corresponding page content actually changes; do not update dates mechanically.

### Positive controls observed
- robots.txt points to sitemap.xml and disallows admin routes.
- _headers marks admin routes noindex and no-store.
- Admin password is held in sessionStorage in the admin UI, not embedded in the repository source; server checks ADMIN_PASSWORD and uses a per-IP failed-auth counter in KV.
- Prompt and post API handlers sanitize/limit several input fields; blog-render.js escapes content and restricts link schemes.
- Image upload checks file signatures and caps upload size.
- About, Contact, Privacy, Terms, Disclaimer, and affiliate disclosure pages exist.
- Homepage has title, description, canonical URL, Open Graph metadata, Twitter card, and WebSite/FAQ structured data.
- AdSense loader and ads.txt publisher record are present in source and appear consistent; live verification was unavailable.

## Phase 2 implementation update (branch only)
- Added direct /assets image references and descriptive alt text to suitable portrait, couple, festival, professional, cinematic and art-style prompt cards using existing ZIP-derived Indian model assets.
- The six paired showcase cards now reference 12 individual male/female image files rather than sprite coordinates.
- Updated homepage seed and no-JavaScript fallback markup, including removal of stale /img/ references.
- Updated gallery rendering to use individual showcase image files and preserve static image defaults when saved API/KV prompt records omit image data.
- Updated prompt API validation to accept safe /assets/ paths and paired-image src values.
- Added best-effort hashed-IP KV rate limiting: contact form 5 submissions per 15 minutes; newsletter 3 per hour. This is an abuse-reduction layer, not an atomic rate limiter.
- Removed the non-existent /layout.js request from the server-rendered post template.
- No deployment, production KV data changes, DNS changes, publisher-ID changes, or AdSense configuration changes were made.

## Phase 3 validation
- GitHub Actions workflow `Validate PixPrompts` completed successfully on the repair branch (run ID 49215497904).
- Validation script checked both prompt JSON collections, required prompt fields, safe local asset paths, existence of referenced image files, alt text, showcase example counts, homepage seed JSON, stale /img references, and the missing /layout.js reference.
- JavaScript syntax checks completed successfully for repository root JavaScript files.
- Separate repository-tree check confirmed all 32 prompt/gallery image references resolve to existing assets (18 unique asset paths).
- These checks do not replace live-browser testing, Lighthouse/Core Web Vitals measurement, production KV verification, or AdSense review.

## Recommended repair order
1. Fix prompt-to-image mapping first: use only relevant available assets, give each applicable card a correct alt label, preserve separate male/female portraits for showcase cards, and keep gradient placeholders only where the pack has no suitable image (e.g. food, pet, product, political/team-specific imagery).
2. Remove/replace stale /img references in the homepage fallback markup and confirm no other missing local asset paths.
3. Remove the missing `/layout.js` request or restore the intended file after confirming its original purpose; align CSS cache versions after visual testing.
4. Add basic anti-abuse/rate-limiting to contact and newsletter endpoints, plus a clear retention/deletion policy for newsletter data.
5. Review AdSense Privacy & messaging/CMP requirements for visitor regions; do not alter the publisher record or add ad code without the owner's actual account configuration.
6. Introduce security-header hardening cautiously, then add automated static checks and deployment smoke tests.
7. Refresh sitemap lastmod only for pages actually changed.

## Not verified
- Live production rendering, broken links at runtime, browser console/network errors, mobile overflow, Core Web Vitals, API/KV bindings, deployment logs, AdSense approval, real ad delivery, Search Console indexing, and actual security posture of Cloudflare account settings.


## Phase 4 — consent ordering and mobile gallery
- Added synchronous Google Consent Mode defaults to all 19 static HTML/template files that load the AdSense script. Defaults are now established in the document head before the asynchronous AdSense tag is encountered. The defaults remain denied for ad storage, ad user data, ad personalization, and analytics; this change does not grant ad consent or turn on personalized advertising.
- Kept the existing publisher ID unchanged. The existing ads.txt record and homepage AdSense client ID use the same publisher number; this validates repository consistency only, not account ownership or AdSense approval.
- Updated the mobile gallery to retain two columns down to 360px, with a single-column fallback below 360px.
- Fixed the validation script so all accumulated checks are evaluated before exit. It now verifies consent-default ordering on every root HTML file containing the AdSense tag, ads.txt/client-ID consistency, mobile grid rules, prompt JSON, local image references, alt text, and copy fallback code.
- The ZIP README explicitly says it contains 12 small existing sprite crops and four new demo portraits, not a unique image for each prompt. Therefore, the 35 additional cards without suitable source images remain without fabricated or unrelated photos.
- Google documentation says a Google-certified TCF CMP is required for personalized ads to users in the EEA, UK and Switzerland. The current site banner only manages analytics consent; any CMP setup for advertising must be configured through AdSense Privacy & messaging or another certified CMP based on actual visitor regions.
- Live site inspection and real Android/browser testing remain outstanding because the public site could not be fetched in this environment. No deployment or AdSense account settings were changed.
