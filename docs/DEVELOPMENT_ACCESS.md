# LawBull central development access

## Confirmed ownership
- GitHub owner: `anuragrai1109`
- Administrator contact specified by Anurag: `anurag.lawbull@gmail.com`
- Repositories in scope:
  - `anuragrai1109/lawbull.in` — public website
  - `anuragrai1109/lawbull-financials` — ERP / financial platform (private)

Both repositories currently belong to the same GitHub personal account. They are not yet consolidated into a GitHub Organization.

## What "connected" means
GitHub is the shared code and review hub, not a magical shared login. ChatGPT, Codex, Claude Code and VS Code each authenticate separately. Their repository access must be granted and verified independently. Changes synchronize through Git branches, commits and pull requests.

## Connect each tool
### ChatGPT
- In ChatGPT Settings, open the Apps / Connectors area and connect GitHub.
- Authorize access to both repositories, including the private `lawbull-financials` repository.
- Verify that both repository names are selectable/searchable before relying on the connection.

### Codex
- Sign in to Codex with the intended account.
- Connect GitHub using the official GitHub authorization flow and select both repositories.
- Confirm that the Codex environment can read the repository and create a feature branch / pull request.
- Use the same GitHub identity; do not paste a personal access token into chat.

### Claude / Claude Code
- Sign in to Claude Code and authenticate the GitHub integration using its official GitHub app / OAuth flow.
- Grant access to `lawbull.in` and `lawbull-financials` only.
- For VS Code, install the official Claude Code extension if desired and sign in inside the extension. A Claude account connection does not automatically authorize ChatGPT or Codex.

### Visual Studio Code
- Clone both repositories using Git: `Git: Clone`.
- Sign in to GitHub through VS Code's Accounts menu.
- Open each cloned folder locally. Use Git branches and push/pull to sync with the other agents.
- Install the workspace recommendations from `.vscode/extensions.json`.

## Permission model
- Anurag / `anuragrai1109`: owner and final approver.
- AI coding agents and editors: repository-scoped development access only; use branches and pull requests.
- Vercel: deployment access remains separately controlled by its project/team permissions.
- Production database, secrets, payment providers and customer records: restricted; never grant blanket access to an AI agent.

## Important limitations
- The current ChatGPT GitHub connection can access both repositories as the owner, but this does not prove that Claude or Codex is connected.
- VS Code is a local editor; it syncs through GitHub, not through a shared live session with other products.
- This repository setup does not itself grant external products OAuth access or modify GitHub account settings.
- The GitHub connector available to this assistant cannot create organization invitations or edit repository collaborators / branch-protection settings. Complete those settings in GitHub's web UI as the owner.

## Final owner-controlled checks
1. Review GitHub Settings → Applications → Installed GitHub Apps and Authorized OAuth Apps.
2. Confirm each app's repository selection is limited to the two LawBull repositories.
3. Configure branch protection / rulesets on `main`: require pull requests, require status checks once CI is configured, block force pushes and deletion.
4. Keep production deployments protected and require Anurag's approval.
5. Review and revoke app access from GitHub Settings whenever a tool is no longer used.
