import type { ContentItem } from "@/types";

export type ListingSearchParams = Record<string, string | string[] | undefined>;

export interface ListingState {
  page: number;
  tag: string | null;
  posts: ContentItem[];
  total: number;
  query: string;
}

export function resolveListing(
  posts: ContentItem[],
  searchParams: ListingSearchParams,
  pageSize: number,
): ListingState | null {
  const rawPage = searchParams.page;
  const rawTag = searchParams.tag;
  if (Array.isArray(rawPage) || Array.isArray(rawTag)) return null;
  if (rawPage !== undefined && !/^[1-9]\d*$/.test(rawPage)) return null;
  const page = rawPage === undefined ? 1 : Number(rawPage);
  const tag = rawTag || null;
  const filtered = tag ? posts.filter((post) => post.tags.includes(tag)) : posts;
  if (!Number.isSafeInteger(page) || page > Math.max(1, Math.ceil(filtered.length / pageSize))) {
    return null;
  }
  const query = new URLSearchParams();
  if (tag) query.set("tag", tag);
  if (page > 1) query.set("page", String(page));
  return {
    page,
    tag,
    posts: filtered.slice((page - 1) * pageSize, page * pageSize),
    total: filtered.length,
    query: query.toString(),
  };
}

export function listingUrl(baseUrl: string, listing: ListingState): string {
  return listing.query ? `${baseUrl}?${listing.query}` : baseUrl;
}
