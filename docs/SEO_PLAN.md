# LawBull SEO plan (lawbull.in)

**Started:** 5 December 2026 · **Owner/approver:** Anurag Rai

## Audit snapshot (5 Dec 2026)

Already in place: unique titles, meta descriptions and canonicals on the homepage and 8 service pages; Organization, WebSite, Service and FAQPage structured data; `robots.txt` allowing all crawlers; `sitemap.xml`; `llms.txt` for AI search engines.

| Issue | Impact | Status |
|---|---|---|
| Global, foreign-company, import-export and calculator sections only exist as `#/` hash routes, which Google does not index as separate pages | High: the highest-value B2B pages can't rank | **Fixed in this PR** for 4 pages (see below). Long term: move the SPA to path-based routes |
| No `og:image` / logo in structured data | Medium: plain link previews on WhatsApp, LinkedIn and X; no logo in Google knowledge panel | **Fixed** |
| No BreadcrumbList schema | Low–medium | **Fixed** on all service and new pages |
| Sitemap has no `lastmod` | Low | **Fixed** |
| Homepage meta description 208 characters (cut off in results) | Low | **Fixed** (149) |
| Service pages are thin (~390 words each) | High | **Phase 2:** 7 pages expanded to 530–620 words with process steps, checklists and 2 more FAQs each (legal-document-drafting left to PR #6). Next: take them to 900+ words |
| No phone, email or address anywhere on the site | High for trust and local SEO | **Needs Anurag**: decide the public contact details |
| `sameAs` is empty (no social profiles linked) | Medium | **Needs Anurag**: LinkedIn company page and other official profiles |
| Blog has no live posts; income-tax transition draft is unpublished | High for traffic | **Needs Anurag**: approve `content/drafts/2026-12-04-income-tax-transition.md` |
| Google Search Console not verified (no evidence in repo) | High: no index or ranking data | **Needs Anurag**: add a DNS TXT record at GoDaddy, or share the verification meta tag |

## New indexable pages in this PR

- `/global/foreign-companies-india/`: India entry, FDI/RBI, accounting, transfer pricing, withholding tax
- `/global/import-export/`: RoDTEP/drawback, Advance Authorisation/EPCG, e-BRC, GST refunds, customs
- `/tools/gst-calculator/`: working calculator with the CGST/SGST/IGST split
- `/tools/emi-calculator/`: working loan EMI calculator

All are linked from the homepage, every service page and the sitemap, and the hash-route pages stay as they are.

## Roadmap

**Weeks 1–2:** Search Console and Bing Webmaster verification; submit sitemap; Google Business Profile (if there is a public address); add contact details; publish the approved tax article.
**Phase 2 (7 Dec 2026, done in PR):** standalone pages for company registration, GST registration, trademark registration, ITR filing and rent agreements; legal notice format guide; SIP, FD and RD calculators; `/services/` and `/tools/` hub pages; IndexNow key; public presence kit in `docs/PUBLIC_PRESENCE.md`.
**Phase 3 (7 Dec 2026, PR #30):** Udyam, IEC, FSSAI (2026 limits), partnership deed, affidavit and will pages; brand images moved to `/assets/brand/` because robots.txt now blocks `/crm/`.
**Weeks 3–6 (remaining):** Take the service pages to 900+ words; once live, ping IndexNow with all sitemap URLs; add contact details and `sameAs` links once the profiles exist; move the SPA from `#/` to path-based routes.
**Months 2–3:** 2 articles a week aimed at founder, SME and exporter questions; a country-specific foreign-company page (USA, UK, UAE, Singapore) once the India desk page gets impressions; listings in startup and legal directories; LinkedIn content linking to the pages.
**Ongoing:** monthly Search Console review (queries, CTR, pages not indexed); refresh tax and GST pages when rules change.

## Rules for content

Keep the existing compliance tone: LawBull is an intermediary, not a law firm; no guaranteed outcomes or rankings; rates and scheme details must be checked against official notifications before publishing; prices stay marked as draft until approved.
