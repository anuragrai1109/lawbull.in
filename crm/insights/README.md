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
