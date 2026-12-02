# Public, link-only and private content

Readers can discover public posts, open link-only posts when given a URL, and cannot read private or draft posts.

## Sub-features

- `visibility-discovery`: link-only sentinels do not appear on home or in search.
- `visibility-link`: direct navigation to link-only content works.
- `visibility-denial`: direct private/draft URLs return 404 without article content.

## How to get to it (user POV)

- Read the home list or search for `Visibilitysentinel`.
- Follow a shared `/preview-link-only` URL.
- Try saved `/preview-private` and `/preview-draft` URLs.

## Driving it with control.mjs

Preconditions: all three visibility sentinels are present in the fixture. Do not remove a missing sentinel from the assertions to make this journey pass.

- **Complete journey.** Run `node "$VERIFY" drive "$RUN_ID" visibility`.
- **Discovery.** Home must contain no Visibilitysentinel text. Searching that word must complete successfully with `No results found`.
- **Link-only.** Direct navigation to `/preview-link-only` must show the complete `Visibilitysentinel: link-only preview` heading and settled article body.
- **Private and draft.** Directly navigate to each protected slug. Require actual HTTP 404 and no `.prose` article body. Inspect `04-preview-private` and `04-preview-draft`.

## Gotchas

- The fixture exercises application visibility rules, not a real user's Notion permissions or publishing changes.
- Link-only is not authentication. Anyone with the direct URL can read it.
- Existing CDN/image-optimizer caches cannot be revoked by this local check. Previously downloaded content cannot be recalled.
- Signed uploads, live publication transitions, author avatars, RSS/sitemap exclusion and the authenticated revalidation endpoint require additional proofs. `npm test` supplies narrower regression tests but does not replace those user journeys.

Supplemental regression: after doctor, set `AUDIT_BASE_URL` to this run's recorded URL and run `node scripts/behavior-browser.test.mjs`. It checks both link-only Post and Page, noindex and Article JSON-LD suppression, and absence of link-only URLs from home/category/tag/series/search/RSS/sitemap. It also covers hero keyboard navigation direction, reduced motion, cancelled-touch autoplay recovery and character wrapping at 375/768/1280px. Evidence is in `artifacts/behavior-2026-12-01/`; this remains fixture evidence, not live Notion publication verification. Use this direct Playwright recipe only after recording Aside's missing capability as described in SKILL.md.
