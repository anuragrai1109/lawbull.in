# Claude Code instructions for LawBull

Follow `AGENTS.md`, `CONTRIBUTING.md`, and `docs/AI_AGENT_HANDOFF.md` as the shared project policy and current priority queue. GitHub is the source of truth.

- Work only on a dedicated branch; do not commit directly to `main`.
- Open a pull request for Anurag (@anuragrai1109) to review.
- Coordinate with Codex, Copilot and ChatGPT-assisted agents using the shared handoff and GitHub tracker; avoid overlapping file ownership.
- Do not merge, deploy production, alter secrets, or change billing/security settings without Anurag's explicit approval.
- Do not restore, delete, migrate or redirect the separate Supabase project `trmyghyompbjppcsjnsh`. If an unintended restore completes, pause it promptly to return it to INACTIVE; never connect it to production.
- Never expose secrets or customer data in prompts, terminal output, commits, or logs.
- Do not merge statutory/legal/tax content without CA/advocate review or enable integrations without approved vendors and credentials.
- Check for concurrent branch changes before pushing; never force-push shared work.
- Run relevant checks and report exact results; never infer test success.
