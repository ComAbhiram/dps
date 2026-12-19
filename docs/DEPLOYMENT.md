# GitHub and static-site deployment

Owner-supplied configuration, recorded 19 December 2026. Read this from any Claude, Codex or other AI session before pushing or deploying.

## Repository

- GitHub: https://github.com/ComAbhiram/dps
- Remote: `origin` = `https://github.com/ComAbhiram/dps.git`
- Branch: `main`
- Local checkout: `D:\iss\DPS`
- Normal push: `git push origin main`

The remote is stored in this checkout's `.git/config`. New clones inherit their own origin. If setting up from a plain folder, add the remote with `git remote add origin https://github.com/ComAbhiram/dps.git` after checking existing remotes. Never force-push or replace another remote without reviewing it.

## Connection

- SSH host: `wp.intersmarthosting.in`
- SSH port: `7936`
- SSH username: `franciscaninter`
- Existing private key: `$HOME\.ssh\kbhub_deploy` (outside this project)
- Control panel, not the SSH endpoint: https://173.249.159.38:2083/
- Exact target, verified via SSH: `/home/franciscaninter/wp.intersmarthosting.in/sites/dps`
- Website URL to verify after publishing: https://wp.intersmarthosting.in/sites/dps/

```powershell
ssh -i "$HOME\.ssh\kbhub_deploy" -p 7936 -o StrictHostKeyChecking=yes franciscaninter@wp.intersmarthosting.in
# On the server:
cd /home/franciscaninter/wp.intersmarthosting.in/sites/dps
```

No password or private-key contents are stored here. Authentication uses the external key and the machine's existing SSH host trust. On another machine, securely provision an authorized key and verify the server fingerprint independently. Never disable host-key checking or commit a key. GitHub authentication uses the machine's Git credential manager.

## Repeatable deployment

```powershell
powershell -NoProfile -File scripts/deploy.ps1 -CheckOnly
powershell -NoProfile -File scripts/deploy.ps1
```

Settings are in `deploy.settings.json`. The script checks the exact resolved target and rejects uncommitted changes in website paths. It exports the committed HEAD using `git archive`, uploads via SCP, backs up the existing destination, then extracts only `index.html`, `coming-soon.html`, `css/`, `js/` and `assets/`. It does not deploy Git metadata, node_modules, source SCSS, collaboration records, design references, PDFs, deployment settings or credentials.

Backups are stored outside the DPS document folder in `/home/franciscaninter/wp.intersmarthosting.in/sites/.deploy-backups`, with directory mode 700. Each run prints the exact backup filename. Extraction updates matching files and retains unrelated destination files; it is not an atomic release switch and does not remove obsolete files. Do not delete or restore files without checking the exact target and obtaining authorization where required.

The script compares committed Git bytes against remote SHA-256 for the homepage, main CSS and main JS, avoiding Windows checkout line-ending differences. Separately check the HTTP response and asset loading after deploying. The website remains a beta with existing noindex and demo-form behavior; deployment does not implement a production enquiry backend.

## Coordination

When the owner explicitly requests push/deploy, that request authorizes the operation despite AGENTS.md's default delegated-task restriction. Before committing, inspect pending changes and coordinate with other active sessions. Do not reset, switch branches, rebuild CSS or change working files just to deploy. Commit the intended website snapshot first; deploy publishes HEAD, not an arbitrary dirty working tree. Push the same commit to GitHub for reproducibility.

If SSH access is sandbox-blocked, request the environment's normal network escalation. Do not copy keys into the workspace or print credential contents to work around restrictions.
