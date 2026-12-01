import { resolveListing, listingUrl, type ListingSearchParams } from "@/lib/listingState";
import { notFound } from "next/navigation";
import { FeedPageHeader } from "@/components/feed/FeedPageHeader";
import { FeedPostList } from "@/components/feed/FeedPostList";
import { BreadcrumbJsonLd, SeriesJsonLd } from "@/components/seo/JsonLd";
import { getListedPosts } from "@/lib/notion/contentCatalog";
import { getFeedData } from "@/lib/notion/getFeedData";
import { brand } from "@/config/brand";
import { copy } from "@/config/copy";
import { safeDecode } from "@/lib/safeDecode";
import { createListingMetadata } from "@/lib/listingMetadata";
import type { Metadata } from "next";

type Props = {
  searchParams: Promise<ListingSearchParams>;
  params: Promise<{ name: string }>;
};

// Series names come from Notion content and can be very long. Avoid build-time
// static prerender output paths exceeding filesystem filename limits.
export const dynamic = "force-dynamic";

async function getSeriesData({ params, searchParams }: Props) {
  const { name } = await params;
  const decoded = safeDecode(name);
  const seriesUrl = `${brand.url}/series/${encodeURIComponent(decoded)}`;

  const allPosts = await getListedPosts();
  const posts = allPosts
    .filter((post) => post.series === decoded)
    .sort((a, b) => a.date.localeCompare(b.date));
  const listing = resolveListing(posts, await searchParams, brand.postsPerPage);
  if (!listing) notFound();
  const description = copy.series.description(decoded, brand.name, posts.length);

  return { decoded, posts, listing, seriesUrl, description };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { decoded, posts, listing, seriesUrl, description } = await getSeriesData(props);
  return createListingMetadata({
    title: `${decoded} — ${copy.series.label}`,
    socialTitle: `${decoded} — ${copy.series.label} — ${brand.name}`,
    description,
    url: listingUrl(seriesUrl, listing),
    page: listing.page,
    robots: listing.tag || posts.length < 2 ? { index: false, follow: true } : undefined,
  });
}

export default async function SeriesPage(props: Props) {
  const { decoded, posts, listing, seriesUrl, description } = await getSeriesData(props);
  const { tags, authorsMap } = await getFeedData(posts);

  return (
    <div className="sg-content-limiter py-12">
      <SeriesJsonLd
        name={decoded}
        url={seriesUrl}
        description={description}
        posts={posts}
      />
      <BreadcrumbJsonLd items={[
        { name: copy.footer.home, url: brand.url },
        { name: decoded, url: seriesUrl },
      ]} />
      <FeedPageHeader title={decoded} count={posts.length} />
      <FeedPostList listing={listing} tags={tags} authorsMap={authorsMap} />
    </div>
  );
}
