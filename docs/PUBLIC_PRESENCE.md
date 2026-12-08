# LawBull public presence kit

**Prepared:** 7 December 2026 · **Owner/approver:** Anurag Rai

These steps need LawBull's own logins (Google, GoDaddy, LinkedIn and so on), so the account owner has to do them. All copy below is ready to paste. Use the **same name, website and contact details everywhere**, because search engines cross-check them.

- **Name:** LawBull Financials
- **Website:** https://www.lawbull.in/
- **Phone / email / address:** _to be decided by Anurag. Use the same values on every profile and add them to the site footer._

---

## 1. Google Search Console (do this first)

1. Go to https://search.google.com/search-console and sign in with the LawBull Google account.
2. Add property → **Domain** → `lawbull.in`.
3. Google shows a TXT record (`google-site-verification=...`). In **GoDaddy → DNS → Add record**: Type `TXT`, Name `@`, Value = that text, TTL default. Don't change the NS, SOA, `_domainconnect` or `_dmarc` records.
4. Click **Verify** (DNS can take up to an hour).
5. **Sitemaps** → submit `https://www.lawbull.in/sitemap.xml`.
6. **URL inspection** → request indexing for the homepage, `/services/`, `/tools/` and `/global/foreign-companies-india/`.

## 2. Bing Webmaster Tools + IndexNow

1. Go to https://www.bing.com/webmasters → **Import from Google Search Console** (verifies in one click once step 1 is done).
2. The site carries the IndexNow key that Bing Webmaster Tools issued, at `https://www.lawbull.in/2e88b5fbebae40ad96a667639600e5ab.txt` (added 7 Dec 2026). Use this key so submissions show in Bing Webmaster Tools. The older key file `bd43c32b8a8b79413caf1883bd9d2309.txt` stays in place and still works. After each deploy, new or changed URLs can be pushed to Bing, Yandex and other IndexNow engines instantly:

```bash
curl -X POST https://api.indexnow.org/indexnow -H "Content-Type: application/json" -d '{
  "host": "www.lawbull.in",
  "key": "2e88b5fbebae40ad96a667639600e5ab",
  "keyLocation": "https://www.lawbull.in/2e88b5fbebae40ad96a667639600e5ab.txt",
  "urlList": ["https://www.lawbull.in/services/", "https://www.lawbull.in/tools/"]
}'
```

## 3. Google Business Profile

Useful for searches like "GST registration near me". It needs a real address that Google can verify; you can hide the address and show a service area (India) instead.

- **Business name:** LawBull Financials
- **Category:** pick the closest accurate one, such as *Business management consultant*. Do **not** choose *Law firm* or *Lawyer*: LawBull is an intermediary, not a law firm.
- **Description (750 characters max):**
  > LawBull Financials helps individuals, founders and businesses across India get legal, tax, registration and finance work done. Company and LLP registration, GST registration and returns, income tax return filing, trademark registration, rent agreements, legal notices, e-stamping, bookkeeping and business finance support, plus an India desk for foreign companies and a trade desk for exporters and importers. LawBull organises your requirement and connects you with independent, qualified professionals such as chartered accountants, company secretaries and advocates. LawBull is not a law firm.
- **Services to list:** Company registration · GST registration · ITR filing · Trademark registration · Rent agreement · Legal notice drafting · Bookkeeping and accounting · Services for foreign companies · Import-export compliance
- **Website:** https://www.lawbull.in/ · **Booking/appointment link:** https://www.lawbull.in/#/consult
- Ask the first happy clients for reviews. Don't write or buy reviews.

## 4. LinkedIn company page

- **Name:** LawBull Financials · **URL:** linkedin.com/company/lawbull (or the closest available)
- **Industry:** Business Consulting and Services · **Company size:** 2–10 · **Type:** Privately held
- **Tagline (120 characters max):** Legal, tax, compliance and finance support for founders, SMEs and foreign companies in India.
- **About:**
  > LawBull Financials is an India-focused platform for legal, tax, compliance and finance work.
  >
  > For founders and SMEs in India: company and LLP registration, GST registration and returns, income tax filing, trademark registration, contracts, rent agreements, legal notices and bookkeeping, organised in one place and handled with independent, qualified professionals.
  >
  > For foreign companies: India entry and subsidiary set-up, FDI and RBI filings, outsourced accounting and payroll, transfer pricing and withholding tax, and white-label support for overseas accounting and law firms.
  >
  > For exporters and importers: RoDTEP and drawback claims, Advance Authorisation and EPCG, e-BRC tracking, GST refunds on exports and customs support.
  >
  > LawBull is an intermediary platform, not a law firm. Regulated work is done and signed by chartered accountants, company secretaries and advocates.
  >
  > www.lawbull.in
- **Specialties:** company registration, GST, income tax, trademark, compliance, bookkeeping, FDI, transfer pricing, export incentives, legal documentation

### First four posts (one a week, each linking to a page)

1. **Launch:** "LawBull is live. Registration, tax, compliance and legal paperwork for founders and SMEs, in one place. Start with our free guides: https://www.lawbull.in/services/"
2. **Foreign companies:** "Planning to enter India? Subsidiary, branch or liaison office, FDI reporting, payroll and transfer pricing, explained: https://www.lawbull.in/global/foreign-companies-india/"
3. **Exporters:** "Exporters often leave RoDTEP, drawback and IGST refunds unclaimed. What to track from invoice to e-BRC: https://www.lawbull.in/global/import-export/"
4. **Free tools:** "Free GST, EMI, SIP, FD and RD calculators, each showing its formula: https://www.lawbull.in/tools/"

## 5. Other profiles (same name, logo and bio everywhere)

Reserve one handle across X, Instagram, Facebook and YouTube (for example `lawbullin`; check availability).
**Short bio (160 characters max):** Legal, tax, compliance & finance support for founders, SMEs and foreign companies in India. Not a law firm. lawbull.in

## 6. Directories and listings

| Listing | Why | Notes |
|---|---|---|
| Justdial, Sulekha | Local discovery in India | Same name, phone and category as the Google profile |
| IndiaMART | B2B buyers looking for compliance services | Free listing to start |
| Clutch, GoodFirms | Foreign companies shortlisting outsourcing partners | Needs client references over time |
| Crunchbase | Company credibility and investor visibility | Free profile |
| Startup India (DPIIT) | If LawBull Private Limited is DPIIT-recognised | Also lowers trademark fees |

## 7. Send back to the developer

Once created, send the URLs of the LinkedIn page, social profiles and Google Business Profile, plus the public phone, email and address. They will be added to the site footer and to the `sameAs` field in the Organization structured data, which links the profiles to the website in Google's eyes.
