# Notion documentation corrections

The official Notion source documents were corrected on 2026-12-02 through Aside's Notion skill. The repository README files were also clarified in English, Korean, Japanese, and Simplified Chinese.

## Applied changes

| Notion source | Correction |
| --- | --- |
| [Quick Start](https://www.notion.so/36eb152141a48113b1f6f2852b28695d) | Replaced the formatted-link clone placeholder with `git clone https://github.com/catuscio/notion-as-blog.git`. Changed installation to `npm ci` and directed readers to `.node-version`. |
| [Configure the Notion Posts Database](https://www.notion.so/36eb152141a4818f8bfac2ec36726998) | Corrected empty type defaults versus invalid enum errors. Clarified public title/date/category requirements and optional slug behavior. Moved category out of Recommended fields. |
| [Publishing Workflow in Notion](https://www.notion.so/36eb152141a4818a944ad65ffff1f514) | Replaced the nonexistent Draft preview step with Notion review or a separate test data source. Clarified that PublicOnDetail is unlisted, not access-controlled, and that Draft/Private remain inaccessible in local and preview deployments. |
| [Self-Hosting Guide](https://www.notion.so/36eb152141a4811e9ed7c5f6daeee9dd) | Replaced the broad build-args claim with BuildKit secret instructions explicitly scoped to the Dockerfile revision that uses `RUN --mount=type=secret`. Kept non-secret build arguments distinct. Changed installation to `npm ci`. |

The Docker wording names the applicable revision because the repository's Docker changes are still local and uncommitted. It directs readers to the README for their checked-out revision rather than claiming the new code is already deployed.

## Scope and verification

The connected Notion app could not access the configured template and searched a different workspace. Aside's existing browser session provided access to the correct `GYUMIN WORLD` workspace. The official template and all four page titles were checked before writing. All four source pages belong to collection `30ab1521-41a4-805d-af1a-000bf8310e6f`.

Existing content blocks were changed in place. Page properties, publication states, unrelated blocks, and child pages were preserved. The category block was moved after the date block. No pages or blocks were deleted.

Each target block was refreshed and its exact existing text checked before editing. After writing, each block was refreshed again and its saved plain text compared with the intended replacement. Both edited code blocks retained type `code`. The category block's saved order was verified.

[Before/after evidence](../../artifacts/seo-geo-2026-12-01/notion-content-edits.json) records the changed block IDs and exact text. The baseline public text is in [crawl.json](../../artifacts/seo-geo-2026-12-01/crawl.json).

The four README files now explicitly state that Draft and Private are inaccessible in local and preview deployments. Existing Docker instructions from the preceding security work were preserved. `git diff --check` passed.

No application deployment or revalidation request was made. Notion source changes are saved, but the public site's ISR cache may continue to serve the previous text until its normal refresh. Saved-source verification does not prove cache refresh.
