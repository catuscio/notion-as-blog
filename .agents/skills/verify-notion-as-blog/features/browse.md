# Browse by category and tag

Readers narrow the article list through category navigation or a tag, and can reopen a shared tag URL.

## Sub-features

- `browse-category`: Product contains the matching posts and excludes Development.
- `browse-tag`: Guides shows matching articles.
- `browse-direct-tag`: a direct tag URL preserves the selection.

## How to get to it (user POV)

- Choose `Product` in the header navigation.
- From home at desktop width, choose `Guides 2` in the tag sidebar.
- Open `/tag/Guides` directly.

## Driving it with control.mjs

Preconditions: healthy fixture at the helper's default 1280px viewport, with two Product posts and two Guides-tagged posts.

- **Complete journey.** Run `node "$VERIFY" drive "$RUN_ID" browse`.
- **Category.** Click the first exact `Product` link. Require `/category/product`, the workflow article, and no link to `한국어 제목과 긴 본문을 위한 반응형 레이아웃`.
- **Tag.** Return home and click the link named `Guides 2`. Require `/tag/Guides` and the workflow article.
- **Direct tag.** Open that URL directly and require the same article. Inspect `02-category`, `03-tag` and `04-direct-tag` with their ARIA snapshots.

## Gotchas

- On narrow layouts the tag controls can move or change presentation. This journey specifically proves the desktop sidebar entry; add a mobile-tag entry before claiming it.
- Only three posts are seeded. Multi-page pagination cannot be proved with this fixture. A pagination journey must fail with the missing-data reason until enough posts are seeded.
- Series and author pages have different prerequisites and are outside this initial recipe.
