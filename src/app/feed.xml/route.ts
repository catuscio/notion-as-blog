import { Feed } from "feed";
import { brand } from "@/config/brand";
import { getListedPosts } from "@/lib/notion/contentCatalog";
import { getContentDate, latestDateAmong } from "@/lib/contentDate";

export async function GET() {
  const posts = await getListedPosts();
  const feed = new Feed({
    title: brand.name,
    description: brand.description,
    id: brand.url,
    link: brand.url,
    language: brand.lang,
    copyright: `© ${brand.since} ${brand.name}`,
    updated: latestDateAmong(posts),
    image: `${brand.url}${brand.logo.png}`,
    favicon: `${brand.url}/favicon.ico`,
  });

  posts.forEach((post) => {
    feed.addItem({
      title: post.title,
      id: `${brand.url}/${post.slug}`,
      link: `${brand.url}/${post.slug}`,
      description: post.summary,
      content: post.summary,
      date: getContentDate(post),
      category: post.category
        ? [{ name: post.category }]
        : [],
      author: post.author
        ? post.author.split(",").map((name) => ({ name: name.trim() })).filter((author) => author.name)
        : [],
    });
  });

  return new Response(feed.rss2(), {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": `public, max-age=${brand.cache.feedTtl}, s-maxage=${brand.cache.feedTtl}`,
    },
  });
}
