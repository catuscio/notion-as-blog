# SEO and server-rendered archives

Launch and doctor an owned production instance first. Use the URL returned by doctor.

The fixture includes eleven archive articles, Alice/Bob author profiles, a public reference Page and public/hidden page-link blocks. It now exercises category, tag, series and author page 2 without JavaScript. This is not a live Notion integration test.

After using Aside first and recording any required-capability limitation, run the supplemental automated regression:

```sh
AUDIT_BASE_URL="$VERIFIED_LOCAL_URL" node scripts/seo-browser.test.mjs
```

The test checks second-page content and canonical URLs without JavaScript; invalid page 404s; filtered noindex; empty category sitemap exclusion; Page versus BlogPosting schemas; separate authors; About OG URL; public-only internal links; Mermaid SSR text; native page navigation and reload. It captures archive, article, About and author at 375/768/1280 in both themes. Review every capture in `artifacts/seo-fix-2026-12-02/` and its current base URL before claiming a pass.

Run `npm run test:seo` for slug validation and nested Notion link mapping, including known hidden targets and unrelated external templates. Keep public discovery exclusion tests in the Visibility journey.

The test does not prove Search Console registration, real crawler IP/WAF access, live indexing, performance scores or AI citations.
