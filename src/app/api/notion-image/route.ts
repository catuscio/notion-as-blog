import { NextRequest, NextResponse } from "next/server";
import { fetchPublicHttpUrl } from "@/lib/security/serverFetch";
import { notionFileResponseHeaders } from "@/lib/security/fileResponse";
import {
  hasValidNotionImageSignature,
  isAllowedNotionFileUrl,
  resolveNotionImageUrl,
} from "@/lib/notion/imageProxy";

export const dynamic = "force-dynamic";

const MAX_SAFE_CACHE_SECONDS = 3300;
const DEFAULT_CACHE_SECONDS = MAX_SAFE_CACHE_SECONDS;
const DEFAULT_STALE_SECONDS = 60;
const FILE_TRANSFER_TIMEOUT_MS = 5 * 60 * 1000;

function notionImageCacheSeconds() {
  const value = Number(process.env.NOTION_IMAGE_CACHE_SECONDS);
  if (!Number.isFinite(value)) return DEFAULT_CACHE_SECONDS;
  return Math.max(0, Math.min(Math.floor(value), MAX_SAFE_CACHE_SECONDS));
}

function cacheHeaders() {
  const headers = new Headers();
  const maxAge = notionImageCacheSeconds();

  if (maxAge === 0) {
    headers.set("Cache-Control", "private, no-store");
    return headers;
  }

  const sharedCache = `public, s-maxage=${maxAge}, stale-while-revalidate=${DEFAULT_STALE_SECONDS}`;
  headers.set("Cache-Control", "public, max-age=0, must-revalidate");
  headers.set("CDN-Cache-Control", sharedCache);
  headers.set("Vercel-CDN-Cache-Control", sharedCache);
  return headers;
}

async function proxyFile(url: string, signal: AbortSignal) {
  if (!isAllowedNotionFileUrl(url)) {
    return new NextResponse("Unsupported Notion file URL", { status: 400 });
  }

  const response = await fetchPublicHttpUrl(url, { signal }, FILE_TRANSFER_TIMEOUT_MS);
  if (!response?.ok || !response.body) {
    await response?.body?.cancel();
    return new NextResponse("Failed to fetch Notion file", { status: 502 });
  }

  const headers = notionFileResponseHeaders(response.headers.get("Content-Type"));
  cacheHeaders().forEach((value, key) => headers.set(key, value));

  return new NextResponse(response.body, {
    status: 200,
    headers,
  });
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  if (!hasValidNotionImageSignature(searchParams)) {
    return new NextResponse("Invalid image signature", { status: 403 });
  }

  try {
    const url = await resolveNotionImageUrl(searchParams);
    return url ? await proxyFile(url, request.signal) : new NextResponse("Notion file not found", { status: 404 });
  } catch (error) {
    console.error("[api/notion-image] Error:", error);
    return new NextResponse("Failed to resolve Notion file", { status: 502 });
  }
}
