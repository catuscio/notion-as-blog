"use client";

import { PostCard } from "./PostCard";
import { TagFilter } from "./TagFilter";
import { QueryPagination } from "@/components/common/QueryPagination";
import { EmptyState } from "@/components/common/EmptyState";
import { brand } from "@/config/brand";
import { copy } from "@/config/copy";
import { resolveAuthors } from "@/lib/resolveAuthors";
import { useRouter, usePathname } from "next/navigation";
import type { ListingState } from "@/lib/listingState";
import type { AuthorSummary } from "@/types";

export function FeedPostList({
  listing,
  tags,
  authorsMap,
  asLinks,
  allHref,
  initialTag,
}: {
  listing: ListingState;
  tags: string[];
  authorsMap?: Record<string, AuthorSummary>;
  asLinks?: boolean;
  allHref?: string;
  initialTag?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { posts, page, tag: activeTag, total, query } = listing;
  function setActiveTag(tag: string | null) {
    const params = new URLSearchParams();
    if (tag) params.set("tag", tag);
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  const displayTag = asLinks ? (initialTag ?? null) : activeTag;

  return (
    <>
      {tags.length > 0 && (
        <TagFilter
          tags={tags}
          activeTag={displayTag}
          onTagClick={setActiveTag}
          asLinks={asLinks}
          allHref={allHref}
        />
      )}
      <section className="flex flex-col mt-4">
        {posts.length === 0 ? (
          <EmptyState message={copy.noPostsFilter} />
        ) : (
          posts.map((post) => (
            <PostCard key={post.id} post={post} authors={resolveAuthors(post, authorsMap)} />
          ))
        )}
      </section>
      <QueryPagination
        totalItems={total}
        itemsPerPage={brand.postsPerPage}
        currentPage={page}
        query={query}
      />
    </>
  );
}
