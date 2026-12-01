# Aside mobile layout-shift investigation — 2026-12-02

Official PageSpeed Insights was operated through Aside, with no browser-profile or Guard changes. These are lab measurements, not field data.

| Site | Profile | Performance | FCP | LCP | TBT | CLS | Speed Index |
| --- | --- | --- | --- | --- | --- | --- | --- |
| notion-as-blog | Mobile | 83 | 0.9 s | 1.4 s | 20 ms | 0.337 | 1.4 s |
| notion-as-blog | Desktop | 100 | 0.3 s | 0.3 s | 0 ms | 0 | 0.6 s |
| blog | Mobile | 83 | 1.1 s | 1.7 s | 70 ms | 0.337 | 1.4 s |
| blog | Desktop | 100 | 0.3 s | 0.5 s | 50 ms | 0.001 | 0.7 s |

Baseline reports:
- https://pagespeed.web.dev/analysis/https-notion-as-blog-vercel-app/qtk0al9yokkherxqnpzeh3?form_factor=mobile
- https://pagespeed.web.dev/analysis/https-blog-catuscio-dev/9t1qtwb6yqsvtuak3cbtjj?form_factor=mobile

## Cause and change

The home feed was wrapped in an empty Suspense boundary. Actual production HTML contained a pending boundary in main and the complete feed in a hidden streamed segment after the footer. PSI attributed the mobile shift to the footer. Remove this outer boundary so the already-loaded posts render in initial HTML. Search retains its local, fixed-size loading placeholder. No spacing, animation, imagery, content, analytics, or branding is removed.

The fixed original preview contains the feed before the footer, no pending boundary, and no hidden feed segment. This comparison uses live baseline content and preview fixture content; it proves render structure, not a production score or byte-size improvement. Fresh deployed measurements are required to quantify the gain.

## Validation

Both isolated production builds passed. Application tests, TypeScript, and application lint passed; lint excludes ignored artifacts containing a one-off CommonJS OG probe from the earlier audit. Source review found no blocker. Aside browser verification and post-deployment measurements are recorded separately in retained artifacts.

## Deployed CLS fix: three-run results

After b80ddec (original) and 5276b1d (personal), Aside ran three fresh official PSI reports per site. Median mobile/desktop Performance: original 100/100, personal 80/99. Original CLS was 0; personal median CLS was 0.001. Accessibility, best practices, and SEO medians were 100 for both profiles/sites. The remaining personal mobile LCP was 5.4 seconds under simulated throttling, so the CLS fix alone did not improve its overall Performance score.

## Follow-up: featured image request scheduling

Aside observed all five personal carousel images requested during initial loading despite four being marked lazy. Encoded resources totaled about 298 KiB; the live profile was warm, so zero transfer sizes do not prove cold bandwidth timings. The initial hero remained the sole buffered LCP candidate across autoplay. PSI resource discovery already passed (eager, high priority, initial HTML). Observed trace subparts and simulated Lighthouse LCP are different measurements and must not be equated.

The follow-up delays mounting inactive images until the lead image finishes or fails. Selecting a slide loads it immediately, and an outgoing slide retains its image throughout animation. No autoplay timing, image quality, content, or animation is removed. Source review checked cached-load/error/no-image behavior; held-request and failed-image browser scenarios were not tested. The isolated fixture is text-only, so its screenshots validate that path, with production image ordering checked separately after deployment.
