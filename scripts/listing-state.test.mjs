import assert from "node:assert/strict";
import test from "node:test";
import { resolveListing, listingUrl } from "../src/lib/listingState.ts";
import { createListingMetadata } from "../src/lib/listingMetadata.ts";

const posts = Array.from({ length: 25 }, (_, i) => ({ slug: `post-${i + 1}`, tags: i % 2 ? ["한글 태그"] : ["Other"] }));

test("direct second-page request selects distinct posts and its own canonical", () => {
  const listing = resolveListing(posts, { page: "2", utm_source: "test" }, 10);
  assert.deepEqual(listing.posts.map(p => p.slug), posts.slice(10, 20).map(p => p.slug));
  assert.equal(listing.total, 25);
  assert.equal(listing.page, 2);
  assert.equal(listingUrl("https://example.com/category/dev", listing), "https://example.com/category/dev?page=2");
  const metadata = createListingMetadata({ title: "Dev", socialTitle: "Dev Blog", description: "Development", url: listingUrl("https://example.com/category/dev", listing), page: listing.page });
  assert.equal(metadata.title, "Dev (2)");
  assert.equal(metadata.alternates.canonical, metadata.openGraph.url);
});

test("filters are applied before pagination and survive canonical encoding", () => {
  const listing = resolveListing(posts, { page: "2", tag: "한글 태그" }, 10);
  assert.deepEqual(listing.posts.map(p => p.slug), ["post-22", "post-24"]);
  assert.equal(listing.total, 12);
  const url = new URL(listingUrl("https://example.com/author/A", listing));
  assert.equal(url.searchParams.get("tag"), "한글 태그");
  assert.equal(url.searchParams.get("page"), "2");
});

test("invalid, ambiguous and out-of-range pages are rejected", () => {
  for (const page of ["0", "-1", "1.5", "1e1", "01", "", "Infinity", "9007199254740993", "4", ["1", "2"]]) {
    assert.equal(resolveListing(posts, { page }, 10), null, JSON.stringify(page));
  }
  assert.equal(resolveListing(posts, { tag: ["A", "B"] }, 10), null);
  assert.equal(resolveListing(posts, { tag: "missing", page: "2" }, 10), null);
});

test("empty archives and filters have one valid empty page, and page one canonical omits page", () => {
  const listing = resolveListing([], { page: "1" }, 10);
  assert.deepEqual(listing.posts, []);
  assert.equal(listingUrl("https://example.com/category/empty", listing), "https://example.com/category/empty");
  assert.equal(resolveListing([], { page: "2" }, 10), null);
});
