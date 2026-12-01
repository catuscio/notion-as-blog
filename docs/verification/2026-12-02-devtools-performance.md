# Chrome DevTools performance and reliability verification — 2026-12-02

## Scope and tool

Audited the original notion-as-blog template and its personal downstream blog using chrome-devtools-mcp 1.14.0, invoked through its bundled CLI because the session did not expose the configured MCP tools directly. Used an isolated Chrome for Testing browser, never the user's browser profile. No performance claim is based on a development server.

## Production baseline (three cold HTTP-cache runs; median)

| Site | Desktop LCP | Mobile LCP | CLS |
|---|---:|---:|---:|
| Template | 140 ms | 1,508 ms | 0.00 |
| Personal blog | 548 ms | 1,903 ms | 0.00 |

Desktop: 1280×900, CPU 1×, unthrottled network. Mobile: 375×812, DPR 2, CPU 4×, Fast 3G. These are local lab observations, not CrUX field data or Lighthouse performance scores. No INP conclusion is inferred from navigation traces.

## Changes supported by evidence

- Production `/tag/Notion` returned HTTP 500; Vercel logs reported `DYNAMIC_SERVER_USAGE`. Tag/category/author archives now render per request rather than using static-params fallback with query-dependent pagination. The shared Notion data cache remains intact.
- Hidden carousel links no longer prefetch article routes. Current-link prefetch, image loading, arrows, swipe, autoplay and transition directions remain intact.
- Search loads independent post and author datasets concurrently.
- AnimatedReveal removes its transition listener on cleanup. Todo checkboxes have an accessible name.
- OG generation reads the bundled Pretendard Bold v1.3.9 file directly. The prebuild guard rejects missing or invalid font signatures; Next traces font/license files into OG server functions. Actual Korean OG rendering validates the font beyond the signature check.
- Disabled pagination exposes a valid link role. Post-card names include visible content. Active-tag text and search-shortcut contrast were corrected using documented tokens.
- Removed `upgrade-insecure-requests` from a report-only CSP: browsers ignore that directive there and log an error. Enforced security headers remain unchanged.

## Validation

- Application tests, lint, typecheck and isolated production builds pass.
- Eighteen HTTP checks cover base archives, second pages, low-count tags, empty tags and invalid pagination across both builds.
- Seventy-two fresh DevTools screenshots cover home, tag, category, author, search and Korean article; widths 375/768/1280; light/dark. Actual theme and horizontal overflow are asserted. Independent code and visual reviewers passed the modified application surfaces.
- DevTools Lighthouse home audits: accessibility 100, best practices 100, SEO 100 (also agentic browsing 100), on both mobile/desktop and both themes for both sites. The MCP Lighthouse tool excludes the performance category; performance is measured separately with traces above.
- Next/right arrow produces incoming `translate(100%) → translate(0px)` and outgoing `translate(0px) → translate(-100%)`; pagination center offset is 0 px.
- With external HTTP fetches deliberately blocked, the compiled Korean OG handler returns HTTP 200 and a valid PNG with zero network requests. Missing font prebuild test exits with an error as intended.

## Evidence and limits

Build run: `2026-12-01T16-37-48-Z-c58e89a0`; source hash `dadb2b78e7bac938acc434bfa47cd884a1af1d3e41658eacf65e30bda29cd507`; build ID `X6A5w0csWW-WD2ibd8tIn`.

Raw traces, Lighthouse JSON/HTML, screenshots, audit drivers and offline OG PNG are in ignored `artifacts/performance-2026-12-02/`. Preview ownership/build records remain in `artifacts/verification/`.

External Giscus loading is outside the deterministic fixture proof; no claim is made that its complete third-party UI was verified. React Doctor findings were manually triaged (response-header mutation and search finally cleanup were false positives); no zero-unnecessary-React-render claim is made. Optional newsletter submission remains existing dormant functionality, not a completed integration. These checks do not guarantee every future custom font or arbitrary unsupported-script/emoji title has offline glyph coverage.

This report records the pre-release validation. Production deployment and post-release measurements are recorded separately in the local release evidence.
