# Claude Code instructions for LawBull website

Follow `AGENTS.md`, `CONTRIBUTING.md`, `SECURITY.md`, and `docs/AI_AGENT_HANDOFF.md`. GitHub is the source of truth.

- Work on a dedicated branch and open a PR for Anurag (@anuragrai1109). Never commit directly to `main`, merge PRs or deploy production.
- Coordinate with Codex, Copilot and ChatGPT-assisted agents through the shared handoff and GitHub tracker; avoid overlapping file ownership.
- PR #53 already merged the visible Home navigation and moved “Browse all services” to the bottom. Do not duplicate this work.
- Latest public-site production deployment is READY on main commit `660aaa0899c6f7a019b9a8d6cd6976a88f771612`; `www.lawbull.in` is aliased to it.
- Preserve consent-gated GA4/GTM. IDs: GA4 `G-PP43L664V9`, GTM `GTM-NLFX6K4H`. Live GTM publication, consented lead/signup delivery, GA4 key-event setup and GSC reporting are not yet fully verified. Do not fabricate metrics.
- Crawl evidence: 33/33 checked URLs returned HTTP 200 and were indexable; recheck live pages before making SEO claims.
- Do not expose secrets/customer data. Require CA/advocate review for legal, tax and statutory claims and owner approval for company particulars/policy terms.
- Production ERP uses active Supabase project `tsyqqzakgpnpjjtaeajq`; the separate project `trmyghyompbjppcsjnsh` is intentionally INACTIVE. Never restore, migrate, redirect or connect production to it.
- Do not enable payment, messaging, calling, e-stamp/e-sign or other external integrations without approved vendors and credentials.
- Run checks and report exact evidence; never claim success without verification.
