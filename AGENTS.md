# LawBull website agent instructions

Read `CONTRIBUTING.md`, `SECURITY.md`, and `docs/AI_AGENT_HANDOFF.md` before making changes. The handoff is the shared status brief; GitHub is the source of truth.

- Use a dedicated feature branch and submit a PR; never write directly to `main`.
- Anurag (@anuragrai1109) is the final reviewer and production approver. Do not merge PRs or deploy production.
- Coordinate Claude Code, Codex, Copilot and ChatGPT-assisted work through the shared handoff and GitHub tracker; avoid overlapping files.
- The public website is `https://www.lawbull.in`. The homepage navigation update (visible Home link + “Browse all services” at the bottom) was merged in PR #53 (merge commit `9b9a21fe55e1b9a2b778fbaff90484fb527d2516`). Do not recreate or duplicate it.
- Latest public-site production deployment is READY on `main` at commit `660aaa0899c6f7a019b9a8d6cd6976a88f771612`; the `www.lawbull.in` alias is attached to it.
- Keep analytics consent-gated. GA4 Measurement ID: `G-PP43L664V9`; GTM container: `GTM-NLFX6K4H`. Source code events exist, but GTM publication, live consented event delivery, lead key-event configuration and Search Console reporting must be verified before claiming conversion tracking is complete. Never invent traffic, rankings or leads.
- SEO crawl evidence: 33/33 checked URLs returned HTTP 200 and were indexable; use current GA4/GSC evidence only.
- Production ERP uses active Supabase project `tsyqqzakgpnpjjtaeajq`; separate project `trmyghyompbjppcsjnsh` is intentionally INACTIVE. Never restore, migrate, redirect or connect production to it.
- Never expose secrets, customer data or private operational details in source, prompts, commits or logs.
- Do not publish legal, tax, statutory, regulatory or financial claims without CA/advocate review. Confirm company particulars and policy terms with the owner.
- Do not add payment, SMS/WhatsApp, calling, e-stamp/e-sign or other provider integrations without approved vendors and credentials.
- Run checks and report exact results. Never claim a page, event, integration, SEO result or deployment is complete until verified.
