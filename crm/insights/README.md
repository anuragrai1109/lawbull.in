# LawBull Business Insights / unified dashboard

Management dashboard route: `/crm/insights/` (after deployment).

## Architecture
- **Supabase** is the canonical operational store for LawBull leads, quotations, invoices, employee activity, call-event metadata, sales targets and first-party landing-page events.
- **Odoo CRM** is a secondary source to consolidate after its instance URL, API access and field mapping are confirmed. Do not duplicate leads: map source IDs and use idempotent upserts.
- **Calling provider** is intentionally provider-neutral. Select a vendor only after LawBull chooses one; ingest call events via a server-side webhook/Edge Function. Store metadata and last four phone digits only; do not persist recordings or full phone numbers in this reporting schema.
- **GA4 / Search Console / Bing Webmaster** remain separate measurement sources. Connect OAuth/service credentials server-side and sync daily aggregates; do not fabricate rankings, clicks, impressions or sessions.
- **Vercel** hosts the UI; **GitHub** tracks changes and SEO work.

## Deploy / setup
1. Merge the dashboard pull request after review and confirm Vercel deploys the intended commit.
2. In Supabase SQL Editor, run `supabase/bi-dashboard.sql` **after** `supabase/schema.sql` and `crm/crm.sql`.
3. Visit `/crm/insights/` and sign in using an existing CRM account with `owner`, `staff` or `sales` role.
4. Verify RLS with separate owner, staff and sales test accounts. Do not expose service-role keys in browser code.
5. Configure Google Analytics 4 and Search Console connections using server-side credentials; verify property ownership and account scopes.
6. Choose a calling provider, then implement a signed webhook/Edge Function that maps provider events to `crm_call_events`.
7. Connect Odoo only after confirming the Odoo URL/version, API availability, model fields and duplicate-resolution rules. Prefer Odoo as source-of-origin for records that already live there, and keep stable external IDs.
8. Confirm privacy notice, retention period and employee monitoring policy before importing call metadata.

## Tables introduced
- `crm_call_events`: call direction, status, duration, provider reference, assigned employee and optional CRM lead.
- `crm_lead_touches`: follow-up activity.
- `crm_sales_targets`: employee-period targets.
- `website_events`: privacy-minimised first-party conversion events.
- `bi_integrations`: connection status only; never store credentials here.

## Data semantics
- Revenue KPI is invoices with status `Paid`, not quotations or pipeline estimates.
- Pipeline value is unweighted value of non-Won/non-Lost leads.
- Organic leads are currently approximated only from source labels matching website/organic/google; connect attribution before treating as a marketing KPI.
- First-party page views are shown separately from GA4. Missing integrations display as not connected.


## Website analytics
- The root application records route visits in the legacy `page_views` table.
- The service landing pages load `/assets/js/lawbull-bi.js`, which records page views, CTA clicks, form submissions, phone/WhatsApp clicks and UTM source/medium/campaign.
- The tracker stores a random session UUID, path/title, referrer hostname and UTM values only. It does not collect form contents, full phone numbers, IP addresses or recordings.
- Dashboard page-view KPIs use the new `website_events` table; legacy `page_views` are shown separately to avoid double counting.

## Google analytics and SEO connections
An OpenSEO project has been created for LawBull:
- Project: https://app.openseo.so/p/3fa667e2-f9ce-4c7f-aa8f-e5845ad3ba5b
- Search Console connection page: https://app.openseo.so/p/3fa667e2-f9ce-4c7f-aa8f-e5845ad3ba5b/search-performance
- Google account connected and verified on 10 December 2026: `lawbull1109@gmail.com`. Search Console property: `sc-domain:lawbull.in`. GA4 property: `properties/567783701` (measurement ID `G-PP43L664V9`). These connections are confirmed in OpenSEO; they are separate from the Google Business Profile account (`lawbull23@gmail.com`).
- Live GA4 and Search Console reporting is available in the LawBull OpenSEO project. The current Insights application links to those reports; it does **not** yet ingest Google data into Supabase or display native GA4/GSC KPI cards. Do not describe the external connection as a completed in-app API integration.
- Latest verified GA4 observation (12 Nov–9 Dec 2026): 23 total sessions, including 9 Organic Search sessions, 2 organic active users, and 9 engaged organic sessions; 0 key events/transactions/revenue recorded in that period. GA4 measurement health reported one web stream, enhanced measurement enabled and no measurement-health issues.
- Search Console query reports returned no query rows for the checked 28-day and 3-month windows. This is **not** evidence of zero clicks or impressions; report the query data as unavailable/empty until verified through a property-level total report.
- OpenSEO reporting is not silently copied into Supabase. To implement native in-app Google API sync, first configure a server-side OAuth integration with least-privilege scopes and secure refresh-token storage; no GA4/GSC OAuth credentials are currently configured in the LawBull Vercel project.

## Calling provider-neutral webhook
The Edge Function `supabase/functions/call-events/index.ts` accepts a canonical, HMAC-signed call event. No calling vendor is selected yet.

Deploy after the BI SQL migration:
```sh
supabase functions deploy call-events --no-verify-jwt
supabase secrets set CALL_WEBHOOK_SECRET='use-a-long-random-secret'
```
Supabase supplies `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to deployed Edge Functions. Keep the webhook secret and service-role key server-side only. Do not commit them or paste them into ChatGPT.

Canonical JSON body:
```json
{
  "provider": "vendor-name",
  "external_call_id": "unique-vendor-call-id",
  "employee_id": "existing-lawbull-profile-uuid",
  "lead_id": "optional-crm-lead-uuid",
  "direction": "outbound",
  "call_status": "completed",
  "disposition": "Interested",
  "phone_last4": "1234",
  "duration_seconds": 95,
  "started_at": "2026-12-04T09:30:00Z",
  "notes": "Optional short operational note"
}
```
Sign the exact raw request body with HMAC-SHA256 using `CALL_WEBHOOK_SECRET` and send the lowercase hex digest in `X-LawBull-Signature: sha256=<hex>`. Upserts on provider + external call ID make retries idempotent. Each provider will need a small adapter to map its webhook payload to this contract; do not configure a provider until selected.

## Remaining activation steps
1. Apply `supabase/bi-dashboard.sql` in the LawBull Supabase SQL Editor after the existing site and CRM migrations. This has not been executed from this workspace.
2. Deploy the Edge Function and set its secret using the Supabase CLI.
3. Connect Google Search Console and GA4 in the OpenSEO project, then verify the correct properties.
4. Test event ingestion and RLS with owner, staff and sales accounts.
5. Once Odoo is ready, map its external record IDs and reconcile duplicates before enabling its sync.


## Deployment and verification status (2026-12-04)
- The current production aliases `lawbull.in` and `www.lawbull.in` still point to Vercel deployment `dpl_CMFJg7VxpH2c2FKY9Z4nJAXDMKmc`, built from an older `main` commit. The new dashboard branch is not production.
- A new Vercel deployment request was rejected by the account's daily deployment limit (HTTP 402; retry after 24 hours). Do not treat the branch preview from the first commit as the latest branch state.
- OpenSEO's first crawl completed but fetched only one page. Its homepage findings conflict with the current GitHub source metadata/markup, so verify the actual deployed HTML after the next successful deployment before changing SEO markup.
- The BI SQL migration has not been executed against Supabase from this workspace. Until it is applied, the new dashboard tables and website-event insert endpoint will not populate successfully.

## Web activity tab (Vercel Web Analytics) — 2026-12-10
- `insights.lawbull.in/#web` shows lawbull.in traffic from Vercel Web Analytics: unique visitors, page views, a daily chart, top pages, referrers, countries, devices, browsers, operating systems and UTM sources for 7, 30 or 90 days. The Overview tab shows a four-figure summary.
- Data comes from the serverless function `api/web-activity.js`. It accepts only a signed-in Supabase session that passes the same `get_management_insights()` permission check as the dashboard, then calls `GET https://api.vercel.com/v1/query/web-analytics/visits/aggregate` server-side. Results are cached per instance for five minutes.
- **Activation:** create a Vercel access token scoped to the `anuragrai1109's projects` team and add it to the `lawbull.in` Vercel project as the environment variable `VERCEL_ANALYTICS_TOKEN` (Production), then redeploy. Until then the tab shows a "Connect website analytics" notice. Never commit the token or put it in browser code.
- Optional overrides: `VERCEL_ANALYTICS_PROJECT_ID`, `VERCEL_ANALYTICS_TEAM_ID`.
- First-party Supabase events (`website_events`, `page_views`), enquiries and website leads stay under **Website leads**; GA4 and Search Console stay under **SEO**.

## 2026-12-10 blank-page fix
- A missing `)` at the end of the Website section made the whole dashboard script fail to parse, so the page stuck at "Loading secure sign-in…" with no login form or dashboard. Fixed.
- The Supabase browser library is now self-hosted at `/assets/vendor/supabase-js-2.120.0.js` (from the npm package, MIT licence) and the CDNs are fallbacks only.
- The custom domain `insights.lawbull.in` was manually pinned to deployment `dpl_HrETfjfPDwWWhmAXy3pafkcXfbp8` (commit `9e77ba9`) and does not follow new production deployments. After this change is merged and deployed, point the alias at the new production deployment (Vercel → lawbull.in → Domains, or `vercel alias set <deployment-url> insights.lawbull.in`).
- Without `VERCEL_ANALYTICS_TOKEN`, the Web activity tab falls back to LawBull's own `website_events` page views from the dashboard feed. That covers sessions, page views, the daily chart, top pages, referrers and UTM sources. Countries, devices, browsers and OS need the Vercel token.


## Bing Webmaster Tools reporting — 2026-12-10
- Insights now includes a server-side Bing Webmaster JSON/REST reporting endpoint at `/api/bing-webmaster`.
- It uses the signed-in user's Supabase management permission check and keeps the Bing API key on the server. The browser never receives the key.
- The endpoint discovers the verified `lawbull.in` property using `GetUserSites`, then requests `GetRankAndTrafficStats`, `GetQueryStats`, `GetPageStats` and `GetCrawlStats`. The dashboard displays Bing-reported clicks, impressions, CTR, top queries and pages; missing reports are marked as partial rather than fabricated.
- **Activation:** In Bing Webmaster Tools, open Settings → API Access and generate an API key. Add it to the `lawbull.in` Vercel project as `BING_WEBMASTER_API_KEY` for Production, then redeploy. The property must be verified in that Bing account. The dashboard reports setup required until the key is configured.
- Uses the JSON/REST protocol. Microsoft announced SOAP and POX endpoint retirement effective 31 August 2026; do not use those legacy endpoints.
- Never commit the API key or paste it into the dashboard/browser.


## Native Google Analytics 4 + Search Console API — 2026-12-10
- Added server-side OAuth endpoints: `POST /api/google-seo-oauth?action=start`, Google callback `GET /api/google-seo-oauth?action=callback`, and `GET /api/google-seo-report`.
- Reporting scopes are read-only: `analytics.readonly` and `webmasters.readonly`. GA4 property is `567783701`; Search Console property is `sc-domain:lawbull.in`.
- Google refresh tokens are encrypted using AES-256-GCM before storage. The database tables have RLS enabled, no client-role grants, and only restricted RPCs executable by `service_role`. The browser never receives the refresh token or client secret.
- Apply `supabase/google-seo-oauth.sql` to the website/CRM Supabase project before enabling the endpoints.
- Required **server-only** Vercel Production environment variables: `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_OAUTH_REDIRECT_URI`, `GOOGLE_TOKEN_ENCRYPTION_KEY` (32-byte base64 or 64-character hex), and `SUPABASE_SERVICE_ROLE_KEY` (or a Supabase secret key supported by PostgREST). Do not expose any of these with a `NEXT_PUBLIC_` prefix or commit their values.
- Set Google OAuth redirect URI exactly to `https://lawbull.in/api/google-seo-oauth?action=callback`; add the same URI in Google Cloud OAuth client settings. Enable Google Analytics Data API and Search Console API in the Google Cloud project. The consenting Google account must have GA4 Viewer access and Search Console access for `lawbull.in`.
- OAuth activation is not complete until the client credentials and encryption key are configured in Vercel and the account owner completes consent. The endpoints return an explicit setup-required state until then.
- The report endpoint distinguishes unavailable/empty Search Console query rows from zero clicks or impressions. The GA4 and GSC API calls are independently surfaced so one unavailable API does not erase the other.
