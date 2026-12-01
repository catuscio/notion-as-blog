import assert from "node:assert/strict";
import test from "node:test";
import { selectDetailAccessiblePosts, selectDetailAccessiblePages, selectAccessibleContent } from "../src/lib/notion/contentQueries.ts";

const items = ["Post", "Page"].flatMap((type) => ["Public", "PublicOnDetail", "Draft", "Private"].map((status) => ({
  id: `${type}-${status}`, slug: `${type}-${status}`, type, status,
})));
const catalog = {
  detailAccessiblePosts: selectDetailAccessiblePosts(items),
  detailAccessiblePages: selectDetailAccessiblePages(items),
};

test("detail lookup preserves public and direct-only Post/Page access without exposing drafts", () => {
  for (const item of items) {
    assert.equal(selectAccessibleContent(catalog, item.slug), ["Public", "PublicOnDetail"].includes(item.status) ? item : undefined);
  }
  assert.equal(selectAccessibleContent(catalog, "missing"), undefined);
  assert.equal(selectAccessibleContent(catalog, "post-public"), undefined);
});

test("lookup preserves post-first identity and leaves catalog order unchanged", () => {
  const post = { slug: "same", type: "Post" };
  const page = { slug: "same", type: "Page" };
  const duplicateCatalog = { detailAccessiblePosts: [post], detailAccessiblePages: [page] };
  const before = JSON.stringify(duplicateCatalog);
  assert.equal(selectAccessibleContent(duplicateCatalog, "same"), post);
  assert.equal(JSON.stringify(duplicateCatalog), before);
  assert.equal(selectAccessibleContent({ detailAccessiblePosts: [], detailAccessiblePages: [page] }, "same"), page);
});
