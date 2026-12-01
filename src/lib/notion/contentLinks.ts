import type { ContentItem } from "@/types";
import type { NotionBlockWithChildren } from "./types";

type PublicPageLink = { href: string; title: string };
type ContentLinkTargets = Map<string, PublicPageLink | null>;

function normalizeId(id: string) {
  return id.replace(/-/g, "").toLowerCase();
}

export function createContentLinkTargets(items: ContentItem[]): ContentLinkTargets {
  return new Map(items.map((item) => [normalizeId(item.id), item.status === "Public"
    ? { href: `/${encodeURIComponent(item.slug)}`, title: item.title }
    : null]));
}

function notionPageId(href: string): string | null {
  try {
    const url = new URL(href, "https://www.notion.so");
    if (url.protocol !== "https:" || !(url.hostname === "notion.so" || url.hostname.endsWith(".notion.so")
      || url.hostname === "notion.site" || url.hostname.endsWith(".notion.site"))) return null;
    const segment = url.pathname.split("/").pop() ?? "";
    const id = segment.match(/([0-9a-f]{32}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i)?.[1];
    return id ? normalizeId(id) : null;
  } catch {
    return null;
  }
}

export type LinkedNotionBlock = NotionBlockWithChildren & { publicPageLink?: PublicPageLink };

/** Clone API data so request-specific link resolution never mutates cached blocks. */
export function resolveContentLinks(blocks: NotionBlockWithChildren[], targets: ContentLinkTargets): LinkedNotionBlock[] {
  function rewrite(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(rewrite);
    if (!value || typeof value !== "object") return value;
    const source = value as Record<string, unknown>;
    const result = Object.fromEntries(Object.entries(source).map(([key, item]) => [key, rewrite(item)]));
    if (typeof source.plain_text !== "string") return result;

    const mention = source.mention as { type?: string; page?: { id: string } } | undefined;
    const mentionId = mention?.type === "page" ? mention.page?.id : undefined;
    const id = mentionId ? normalizeId(mentionId) : typeof source.href === "string" ? notionPageId(source.href) : null;
    if (!id) return result;
    const target = targets.get(id);
    if (target) {
      result.href = target.href;
    } else if (mentionId || targets.has(id)) {
      // Unknown page mentions and known non-public pages remain unlinked text.
      result.href = null;
    } else {
      // An explicit external Notion link may be a template or unrelated public document.
      return result;
    }
    if (source.type === "text" && result.text && typeof result.text === "object") {
      result.text = { ...result.text, link: result.href ? { url: result.href } : null };
    }
    return result;
  }

  return blocks.map((block) => {
    const { children, ...fields } = block;
    const cloned = rewrite(fields) as LinkedNotionBlock;
    if (children) cloned.children = resolveContentLinks(children, targets);
    const pageId = block.type === "child_page" ? block.id
      : block.type === "link_to_page" && block.link_to_page.type === "page_id" ? block.link_to_page.page_id : null;
    if (pageId) {
      const target = targets.get(normalizeId(pageId));
      if (target) cloned.publicPageLink = target;
    }
    return cloned;
  });
}
