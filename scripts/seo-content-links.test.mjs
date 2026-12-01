import assert from "node:assert/strict";
import test from "node:test";
import { assertContentSlug, assertUniqueContentSlugs } from "../src/lib/notion/contentSlug.ts";
import { createContentLinkTargets, resolveContentLinks } from "../src/lib/notion/contentLinks.ts";

const publicId = "11111111-1111-1111-1111-111111111111";
const hiddenId = "22222222-2222-2222-2222-222222222222";
const item = (id, slug, status = "Public", type = "Post") => ({ id, slug, status, type, title: slug });
const text = (href) => ({ type: "text", plain_text: "Read this", href, text: { content: "Read this", link: { url: href } } });
const paragraph = (rich_text) => ({ id: "paragraph", type: "paragraph", paragraph: { rich_text } });

test("accessible slugs reject URL delimiters, reserved routes and collisions without rejecting drafts", () => {
  for (const slug of ["a&b", "a<b", "a>b", "a/b", "a?b", "a#b", "a%2fb", "a\\b", "a b", "\na", ".", "..", "", "search", "api", "sitemap.xml", "about"]) {
    assert.throws(() => assertContentSlug(slug, "Post"), /slug/);
  }
  assert.doesNotThrow(() => assertContentSlug("한국어-제목", "Post"));
  assert.doesNotThrow(() => assertContentSlug("about", "Page"));
  assert.throws(() => assertUniqueContentSlugs([item(publicId, "same"), item(hiddenId, "same", "PublicOnDetail")]), /Duplicate/);
  assert.doesNotThrow(() => assertUniqueContentSlugs([item(publicId, "same"), item(hiddenId, "same", "Draft"), item("draft", "invalid/slug", "Draft")]));
});

test("public page blocks become links, nonpublic targets never gain links", () => {
  for (const status of ["PublicOnDetail", "Draft", "Private"]) {
    const targets = createContentLinkTargets([item(publicId, "public"), item(hiddenId, "hidden", status)]);
    const blocks = [publicId, hiddenId].map((id) => ({ id: "link", type: "link_to_page", link_to_page: { type: "page_id", page_id: id } }));
    const output = resolveContentLinks(blocks, targets);
    assert.deepEqual(output[0].publicPageLink, { href: "/public", title: "public" });
    assert.equal(output[1].publicPageLink, undefined);
    assert.equal(JSON.stringify(output).includes('"/hidden"'), false);
  }
});

test("child pages, nested rich text and mentions resolve without mutating API data", () => {
  const targets = createContentLinkTargets([item(publicId, "한국어-페이지", "Public", "Page"), item(hiddenId, "hidden", "Private")]);
  const href = `https://workspace.notion.site/Some-title-${publicId.replaceAll("-", "")}?pvs=4`;
  const child = paragraph([text(href), text(`https://www.notion.so/${hiddenId}`),
    { type: "mention", plain_text: "Page", href: null, mention: { type: "page", page: { id: publicId } } }]);
  const source = [{ id: publicId, type: "child_page", child_page: { title: "Page" }, children: [child] }];
  const before = JSON.stringify(source);
  const output = resolveContentLinks(source, targets);
  assert.equal(output[0].publicPageLink.href, `/${encodeURIComponent("한국어-페이지")}`);
  const rich = output[0].children[0].paragraph.rich_text;
  assert.equal(rich[0].href, output[0].publicPageLink.href);
  assert.equal(rich[0].text.link.url, rich[0].href);
  assert.equal(rich[1].href, null);
  assert.equal(rich[1].text.link, null);
  assert.equal(rich[2].href, rich[0].href);
  assert.equal(JSON.stringify(source), before);
});

test("unrelated external templates remain links; unknown mentions and forged Notion hosts are not mapped", () => {
  const targets = createContentLinkTargets([item(publicId, "public")]);
  const external = `https://example.notion.site/${hiddenId}`;
  const forged = `https://notion.so.evil.example/${publicId}`;
  const output = resolveContentLinks([paragraph([text(external), text(forged),
    { type: "mention", plain_text: "Unknown", href: external, mention: { type: "page", page: { id: hiddenId } } }])], targets);
  const rich = output[0].paragraph.rich_text;
  assert.equal(rich[0].href, external);
  assert.equal(rich[1].href, forged);
  assert.equal(rich[2].href, null);
});
