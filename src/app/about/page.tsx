import { notFound } from "next/navigation";
import { getContentDetail } from "@/lib/notion/contentDetail";
import { getContentCatalog } from "@/lib/notion/contentCatalog";
import { selectAccessibleContent } from "@/lib/notion/contentQueries";
import { NotionRenderer } from "@/components/detail/NotionRenderer";
import { brand } from "@/config/brand";
import { getContentRobots } from "@/lib/contentMetadata";
import { createListingMetadata } from "@/lib/listingMetadata";
import { JsonLdScript } from "@/components/seo/JsonLd";
import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const content = selectAccessibleContent(await getContentCatalog(), "about");

  if (!content || content.type !== "Page") {
    return { title: "About" };
  }

  const robots = getContentRobots(content.status);
  return createListingMetadata({
    title: content.title,
    socialTitle: content.title,
    description: content.summary || brand.organization.description || brand.description,
    url: `${brand.url}/about`,
    robots,
  });
}

export default async function AboutPage() {
  const result = await getContentDetail("about");

  if (!result || result.content.type !== "Page") notFound();

  const { content, blocks } = result;

  return (
    <div className="w-full max-w-[720px] mx-auto px-6 py-12">
      {content.status === "Public" && <JsonLdScript data={{
        "@context": "https://schema.org",
        "@type": "AboutPage",
        "@id": `${brand.url}/about`,
        url: `${brand.url}/about`,
        name: content.title,
        description: content.summary || brand.organization.description || brand.description,
        inLanguage: brand.lang,
      }} />}
      <h1 className="text-3xl font-bold tracking-tight mb-8">{content.title}</h1>
      <NotionRenderer blocks={blocks} />
    </div>
  );
}
