import type { Metadata } from "next";
import { brand } from "@/config/brand";

interface ListingMetadataOptions {
  title: string;
  page?: number;
  socialTitle: string;
  description: string;
  url: string;
  openGraphType?: "website" | "profile";
  robots?: Metadata["robots"];
}

export function createListingMetadata({
  title,
  page = 1,
  socialTitle,
  description,
  url,
  openGraphType = "website",
  robots,
}: ListingMetadataOptions): Metadata {
  const pageTitle = page > 1 ? `${title} (${page})` : title;
  const pageSocialTitle = page > 1 ? `${socialTitle} (${page})` : socialTitle;
  return {
    title: pageTitle,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: pageSocialTitle,
      description,
      url,
      siteName: brand.name,
      type: openGraphType,
      images: [{
        url: brand.assets.ogImage,
        width: brand.assets.ogWidth,
        height: brand.assets.ogHeight,
      }],
    },
    twitter: {
      card: "summary_large_image",
      title: pageSocialTitle,
      description,
      images: [brand.assets.ogImage],
    },
    ...(robots && { robots }),
  };
}
