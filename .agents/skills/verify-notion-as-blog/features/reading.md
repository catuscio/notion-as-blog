# Reading articles and About

Readers open an article, read mixed-language content, equations and diagrams, and follow the site's About link.

## Sub-features

- `reading-list`: a Recent Posts link opens the intended article.
- `reading-direct`: reloading a shareable article URL retains its content.
- `reading-blocks`: title, Korean text, KaTeX and Mermaid finish rendering.
- `reading-about`: the header About link opens the About page.

## How to get to it (user POV)

- From home, choose the named article in Recent Posts.
- Open or reload `/preview-workflow` directly.
- Choose `About` in the header navigation.

## Driving it with control.mjs

Preconditions: healthy fixture, including the full workflow article and About.

- **Complete journey.** Run `node "$VERIFY" drive "$RUN_ID" reading`.
- **Article.** Click the exact article link `Build a Notion-powered blog with a clear publishing workflow`; the URL must become `/preview-workflow`.
- **Content.** Wait for `.prose .katex`, the final `.prose svg[id^="mermaid"]`, the disappearance of `.animate-cursor-blink`, and article ancestors with opacity at least 0.99. Inspect the complete title, Korean paragraph, `E = mc²` and Draft/Review/Public diagram in `02-article`.
- **Direct entry.** Reload and repeat those settled-state checks; save `03-direct-article`.
- **About.** Click the first exact `About` link, corresponding to header navigation, and require `/about` plus an About heading. Save `04-about`.

## Gotchas

- A visible bounding box can have zero-opacity ancestors. A screenshot of `B|` and a blank article is failed evidence.
- Preview blocks are fixed source data. This does not prove live Notion rendering, real uploaded files, bookmarks, comments or authors.
- Featured slideshow, footer About, table of contents, related posts and share actions are not covered by this seed journey. Add their entry points before claiming those behaviors.
