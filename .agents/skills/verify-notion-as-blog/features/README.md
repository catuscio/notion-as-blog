# Notion-As-Blog verification map

This map describes five primary reader-facing features and a supplemental SEO regression. Read the relevant feature before driving it. The command recipes use the variables `VERIFY` and `RUN_ID` established by the skill's Launch section.

## Baseline preconditions

- `node "$VERIFY" doctor "$RUN_ID"` reports `ready: true` and `sourceStillMatches: true`.
- The run owns a fresh loopback server and source snapshot. Use its recorded URL, not a hardcoded port.
- The fixture contains three primary posts, eleven archive posts, two author profiles, a public reference Page, About, link-only content, private/draft sentinels, a Korean paragraph, an equation and a Mermaid diagram.
- Aside is preferred. Read its guides before driving. The helper records an unavailable Aside and uses an isolated Playwright context when Aside is unavailable or has a recorded required-capability failure.
- Each recipe starts from home and captures the action plus its resulting state.

## Features

- [Search](search.md): input, keyboard shortcut, result selection, empty/clear, full search and direct query URL.
- [Reading](reading.md): Recent Posts, direct article reload, rendered blocks and About navigation.
- [Browse](browse.md): category navigation and sidebar/direct tag links.
- [Appearance](appearance.md): theme toggle, reload persistence and three responsive widths.
- [Navigation geometry](navigation.md): hero next/previous direction, swipes and pagination centered across the full content width.
- [SEO](seo.md): server pagination, canonical/noindex, schemas, public internal links and SSR fallbacks.
- [Visibility](visibility.md): undiscoverable link-only content, permitted direct links, private/draft denial.

## Coverage contract

The map is a starting set, not a claim that every optional feature is covered. Actual file uploads, Giscus, newsletter submission, live RSS data, article series navigation, live revalidation and publication changes need their own maintained entries before claiming coverage. Seeded pagination and author archives have supplemental SEO coverage; they do not prove live author integration. Report these unmet preconditions rather than treating a convenient existing route as proof.

A driver pass is functional evidence. Inspect screenshots for settled content, Korean clipping and visual defects. Do not generalize one feature's pass to another entry point. Keep evidence after cleanup, including failure logs and driver fallback reasons.
