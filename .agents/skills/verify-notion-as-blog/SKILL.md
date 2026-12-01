---
name: verify-notion-as-blog
description: Verify Notion-As-Blog's real web UI and HTTP behavior after changes to search, articles, navigation, themes, visibility, or dependencies. Launch an isolated production preview, check instance ownership, drive user journeys, preserve evidence, and clean up.
---

# Verify Notion-As-Blog

Read `features/README.md` first. This is a Next.js web application with public read APIs and a token-protected revalidation API. The primary surface is the browser. This skill proves local preview behavior, not production deployment or a live Notion integration.

## Launch

Run commands from the repository root. Activate Node **26.14.0** using the project's `.node-version`, with npm **12.2.3** on PATH. Do not change the user's global runtime automatically. `node --version` and `npm --version` must show the intended versions. The helper requires Node 26.

```sh
VERIFY=.agents/skills/verify-notion-as-blog/scripts/control.mjs
RUN_ID=$(node "$VERIFY" launch)
node "$VERIFY" doctor "$RUN_ID"
```

`launch` snapshots the current working tree's application files, including uncommitted changes, into a unique `verify-notion-as-blog-*` directory under the OS temporary directory. It never checks out another Git revision. It installs the lockfile with `npm ci --include=dev --ignore-scripts`, builds with `npm run build`, copies public/static assets into standalone output, and launches the standalone server on an unused `127.0.0.1` port. It prints only the run ID to stdout. Progress/log paths go to stderr.

The build/server receive a fresh environment containing only PATH/HOME/TMPDIR/SystemRoot plus these explicit settings:

- `BLOG_UI_PREVIEW=1` and `NOTION_API_KEY=preview` activate the repository's existing Notion boundary fixture.
- No `.env` files, live API keys, data-source IDs, authors source, GA ID or revalidation token are copied or inherited.
- `NEXT_TELEMETRY_DISABLED=1` disables Next telemetry.
- An HTTP diagnostics observer records outgoing request origins/methods, without headers, query strings or bodies.

No database or migrations are needed. The fixture includes three primary articles, eleven archive pagination articles, two author profiles, a public reference Page, About, link-only content, private/draft sentinels, Korean text, KaTeX and Mermaid. Dependency installation contacts the npm registry; OG generation reads the configured bundled font from public/fonts/og without a network request. Preview mode is **not offline**. Doctor fails if observed Node HTTP traffic contacts `api.notion.com`. Diagnostics observe Undici requests, not arbitrary OS traffic.

Ready means the owned process listens on the recorded loopback port and `/api/search?q=workflow` returns exactly the seeded article. A startup log alone is insufficient. Logs and `run.json` live at `artifacts/verification/$RUN_ID/`. Launch failure cleans its own scratch/process and retains logs.

Instances use separate source copies, dependency trees, builds and ports. Parallel runs may share the read-only package download cache but never `.next`. Do not run another server in a run's scratch directory. A changed checkout needs a fresh launch; the helper rejects stale source hashes before driving.

## Doctor

```sh
node "$VERIFY" doctor "$RUN_ID"
```

This read-only check validates the run marker, PID start time and working directory, loopback listener ownership, build ID, framework version recorded from the installed package, source hash, fixture API response and observed HTTP origins. Run it first if a page is blank, data is unexpected or the browser points at an old port. Do not redirect the driver to a convenient existing server. Next changes its process title, so ownership uses the unique working directory and process start time, not the displayed command name. If the sandbox denies `ps`, listener inspection or process signalling, request the required tool permission and retry; never bypass ownership checks.

## Drive

Use Aside first, preserving the existing profile and default Guard permissions. Before the first browser action, read:

```sh
/Users/catuscio/.local/bin/aside guide
/Users/catuscio/.local/bin/aside guide repl
```

The helper probes `aside skills list`. If Aside responds, it sends the real journey through `aside repl`, uses `snapshot()` for evidence, saves captures inside its permitted session directory, then copies them into the run evidence directory and closes only the tab it opened. It does not request broader filesystem access. This copy step requires Aside to run on the same host. It does not change profile settings. `ASIDE_BIN` may point to another installed Aside executable.

```sh
node "$VERIFY" drive "$RUN_ID" search
node "$VERIFY" drive "$RUN_ID" reading
node "$VERIFY" drive "$RUN_ID" browse
node "$VERIFY" drive "$RUN_ID" appearance
node "$VERIFY" drive "$RUN_ID" visibility
```

Run the feature relevant to the change; run all five for broad application changes. A feature passing does not certify the other features or unmapped entry points.

If Aside is unavailable, the helper saves the failure reason and uses the repository's Playwright version with an isolated Chromium context. Explain that fallback in the user update. Install a missing matching browser with `node_modules/.bin/playwright install chromium --no-shell` from the checkout after installing its lockfile dependencies; do not modify Aside permissions to work around a failure. If Aside explicitly reports a missing browser API, rejects a filesystem API, or completes but cannot export its evidence to this host, the helper records that capability failure and falls back to Playwright. Other failures stop the journey; an application assertion failure never becomes an automatic alternate-driver pass. The installed Aside version currently lacks `waitForResponse()`, which the search and visibility recipes need.

Selectors come from the application: `Search articles...`, `Toggle theme`, article titles, navigation links and public route paths. Journeys use clicks, keyboard input and navigation. They do not call React setters or application internals. Article capture waits for completed typing, ancestor opacity and the final in-article Mermaid SVG; `toBeVisible` alone is insufficient.

## Evidence

Every drive writes a new feature/timestamp directory under `artifacts/verification/$RUN_ID/`. It contains labeled before/after ARIA snapshots, screenshots and `result.json` with the actual action sequence. Playwright fallback additionally records `trace.zip`, browser request origins/methods and failure screenshots. The source/build identity, install/build/server logs and Node HTTP origin log remain beside them.

A proof requires the real user entry point and the observable end state listed in the feature file. Review screenshots yourself; a zero exit status does not establish visual quality. Check browser errors, exact URLs and content. Theme persistence is verified by reload. Search and navigation do not write Notion data; inspect network origin logs and preserved source hash instead of assuming preview mode guarantees that. Never put live credentials or private content into these artifacts.

If the fixture lacks data for pagination, real uploaded files, authors, comments, RSS data from Notion or publication writes, report the unmet precondition. Do not add a fake success, silently skip an entry point or claim this fixture proves remote integration. Supplemental API/security tests already exist in `npm test`; they complement rather than replace the user journey.

## Cleanup

Always clean up after success **and after failed drive attempts**. Preserve evidence.

```sh
node "$VERIFY" cleanup "$RUN_ID"
node -e 'const fs=require("node:fs"); const p="artifacts/verification/"+process.argv[1]; const run=JSON.parse(fs.readFileSync(p+"/run.json")); if(!run.cleaned) process.exit(1); console.log(fs.readdirSync(p));' "$RUN_ID"
```

Cleanup verifies its marker, PID start time and working directory before signalling the owned server, then removes only its scratch directory. It refuses a reused/unowned PID. It never kills by process name, never deletes the repository `.next`, and never deletes evidence. Repeated cleanup is harmless. `sourceUnchanged` reports whether application input files still match launch; a concurrent edit is reported, not reverted.

For one complete proof with cleanup even on failure:

```sh
VERIFY=.agents/skills/verify-notion-as-blog/scripts/control.mjs
RUN_ID=$(node "$VERIFY" launch) || exit
trap 'node "$VERIFY" cleanup "$RUN_ID"' EXIT
node "$VERIFY" doctor "$RUN_ID" && node "$VERIFY" drive "$RUN_ID" search
```

## Helpers

- `scripts/control.mjs` is the executable launch/doctor/drive/cleanup interface shown above. It uses macOS/POSIX `ps` and `lsof`; Windows is unverified.
- `scripts/journeys.mjs` holds the portable browser recipes used by both drivers. Invoke it through `control.mjs drive`, not directly.
- `features/` is the maintained feature map. Update it and the matching recipe when routes, labels, seed conditions or behavior change.

This skill's creation proof is recorded in `PROOF.md`. Use `$catuscio-mode:maintain-verification-skill` when application changes make the map stale.
