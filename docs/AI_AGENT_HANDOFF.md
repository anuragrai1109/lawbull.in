# LawBull AI agent handoff — 8 December 2026 (verified refresh)

This is the shared operating brief for Claude Code, Codex, GitHub Copilot, ChatGPT-assisted coding and other repository agents. Read it at the start of each session and refresh GitHub, Vercel and Supabase before acting. GitHub issue #22 is the master ERP tracker. This file is a status snapshot, not permission to bypass owner approval.

## Verified production state

### Public website
- URL: https://www.lawbull.in
- Latest production deployment: READY, main commit `660aaa0899c6f7a019b9a8d6cd6976a88f771612` (PR #55).
- Alias `www.lawbull.in` is attached to the latest READY deployment.
- Homepage PR #53 merged at 08:27 UTC on 8 Dec; merge commit `9b9a21fe55e1b9a2b778fbaff90484fb527d2516`. It adds a visible Home navigation link and moves the existing “Browse all services” directory to the end of the homepage. Latest main production deployment is later than this merge.
- SEO crawl evidence: 33/33 checked URLs returned HTTP 200 and were indexable. Use current GA4/GSC evidence only; do not invent traffic, rankings, enquiries or conversions.
- Analytics source includes GA4 `G-PP43L664V9` and GTM `GTM-NLFX6K4H` with consent gating. GTM publication, real consented `generate_lead`/`sign_up` delivery, key-event configuration and current Search Console reporting remain verification tasks.

### ERP / CRM
- Staff workspace: https://erp.lawbull.in/
- API: https://api-erp.lawbull.in/
- Latest ERP frontend production deployment: `dpl_2YyncDJxPvVWseAYdaiiZ6D1wu2V`, READY on `main`, commit `ebaed133e6ef6c008974ccab9a03bfac9b69ad2d`; alias `erp.lawbull.in` is attached.
- Latest ERP backend production deployment: `dpl_6qsCMBNZbmoJ7ANyjGgFqwde1bCo`, READY on `main`, same commit; alias `api-erp.lawbull.in` is attached.
- Backend health previously returned HTTP 200 with database connected; unauthenticated protected API routes returned 401. Vercel runtime error/fatal log query for the latest 60-minute window returned no entries. This is not a substitute for authenticated browser/API QA.
- Active production Supabase project: `tsyqqzakgpnpjjtaeajq` (LawBull, ap-south-1). Separate project `trmyghyompbjppcsjnsh` (LawBull ERP) is intentionally INACTIVE. Never restore, delete, migrate, redirect or connect production to it.
- Live snapshot recorded in tracker: 2 CRM leads, 1 quotation, 0 invoices, 0 payments and 0 employee records. Do not create fake production data.
- RLS is enabled on all 62 ERP tables and all 16 public tables in the active project.
- ERP implementation inventory: 20/50 modules implemented; 30 remain planned. Do not label the product complete.

## Supabase security changes and remaining findings

- On 8 Dec, revoked `TRUNCATE`, `REFERENCES`, `TRIGGER`, and `MAINTAIN` from `anon` and `authenticated` on all existing public tables. Post-change verification returned zero such grants across all 16 public tables.
- Migrations recorded: `20261208090212_revoke_non_runtime_public_table_privileges` and `20261208090213_revoke_non_runtime_public_table_default_privileges`.
- PostgreSQL default privileges for objects created by role `postgres` in schema `public` were tightened. The `supabase_admin` default ACL still includes broad grants to `anon`/`authenticated`; current DB role cannot change that ACL. Review with a DBA/authorized role before future public tables are created by `supabase_admin`.
- Security Advisor still reports: leaked-password protection disabled; four authenticated-callable SECURITY DEFINER helpers (`erp_storage_allowed`, `is_lawbull_owner`, `is_lawbull_sales`, `is_lawbull_staff`); 16 public tables visible in GraphQL to authenticated users; and multiple permissive RLS policies.
- The four helper functions are used by current RLS/storage rules and have `auth.uid()` checks. Do not revoke EXECUTE, switch to SECURITY INVOKER, or move them without dependency analysis and tests.
- GraphQL visibility is not proof of unrestricted row access: RLS is enabled. Review each table's need for authenticated SELECT/GraphQL exposure, then test owner/staff/sales/customer and cross-organization access before changing grants.
- Multiple permissive policies may be intentional for combined role/permission pathways. Do not remove or consolidate without proving behavior.
- Leaked-password protection requires an authorized Supabase Auth configuration change; the current connected Supabase tools do not expose the Auth dashboard setting.

## P0 release blockers

1. Clear the persistent Vercel Git Branch override `feature/lawbull-erp19-supabase-build` from both `erp.lawbull.in` and `api-erp.lawbull.in` in each Vercel project's Settings → Domains. Alias assignment is verified, but the domain records still retain the obsolete branch override.
2. Enable Supabase Auth leaked-password protection in the project dashboard.
3. Complete authenticated owner/API verification for `/api/v1/me`, organization membership, permissions and management dashboard; test role boundaries for owner/admin/management/staff/sales/customer.
4. Complete an approved test-tenant end-to-end workflow: website enquiry → dedupe → lead assignment → follow-up/activity → quote → invoice → payment reconciliation. Do not insert test data into production.
5. Complete two-organization tenant-isolation tests for SELECT/INSERT/UPDATE/DELETE, storage, views, RPCs and realtime.
6. Run fresh authenticated 500-free runtime verification, backup/restore drill, rollback rehearsal, and desktop/mobile QA.
7. Review the `supabase_admin` default ACL with an authorized DBA before creating new exposed public tables.

## P1 feature and integration work

- API inventory currently reports 20/50 modules; build the remaining 30 in dependency order and update the tracker with test evidence.
- Email provider is not configured; queued email delivery must not be described as sent.
- SMS/WhatsApp, payment gateway, e-Stamp/e-Sign, challan and calling vendors/credentials are not approved/configured. Do not enable live integrations before business approval and provider setup.
- Management role inherits auditor permissions that may expose HR/payroll data. Review and narrow before assigning management users.
- Odoo integration remains deferred; do not introduce an Odoo dependency without explicit approval.

## Analytics and SEO

- Preserve consent-gated analytics. Avoid duplicate inline GA loaders and duplicate page_view events.
- Confirm GTM container publication and the Google tag/GA4 event mapping before claiming tracking is live. Validate a real consented enquiry and signup without using fake customer data.
- `generate_lead` key-event setup and Search Console reporting remain outstanding in the last verified snapshot. Check GA4 Admin/Realtime and GSC directly; do not invent metrics.
- Legal/tax/statutory service copy and company particulars require CA/advocate and owner review before publication.

## Agent workflow and safety

- Follow `CONTRIBUTING.md`, `docs/DEVELOPMENT_ACCESS.md`, and repository governance. Use dedicated branches and PRs; never write directly to main.
- Anurag (@anuragrai1109) is final reviewer/production approver. Do not merge PRs, deploy production, change billing, or alter Auth/security/domain/database architecture without explicit approval.
- Coordinate Claude Code, Codex, Copilot and ChatGPT-assisted work using separate branches and non-overlapping files. Refresh this handoff and issue #22 after material changes.
- Never expose service-role keys, JWT secrets, webhook secrets, customer PII or production credentials in code, PRs, logs, issues, prompts or chat.
- Run relevant tests/builds and report exact commands/results. Separate verified facts, assumptions and blockers. Never claim end-to-end completion without evidence.
- Do not make destructive schema/data changes without a migration and rollback plan. Never restore or switch to the inactive Supabase ERP project.
