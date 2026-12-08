# GitHub Copilot instructions for LawBull

Before editing, read `AGENTS.md`, `CONTRIBUTING.md`, `docs/DEVELOPMENT_ACCESS.md`, and `docs/AI_AGENT_HANDOFF.md`.

- GitHub is the source of truth. Work on a dedicated branch and submit a PR; never commit directly to main.
- Anurag (@anuragrai1109) is the final reviewer and production approver.
- Coordinate with Claude Code, Codex and ChatGPT-assisted agents through the shared handoff and GitHub tracker. Avoid overlapping file ownership.
- Production ERP uses Supabase project `tsyqqzakgpnpjjtaeajq`. Do not restore, delete, migrate or redirect the separate Supabase project `trmyghyompbjppcsjnsh`. If an unintended restore completes, pause it promptly to return it to INACTIVE; never connect it to production.
- Never expose secrets or customer data. Do not modify production secrets, billing, security settings or external-provider configuration without explicit approval.
- Require CA/advocate review for statutory/legal/tax claims and business approval for Terms of Service/company particulars.
- Run tests/builds and report exact evidence. Do not call a workflow or integration complete until verified end to end.
