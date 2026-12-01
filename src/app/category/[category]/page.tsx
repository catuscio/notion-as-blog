import { resolveListing, listingUrl, type ListingSearchParams } from "@/lib/listingState";
import { notFound } from "next/navigation";
import { FeedPageHeader } from "@/components/feed/FeedPageHeader";
import { FeedPostList } from "@/components/feed/FeedPostList";
import { BlogJsonLd, BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { getListedPosts } from "@/lib/notion/contentCatalog";
import { filterPostsByCategory } from "@/lib/notion/contentQueries";
import { getFeedData } from "@/lib/notion/getFeedData";
import { createListingMetadata } from "@/lib/listingMetadata";
import { brand, getCategoryBySlug } from "@/config/brand";
import { copy } from "@/config/copy";
import type { Metadata } from "next";

type Props = {
  searchParams: Promise<ListingSearchParams>;
  params: Promise<{ category: string }>;
};

async function getCategoryData({ params, searchParams }: Props) {
  const { category } = await params;
  const cat = getCategoryBySlug(category);
  if (!cat) notFound();

  const posts = filterPostsByCategory(await getListedPosts(), cat.name);
  const listing = resolveListing(posts, await searchParams, brand.postsPerPage);
  if (!listing) notFound();

  const categoryUrl = `${brand.url}/category/${cat.slug}`;
  return { cat, posts, listing, categoryUrl };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { cat, posts, listing, categoryUrl } = await getCategoryData(props);
  return createListingMetadata({
    title: cat.name,
    socialTitle: `${cat.name} — ${brand.name}`,
    description: cat.description,
    url: listingUrl(categoryUrl, listing),
    page: listing.page,
    robots: listing.tag || posts.length === 0 ? { index: false, follow: true } : undefined,
  });
}

// Query pagination must render per request; Notion data retains its shared cache.
export const dynamic = "force-dynamic";

export default async function CategoryPage(props: Props) {
  const { cat, posts, listing, categoryUrl } = await getCategoryData(props);
  const { tags, authorsMap } = await getFeedData(posts);

  return (
    <div className="sg-content-limiter py-12">
      <BlogJsonLd url={listingUrl(categoryUrl, listing)} name={`${cat.name} — ${brand.name}`} description={cat.description} />
      <BreadcrumbJsonLd items={[
        { name: copy.footer.home, url: brand.url },
        { name: cat.name, url: categoryUrl },
      ]} />
      <FeedPageHeader title={cat.name} count={posts.length} />
      <FeedPostList
        listing={listing}
        tags={tags}
        authorsMap={authorsMap}
        asLinks
        allHref={`/category/${cat.slug}`}
      />
    </div>
  );
}
