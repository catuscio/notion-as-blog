import { ArticleJsonLd, BreadcrumbJsonLd, JsonLdScript } from "@/components/seo/JsonLd";
import { brand, getCategorySlug } from "@/config/brand";
import { copy } from "@/config/copy";
import type { ContentItem, Author } from "@/types";

export function PostJsonLd({
  post,
  authors,
  wordCount,
  readingTime,
  seriesPosts,
}: {
  post: ContentItem;
  authors: Author[];
  wordCount?: number;
  readingTime?: number;
  seriesPosts?: ContentItem[];
}) {
  const postUrl = `${brand.url}/${post.slug}`;
  const categorySlug = post.category ? getCategorySlug(post.category) : undefined;

  const seriesName = post.series ?? undefined;
  const seriesUrl = seriesName
    ? `${brand.url}/series/${encodeURIComponent(seriesName)}`
    : undefined;
  const positionInSeries =
    seriesName && seriesPosts && seriesPosts.length > 0
      ? seriesPosts.findIndex((p) => p.id === post.id) + 1
      : undefined;

  const breadcrumbItems = [
    { name: copy.footer.home, url: brand.url },
    ...(post.category && categorySlug
      ? [{ name: post.category, url: `${brand.url}/category/${categorySlug}` }]
      : []),
    { name: post.title, url: postUrl },
  ];

  const authorData = authors.length > 0
    ? authors.map((a) => ({
        name: a.name,
        url: `${brand.url}/author/${encodeURIComponent(a.name)}`,
        image: a.avatar || undefined,
        jobTitle: a.role || undefined,
      }))
    : post.author.split(",").map((name) => name.trim()).filter(Boolean).map((name) => ({ name }));

  return (
    <>
      {post.type === "Page" ? (
        <JsonLdScript data={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          "@id": postUrl,
          url: postUrl,
          name: post.title,
          description: post.summary,
          inLanguage: brand.lang,
          ...(post.lastEditedTime && { dateModified: post.lastEditedTime }),
        }} />
      ) : <ArticleJsonLd
        title={post.title}
        description={post.summary}
        url={postUrl}
        datePublished={post.date}
        dateModified={post.lastEditedTime}
        authors={authorData}
        image={post.thumbnail || `${brand.url}${brand.assets.ogImage}`}
        tags={post.tags}
        wordCount={wordCount}
        readingTimeMinutes={readingTime}
        seriesName={seriesName}
        seriesUrl={seriesUrl}
        positionInSeries={positionInSeries && positionInSeries > 0 ? positionInSeries : undefined}
      />}
      <BreadcrumbJsonLd items={breadcrumbItems} />
    </>
  );
}
