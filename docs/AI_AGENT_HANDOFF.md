# LawBull AI agent handoff — 8 December 2026

This file is the shared operating brief for Claude Code, Codex, GitHub Copilot, ChatGPT-assisted coding, and other repository agents. Read it at the start of each session and refresh it from GitHub before acting. GitHub is the source of truth; this file is a working status snapshot, not permission to bypass repository governance.

## Production architecture and current state

- Public website: https://www.lawbull.in (static website repository: `anuragrai1109/lawbull.in`).
- Public-site alias status: `www.lawbull.in` and apex `lawbull.in` currently map to deployment `dpl_CiYiBYUrJbTBAsW4CiArUjMmPRde` (main commit `cc26f7c`, GA4 consent implementation). Latest mainline production deployment `dpl_DCh3dGjZnMiyLFqKV645FgA3SWb1` (commit `a0d4ea8`) is READY but has no custom-domain alias. It includes PR #35 statutory/tax content that still needs CA/advocate review; do not promote it to the public domain before that review.
- Staff CRM/ERP frontend: https://erp.lawbull.in (repository: `anuragrai1109/lawbull-financials`).
- ERP API: https://api-erp.lawbull.in.
- Active production Supabase project: `tsyqqzakgpnpjjtaeajq` (project name: LawBull; region ap-south-1). The live ERP API is connected to this project.
- Separate project `trmyghyompbjppcsjnsh` (LawBull ERP) is NOT the target for new work. **Do not restore, delete, migrate or redirect the separate Supabase project `trmyghyompbjppcsjnsh`. If an unintended restore completes, pause it promptly to return it to INACTIVE; never connect it to production.** An earlier restore request was interrupted; check its actual state and keep it inactive. Never change production connection strings to point to it.
- Latest verified ERP frontend and backend production deployments are READY on main commit `20f037bed129c98373c233024d20d3230c8ed9e5`. Frontend deployment `dpl_89WrJPQ7hwKkPbpCcM1DYeAwfoqS`; backend deployment `dpl_8dg582CLVTN8nctvoPdVmwWv6LDj`.
- Vercel deployment quota was previously blocking deployments. It now appears available: both frontend and backend have fresh READY production deployments. Do not claim a quota number; verify with an actual deployment when required.
- Custom domains `erp.lawbull.in` and `api-erp.lawbull.in` are currently aliased to mainline production, but Vercel domain records still contain Git branch pin `feature/lawbull-erp19-supabase-build`. This is a known configuration hazard. Do not push to that obsolete branch. Clear the domain Git Branch setting in Vercel Dashboard (Project → Settings → Domains) and confirm it is production/unpinned.

## Work already completed — do not duplicate

- ERP CRM growth automation PR #37 merged; migration applied to active production Supabase; lead notification/outbox and follow-up cron objects verified. Hook smoke test returned HTTP 200. Email delivery remains blocked by missing provider configuration.
- ERP Management Control Centre PR #38 merged; migration applied; management access is read-only. Do not assign staff to management until HR/payroll visibility is reviewed.
- ERP RLS is enabled on all 62/62 `erp` tables and 16/16 `public` tables in active project `tsyqq...`. Continue testing policy behavior, not just RLS flags.
- Old ERP PR #29 and website PR #6 were closed as superseded. Do not revive stale feature branches or merge code that predates main.
- Website analytics base implementation is on main (GA4 `G-PP43L664V9`, GTM `GTM-NLFX6K4H`); do not reintroduce duplicate/obsolete inline GA loaders.
- Homepage redirect sends the public homepage to the original staff ERP while preserving customer hash-login routes.

## Priority queue — work in this order

### P0 — production reliability and CRM
1. Run real authenticated owner sign-in and verify `/api/v1/me`, organization membership, CRM leads, permissions and owner dashboard in a browser. Do not use an account/password unless explicitly supplied for this test; never log credentials.
2. Complete customer login/password recovery and ensure website enquiry/customer signup creates exactly one CRM lead. Distinguish staff ERP authentication from public customer authentication.
3. Run end-to-end website enquiry → lead → assignment → follow-up → quote → invoice → payment-record QA, including duplicate submission, retries and role boundaries. Do not create fake production records; use approved test tenant/data or staging.
4. Run two-organization tenant-isolation tests and role tests for owner/admin/management/staff/sales/customer, including storage, views, RPCs and realtime channels.
5. Document backup/restore and rollback procedures; run a non-production restore drill before claiming recoverability.
6. Clear the Vercel domain Git branch pins and verify the two custom domains remain on production mainline.

### P1 — integrations and feature completeness
1. Configure a verified transactional email provider (`RESEND_API_KEY` or approved alternative and verified `MAIL_FROM`) before enabling queued email delivery.
2. Select and configure SMS/WhatsApp provider and India DLT-compliant sender/templates before enabling mobile OTP or messaging.
3. Integrate payment gateway, e-Stamp/e-Sign, challan and calling vendor only after business selects providers and supplies sandbox/production credentials.
4. Build remaining ERP modules in dependency order. Current API inventory reports 20 implemented modules of 50; 30 are planned. Do not mark planned modules complete based only on navigation/UI stubs.
5. Management role currently inherits auditor read permissions including HR/payroll; review and narrow sensitive-data access before assigning users.

### P1 — website SEO, conversion and trust
1. Review open website PRs #35 and #43 for legal/tax accuracy. They require CA/advocate review and confirmation of Terms of Service/company particulars; do not merge statutory claims without that review.
2. PR #37 contains useful trust/copy cleanup but overlaps the newer analytics implementation. Rebase/split it and preserve the mainline consent-gated analytics/event implementation; do not merge its obsolete GA loader.
3. PR #34 customer email/mobile OTP is blocked on production email template and SMS provider/DLT setup; do not enable mobile OTP prematurely.
4. PR #9 calling integration requires selected calling vendor and webhook secret. Its old Vercel 402 note is stale; quota now appears available.
5. PR #44 Speed Insights is a bot-generated draft. Validate implementation against current Vercel docs and the static-site project before merging; do not assume a hand-written queue script is the supported integration.
6. Use GA4/GSC evidence only. Current Search Console sample (3–7 Dec 2026) had zero clicks/impressions; do not invent traffic, ranking, leads or conversion results. Verify consent, events, key-event setup and tag publication.

## Integration and environment constraints

- No email provider is configured; one quotation email was observed waiting in the outbox. Do not claim messages were sent.
- SMS/WhatsApp, payment, e-Stamp/e-Sign, challan and calling provider credentials are not configured/approved.
- Odoo integration remains deferred; do not add Odoo dependency without an explicit change request.
- GA4/GSC are connected for reporting, but GTM tag configuration/publication and a real consented enquiry/signup validation remain outstanding.
- Leaked-password protection remains disabled in Supabase Auth and needs an owner-approved dashboard change.
- Never expose service-role keys, JWT secrets, webhook secrets, customer PII, or production credentials in code, PRs, logs, issues, agent prompts, or chat.

## Agent workflow and reporting rules

- Follow `CONTRIBUTING.md`, `docs/DEVELOPMENT_ACCESS.md`, and the repo's existing governance. Use a dedicated branch and PR; never write directly to `main`.
- Anurag (@anuragrai1109) remains the final reviewer/production approver. Do not bypass required human review, legal review, billing consent, or provider selection.
- Before coding, inspect current main, open PRs, CI status, migrations and recent commits. Coordinate agents by assigning non-overlapping files/tasks and use separate branches.
- Run relevant tests/builds and include exact commands/results. Separate verified facts, assumptions, and blockers.
- Never mark an issue complete until its acceptance criteria are demonstrated in a real test. Update the GitHub tracker and this handoff after each material change.
- Do not make destructive database/schema/domain changes without a migration/rollback plan and explicit approval.
- If a previous agent has already completed an item, verify it and report it rather than duplicating the work.

## Current deployment/verification commands

- Frontend: `https://erp.lawbull.in/`
- API health: `https://api-erp.lawbull.in/health`
- Module inventory: `https://api-erp.lawbull.in/api/v1/modules`
- Unauthenticated management endpoint should return 401: `/api/v1/admin/management-overview`.
- Unauthenticated CRM team endpoint should return 401: `/api/v1/crm/team`.


## Public website release gate — updated 8 Dec 2026

- The latest mainline public-site deployment is READY but not mapped to `www.lawbull.in`; the custom domain still serves the older PR #42 deployment. This is intentional until statutory/tax content in PR #35/#43 receives CA/advocate review.
- PR #47 has a READY Vercel preview. It loads the actual Vercel Speed Insights SDK and preserves consent-gated GA4; do not promote it until a browser network test confirms the script request and a `/vitals` POST without query/hash data.
- Vercel deployment quota is no longer blocking: fresh production deployments for the ERP frontend/backend and public site have succeeded. No exact remaining quota balance was retrieved.


## SEO audit snapshot — 8 Dec 2026

- Live crawl: 33/33 URLs returned HTTP 200 and are indexable. PR #49 resolves the 10 title-length findings, 3 description-length findings and the single homepage footer heading-order finding from the crawl.
- Search Console final sample (30 Nov–6 Dec) returned three dates with 0 clicks and 0 impressions; the 28-day page report had no rows. GA4 (property 567783701) returned no organic sessions or key-event rows for 1–6 Dec.
- GA4 Admin health is OK, Measurement ID `G-PP43L664V9`, enhanced measurement enabled; active key events: `purchase`, `close_convert_lead`, `qualify_lead`. `generate_lead` is not a key event. Property timezone is `America/Los_Angeles` and currency `USD`; owner review is required before changing these settings for India reporting.
