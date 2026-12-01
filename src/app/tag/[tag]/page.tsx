import { resolveListing, listingUrl, type ListingSearchParams } from "@/lib/listingState";
import { notFound } from "next/navigation";
import { FeedPageHeader } from "@/components/feed/FeedPageHeader";
import { FeedPostList } from "@/components/feed/FeedPostList";
import { BlogJsonLd, BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { getListedPosts } from "@/lib/notion/contentCatalog";
import { getVisibleTagCounts } from "@/lib/notion/getTagCounts";
import { getFeedData } from "@/lib/notion/getFeedData";
import { brand } from "@/config/brand";
import { copy } from "@/config/copy";
import { safeDecode } from "@/lib/safeDecode";
import { createListingMetadata } from "@/lib/listingMetadata";
import type { Metadata } from "next";

type Props = {
  searchParams: Promise<ListingSearchParams>;
  params: Promise<{ tag: string }>;
};

async function getTagData({ params, searchParams }: Props) {
  const { tag } = await params;
  const decoded = safeDecode(tag);
  const tagUrl = `${brand.url}/tag/${encodeURIComponent(decoded)}`;

  const allPosts = await getListedPosts();
  const posts = allPosts.filter((p) => p.tags.includes(decoded));
  const listing = resolveListing(posts, await searchParams, brand.postsPerPage);
  if (!listing) notFound();
  const description = copy.tag.description(brand.name, decoded, posts.length);

  return { decoded, allPosts, posts, listing, tagUrl, description };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { decoded, posts, listing, tagUrl, description } = await getTagData(props);
  return createListingMetadata({
    title: `#${decoded}`,
    socialTitle: `#${decoded} — ${brand.name}`,
    description,
    url: listingUrl(tagUrl, listing),
    page: listing.page,
    robots: listing.tag || posts.length <= 2 ? { index: false, follow: true } : undefined,
  });
}

export async function generateStaticParams() {
  const posts = await getListedPosts();
  const tags = getVisibleTagCounts(posts);
  return tags
    .filter((t) => posts.filter((p) => p.tags.includes(t.name)).length > 2)
    .map((t) => ({ tag: t.name }));
}

export default async function TagPage(props: Props) {
  const { decoded, allPosts, posts, listing, tagUrl, description } = await getTagData(props);
  const { tags, authorsMap } = await getFeedData(allPosts);

  return (
    <div className="sg-content-limiter py-12">
      <BlogJsonLd url={listingUrl(tagUrl, listing)} name={`#${decoded} — ${brand.name}`} description={description} />
      <BreadcrumbJsonLd items={[
        { name: copy.footer.home, url: brand.url },
        { name: `#${decoded}`, url: tagUrl },
      ]} />
      <FeedPageHeader title={`#${decoded}`} count={posts.length} />
      <FeedPostList
        listing={listing}
        tags={tags}
        authorsMap={authorsMap}
        asLinks
        allHref="/"
        initialTag={decoded}
      />
    </div>
  );
}
