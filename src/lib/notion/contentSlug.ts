import type { ContentItem } from "@/types";

const reservedSlugs = new Set([
  "api", "_next", "search", "page", "category", "tag", "author", "series",
  "robots.txt", "sitemap.xml", "feed.xml", "favicon.ico", "icon", "apple-icon",
  "opengraph-image", "twitter-image", "fonts", "icons", "logo.png", "logo.svg",
  "opengraph_main.png",
]);

export function assertContentSlug(slug: string, type: ContentItem["type"]): void {
  if (!slug || /[\s/\\?#%<>&"\u0000-\u001f\u007f]/u.test(slug) || slug === "." || slug === "..") {
    throw new Error(`Invalid content slug ${JSON.stringify(slug)}: use one unescaped URL segment`);
  }
  if (reservedSlugs.has(slug) || (slug === "about" && type !== "Page")) {
    throw new Error(`Reserved content slug ${JSON.stringify(slug)}`);
  }
}

export function assertUniqueContentSlugs(items: ContentItem[]): void {
  const idsBySlug = new Map<string, string>();
  for (const item of items) {
    if (item.status !== "Public" && item.status !== "PublicOnDetail") continue;
    assertContentSlug(item.slug, item.type);
    const existing = idsBySlug.get(item.slug);
    if (existing) {
      throw new Error(`Duplicate content slug ${JSON.stringify(item.slug)} on pages ${existing} and ${item.id}`);
    }
    idsBySlug.set(item.slug, item.id);
  }
}
