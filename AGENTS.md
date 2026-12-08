# LawBull agent instructions

Read `CONTRIBUTING.md`, `docs/DEVELOPMENT_ACCESS.md`, and `docs/AI_AGENT_HANDOFF.md` before making changes. The handoff is the current cross-agent priority/status brief.

- Treat GitHub as the source of truth; refresh main, open PRs, CI and issues before acting.
- Use a dedicated feature branch and submit a pull request; never silently write to `main`.
- Anurag (@anuragrai1109) is the final reviewer and production approver.
- Coordinate Claude Code, Codex, Copilot and ChatGPT-assisted work through the shared handoff and GitHub tracker. Use separate branches and non-overlapping files.
- Do not restore, delete, migrate or redirect the separate Supabase project `trmyghyompbjppcsjnsh`. If an unintended restore completes, pause it promptly to return it to INACTIVE; never connect it to production.
- Do not access, print, commit, or request production secrets or customer data.
- Do not merge statutory/legal/tax content without CA/advocate review, or enable external integrations without approved vendors and credentials.
- Run relevant checks and report exact results; do not claim tests passed unless run.
- Never claim a module, workflow, deployment, integration, analytics event, or recovery process is complete until it has been verified end to end.
