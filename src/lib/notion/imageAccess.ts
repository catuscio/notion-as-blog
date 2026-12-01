import type { Client } from "@notionhq/client";
import type { BlockObjectResponse, PageObjectResponse } from "@notionhq/client/build/src/api-endpoints";
import { getProp, getSelectValue } from "./propertyHelpers";

export type ImageReference = Partial<Record<"blockId" | "cover" | "pageId" | "property", string>>;

type ImageSource = { kind: "page"; page: PageObjectResponse } | { kind: "block"; block: BlockObjectResponse };
type ImageDataSources = { dataSourceId: string; authorsDataSourceId: string };
type NotionImageClient = Pick<Client, "pages" | "blocks">;

function sameId(left: string, right: string) {
  return Boolean(right) && left.replaceAll("-", "").toLowerCase() === right.replaceAll("-", "").toLowerCase();
}

function isAccessiblePage(page: PageObjectResponse, sources: ImageDataSources, authorAvatar: boolean) {
  if (page.archived || page.in_trash || page.parent.type !== "data_source_id") return false;
  const sourceId = page.parent.data_source_id;
  if (sameId(sourceId, sources.dataSourceId)) {
    const status = getSelectValue(getProp(page.properties, "status"));
    const type = getSelectValue(getProp(page.properties, "type"));
    return (status === "Public" || status === "PublicOnDetail") && (!type || type === "Post" || type === "Page");
  }
  return authorAvatar && sameId(sourceId, sources.authorsDataSourceId);
}

export async function resolveAccessibleImageSource(
  reference: ImageReference,
  client: NotionImageClient,
  sources: ImageDataSources,
): Promise<ImageSource | null> {
  if (reference.blockId) {
    const source = await client.blocks.retrieve({ block_id: reference.blockId });
    if (!("type" in source)) return null;
    let block = source;
    const visited = new Set<string>();
    for (let depth = 0; depth < 32; depth += 1) {
      if (block.archived || block.in_trash || visited.has(block.id)) return null;
      visited.add(block.id);
      if (block.parent.type === "page_id") {
        const page = await client.pages.retrieve({ page_id: block.parent.page_id });
        return "properties" in page && isAccessiblePage(page, sources, false)
          ? { kind: "block", block: source }
          : null;
      }
      if (block.parent.type !== "block_id") return null;
      const parent = await client.blocks.retrieve({ block_id: block.parent.block_id });
      if (!("type" in parent)) return null;
      block = parent;
    }
    return null;
  }
  if (!reference.pageId) return null;
  const page = await client.pages.retrieve({ page_id: reference.pageId });
  const authorAvatar = reference.property?.toLowerCase() === "avatar" && reference.cover !== "1";
  return "properties" in page && isAccessiblePage(page, sources, authorAvatar)
    ? { kind: "page", page }
    : null;
}
