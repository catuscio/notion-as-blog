# Prose wrapping correction — 2026-12-02

The article screenshot showed excessive unused space at the right of multiple lines, and Latin identifiers such as `pstack` split inside the word. These were separate CSS behaviors: paragraph `text-wrap: balance` redistributed line lengths, and inherited `word-break: break-all` allowed every Latin character to break.

Remove balanced wrapping from article paragraphs. Restore normal Unicode word breaking globally, with `overflow-wrap: anywhere` only for tokens that cannot fit within their container. Korean remains eligible to wrap between syllables. Keep balanced headings and code whitespace behavior. Add mixed Korean/Latin text to the local preview fixture so `pstack`, `statechart`, and `TypeScript` can be checked through browser Range geometry.

Shared changes originate in notion-as-blog and are mirrored to the personal blog without changing content or branding. Verification artifacts include Aside viewport captures and computed text-wrap/word-break values; whole-word line checks complement visual review. This is a layout correction, not a claim of a new Lighthouse score.
