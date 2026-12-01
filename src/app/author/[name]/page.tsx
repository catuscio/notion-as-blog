import { resolveListing, listingUrl, type ListingSearchParams } from "@/lib/listingState";
import { notFound } from "next/navigation";
import { AuthorHeader } from "@/components/feed/AuthorHeader";
import { FeedPostList } from "@/components/feed/FeedPostList";
import { PersonJsonLd, BreadcrumbJsonLd } from "@/components/seo/JsonLd";
import { getListedPosts } from "@/lib/notion/contentCatalog";
import { getAllAuthors, getOptionalAllAuthors } from "@/lib/notion/getAuthors";
import { getFeedData } from "@/lib/notion/getFeedData";
import { filterPostsByAuthor } from "@/lib/notion/contentQueries";
import { brand } from "@/config/brand";
import { copy } from "@/config/copy";
import { safeDecode } from "@/lib/safeDecode";
import { createListingMetadata } from "@/lib/listingMetadata";
import type { Metadata } from "next";

type Props = {
  searchParams: Promise<ListingSearchParams>;
  params: Promise<{ name: string }>;
};

async function getAuthorData({ params, searchParams }: Props) {
  const { name } = await params;
  const decoded = safeDecode(name);
  const authors = await getAllAuthors();
  const author = authors.find((candidate) => candidate.name === decoded);
  if (!author) notFound();

  const allPosts = await getListedPosts();
  const posts = filterPostsByAuthor(allPosts, author.peopleIds);
  const listing = resolveListing(posts, await searchParams, brand.postsPerPage);
  if (!listing) notFound();

  const authorUrl = `${brand.url}/author/${encodeURIComponent(author.name)}`;
  const description = author.bio || copy.author.descriptionFallback(brand.name, author.name);

  return { author, posts, listing, authorUrl, description };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { author, posts, listing, authorUrl, description } = await getAuthorData(props);
  return createListingMetadata({
    title: author.name,
    socialTitle: `${author.name} — ${brand.name}`,
    description,
    url: listingUrl(authorUrl, listing),
    page: listing.page,
    openGraphType: "profile",
    robots: listing.tag || posts.length <= 2 ? { index: false, follow: true } : undefined,
  });
}

export async function generateStaticParams() {
  const authors = await getOptionalAllAuthors();
  return authors.map((a) => ({ name: a.name }));
}

export default async function AuthorPage(props: Props) {
  const { author, posts, listing, authorUrl } = await getAuthorData(props);
  const { tags, authorsMap } = await getFeedData(posts);

  const sameAs = Object.values(author.socials).filter(Boolean) as string[];

  return (
    <div className="sg-content-limiter py-12">
      <PersonJsonLd
        name={author.name}
        url={authorUrl}
        image={author.avatar || undefined}
        jobTitle={author.role || undefined}
        description={author.bio || undefined}
        sameAs={sameAs}
      />
      <BreadcrumbJsonLd items={[
        { name: copy.footer.home, url: brand.url },
        { name: author.name, url: authorUrl },
      ]} />
      <AuthorHeader author={author} />
      <FeedPostList listing={listing} tags={tags} authorsMap={authorsMap} />
    </div>
  );
}
