# Creation proof, 2026-12-01

Status: verified for one complete mapped feature, **search**.

The generated helper performed launch, doctor, real browser drive and cleanup against a fresh source snapshot. The build reached the usable seeded state without live Notion credentials. Search was exercised through textbox click, keyboard shortcut, dropdown selection, empty state, clear, unselected Enter and direct query URL. Six screenshots, six ARIA snapshots, the action record and browser trace survived cleanup.

- [Run identity and cleanup state](../../../artifacts/verification/2026-12-01T14-21-41-Z-1e2bd7d3/run.json)
- [Read-only doctor result](../../../artifacts/verification/2026-12-01T14-21-41-Z-1e2bd7d3/doctor-before-drive.json)
- [Journey result](../../../artifacts/verification/2026-12-01T14-21-41-Z-1e2bd7d3/search-1796134946595/result.json)
- [Search screenshot](../../../artifacts/verification/2026-12-01T14-21-41-Z-1e2bd7d3/search-1796134946595/02-search-result.png)
- [Opened article screenshot](../../../artifacts/verification/2026-12-01T14-21-41-Z-1e2bd7d3/search-1796134946595/03-result-open.png)
- [Playwright trace](../../../artifacts/verification/2026-12-01T14-21-41-Z-1e2bd7d3/search-1796134946595/trace.zip)
- [Aside capability failure](../../../artifacts/verification/2026-12-01T14-21-41-Z-1e2bd7d3/search-1796134946595/aside.log)
- [Cleanup checks for every attempt](../../../artifacts/verification/2026-12-01T14-21-41-Z-1e2bd7d3/cleanup-proof.json)

## Runtime and scope

Node 26.14.0 and npm 12.2.3 were activated from a temporary installation; the user's global runtime was not modified. The snapshot installed its own locked dependencies and ran Next 16.4.6 standalone. Playwright Chromium 159.0.8154.6 completed the successful journey. Captures of search results and the opened article were visually inspected for complete, readable rendering.

Aside was attempted first with default Guard permissions. It lacks `waitForResponse()` in this installation, so the helper recorded that concrete capability failure and used Playwright. This proves the fallback path. A complete successful Aside-only journey remains unverified.

The local preview supplies content at the existing Notion boundary. It skips real Notion reads, authentication and publishing mutations. Observed server HTTP requests during the successful run were for the public font CDN; Node diagnostics are not a general OS network monitor. Build/install may access the registry and public font. Live Notion, production deployment and the other four mapped feature recipes are not certified by this creation proof.

## Corrections during the proof

1. Initial ownership checks assumed Next preserved its process command string. Next rewrites the process title. The helper now verifies unique working directory and process start time. The failed instance was then cleaned up.
2. Aside Guard rejected direct writes outside its session root. The generated Aside recipe now writes only within its allowed session directory and attempts a local evidence copy without broadening permissions.
3. Aside's missing response-wait API prevented the complete search proof. Capability failures are now distinguished from application assertion failures and logged before fallback. All failed attempts were cleaned up and their logs retained.

Helper syntax and ESLint pass. Required frontmatter fields, Codex registration policy, executable bits and the five feature files' four-section contract were checked. Application input hashes match before and after cleanup. Every run PID is stopped, each scratch directory is removed, and evidence remains in the repository artifact directories.
