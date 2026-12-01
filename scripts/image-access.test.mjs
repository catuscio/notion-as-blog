import test from "node:test";
import assert from "node:assert/strict";
import { resolveAccessibleImageSource } from "../src/lib/notion/imageAccess.ts";
import { hasValidNotionImageSignature, signedNotionImagePath, resolveNotionImageUrl } from "../src/lib/notion/imageProxy.ts";

const sources = { dataSourceId: "aabb-ccdd", authorsDataSourceId: "authors" };
function page(status = "Public", changes = {}) {
  return {
    id: "post", archived: false, in_trash: false,
    parent: { type: "data_source_id", data_source_id: "aabbccdd" },
    properties: { Status: { type: "select", select: { name: status } } },
    ...changes,
  };
}
function block(id, parent, changes = {}) {
  return { id, type: "image", archived: false, in_trash: false, parent, ...changes };
}
function client(pages, blocks = {}) {
  return {
    pages: { retrieve: async ({ page_id }) => {
      if (!pages[page_id]) throw new Error("Notion page unavailable");
      return pages[page_id];
    } },
    blocks: { retrieve: async ({ block_id }) => {
      if (!blocks[block_id]) throw new Error("Notion block unavailable");
      return blocks[block_id];
    } },
  };
}

test("page images recheck live visibility after a signed reference was issued", async () => {
  const pages = { post: page() };
  const notion = client(pages);
  const reference = { pageId: "post", property: "thumbnail" };
  assert.equal((await resolveAccessibleImageSource(reference, notion, sources))?.kind, "page");
  pages.post = page("Private");
  assert.equal(await resolveAccessibleImageSource(reference, notion, sources), null);
  pages.post = page("Draft");
  assert.equal(await resolveAccessibleImageSource(reference, notion, sources), null);
  pages.post = page("PublicOnDetail");
  assert.equal((await resolveAccessibleImageSource(reference, notion, sources))?.kind, "page");
});

test("pages moved outside the content source, archived, trashed or with unknown status are denied", async () => {
  for (const candidate of [
    page("Public", { archived: true }), page("Public", { in_trash: true }), page("Unknown"),
    page("Public", { parent: { type: "data_source_id", data_source_id: "unrelated" } }),
    page("Public", { parent: { type: "page_id", page_id: "outside" } }),
    { id: "partial" },
  ]) assert.equal(await resolveAccessibleImageSource({ pageId: "post", cover: "1" }, client({ post: candidate }), sources), null);
});

test("nested block images require every ancestor to be active and a published blog parent", async () => {
  const pages = { post: page() };
  const blocks = {
    image: block("image", { type: "block_id", block_id: "column" }),
    column: block("column", { type: "page_id", page_id: "post" }),
  };
  const notion = client(pages, blocks);
  assert.equal((await resolveAccessibleImageSource({ blockId: "image" }, notion, sources))?.block.id, "image");
  pages.post = page("Private");
  assert.equal(await resolveAccessibleImageSource({ blockId: "image" }, notion, sources), null);
  pages.post = page();
  blocks.column.archived = true;
  assert.equal(await resolveAccessibleImageSource({ blockId: "image" }, notion, sources), null);
  blocks.column.archived = false;
  blocks.image.in_trash = true;
  assert.equal(await resolveAccessibleImageSource({ blockId: "image" }, notion, sources), null);
});

test("cyclic or excessively deep ancestry fails closed", async () => {
  const loop = { image: block("image", { type: "block_id", block_id: "image" }) };
  assert.equal(await resolveAccessibleImageSource({ blockId: "image" }, client({}, loop), sources), null);
  const deep = Object.fromEntries(Array.from({ length: 40 }, (_, i) => [`b${i}`, block(`b${i}`, { type: "block_id", block_id: `b${i + 1}` })]));
  assert.equal(await resolveAccessibleImageSource({ blockId: "b0" }, client({}, deep), sources), null);
});

test("author pages expose only configured avatars and revoke them when archived", async () => {
  const pages = { author: page("", { parent: { type: "data_source_id", data_source_id: "authors" } }) };
  const notion = client(pages);
  assert.equal((await resolveAccessibleImageSource({ pageId: "author", property: "avatar" }, notion, sources))?.kind, "page");
  assert.equal(await resolveAccessibleImageSource({ pageId: "author", cover: "1" }, notion, sources), null);
  assert.equal(await resolveAccessibleImageSource({ pageId: "author", property: "document" }, notion, sources), null);
  pages.author.archived = true;
  assert.equal(await resolveAccessibleImageSource({ pageId: "author", property: "avatar" }, notion, sources), null);
});

test("missing Notion access never grants a file capability", async () => {
  await assert.rejects(resolveAccessibleImageSource({ pageId: "post" }, client({}), sources));
});

test("tampered image references fail before loading the Notion client", async () => {
  const previous = process.env.NOTION_IMAGE_SIGNING_SECRET;
  process.env.NOTION_IMAGE_SIGNING_SECRET = "security-regression-test-only";
  try {
    const params = new URL(signedNotionImagePath({ pageId: "post", property: "thumbnail" }), "https://example.test").searchParams;
    assert.equal(hasValidNotionImageSignature(params), true);
    params.set("pageId", "private-page");
    assert.equal(hasValidNotionImageSignature(params), false);
    assert.equal(await resolveNotionImageUrl(params), "");
  } finally {
    if (previous === undefined) delete process.env.NOTION_IMAGE_SIGNING_SECRET;
    else process.env.NOTION_IMAGE_SIGNING_SECRET = previous;
  }
});
