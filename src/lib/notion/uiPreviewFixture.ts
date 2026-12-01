import type { ContentItem, Author } from "@/types";
import { getListedPostsByDate, selectDetailAccessiblePosts, selectListedPages, selectDetailAccessiblePages } from "./contentQueries";
import type { ContentCatalog } from "./contentCatalog";
import type { NotionBlockWithChildren } from "./types";

// Local visual QA data. Enable only with BLOG_UI_PREVIEW=1 and NOTION_API_KEY=preview.
const base: ContentItem = {
  id: "preview-1",
  title: "Build a Notion-powered blog with a clear publishing workflow",
  slug: "preview-workflow",
  status: "Public",
  type: "Post",
  date: "2026-09-26",
  lastEditedTime: "2026-09-26",
  tags: ["Getting Started", "Guides", "Design"],
  category: "Product",
  series: "Start Here",
  author: "Notion-As-Blog",
  authorIds: [],
  summary: "Explore the content model, publishing states, and responsive reading layout in one practical walkthrough.",
  thumbnail: "",
  fullWidth: false,
  pinned: true,
};

const posts: ContentItem[] = [
  base,
  { ...base, id: "preview-2", slug: "preview-design", title: "A flexible design system for long-form writing", summary: "From navigation to article typography, keep each component readable at every viewport.", tags: ["Design", "Components"], thumbnail: "", pinned: true, date: "2026-09-25" },
  { ...base, id: "preview-3", slug: "preview-korean", title: "한국어 제목과 긴 본문을 위한 반응형 레이아웃", category: "Development", series: null, summary: "좁은 화면에서도 제목과 본문이 자연스럽게 줄바꿈되는지 확인합니다.", tags: ["Guides", "한국어"], thumbnail: "", pinned: false, date: "2026-09-24" },
];

const aboutPage: ContentItem = {
  ...base,
  id: "preview-about",
  title: "About",
  slug: "about",
  type: "Page",
  category: null,
  series: null,
  tags: [],
  pinned: false,
};

// Status sentinels exercise real visibility selectors and direct-link routes.
const linkOnlyPost: ContentItem = {
  ...base,
  id: "preview-link-only",
  slug: "preview-link-only",
  title: "Visibilitysentinel: link-only preview",
  status: "PublicOnDetail",
  tags: [...base.tags, "Visibilitysentinel"],
};
const linkOnlyPage: ContentItem = {
  ...aboutPage,
  id: "preview-link-page",
  slug: "preview-link-page",
  title: "Visibilitysentinel: link-only page",
  status: "PublicOnDetail",
};
const items: ContentItem[] = [
  ...posts,
  ...Array.from({ length: 11 }, (_, index): ContentItem => ({
    ...base,
    id: `preview-archive-${index + 1}`,
    slug: `preview-archive-${index + 1}`,
    title: `Archive pagination example ${index + 1}`,
    summary: "Seeded article for server-rendered archive verification.",
    date: `2026-08-${String(20 - index).padStart(2, "0")}`,
    category: "Development",
    tags: ["Archive"],
    series: "Archive",
    author: "Alice, Bob",
    authorIds: ["preview-person-alice", "preview-person-bob"],
    pinned: false,
  })),
  { ...aboutPage, id: "preview-public-page", slug: "preview-public-page", title: "Public reference page", date: "", author: "" },
  aboutPage,
  linkOnlyPost,
  linkOnlyPage,
  { ...linkOnlyPost, id: "preview-private", slug: "preview-private", status: "Private" },
  { ...linkOnlyPost, id: "preview-draft", slug: "preview-draft", status: "Draft" },
];

export const uiPreviewCatalog: ContentCatalog = {
  listedPosts: getListedPostsByDate(items),
  detailAccessiblePosts: selectDetailAccessiblePosts(items),
  listedPages: selectListedPages(items),
  detailAccessiblePages: selectDetailAccessiblePages(items),
};

const previewText = (plain_text: string) => ({ type: "text", plain_text, href: null, annotations: {} });

export const uiPreviewBlocks = [
  { id: "preview-public-link", type: "link_to_page", link_to_page: { type: "page_id", page_id: "preview-public-page" } },
  { id: "preview-hidden-link", type: "link_to_page", link_to_page: { type: "page_id", page_id: "preview-link-page" } },
  { id: "preview-heading", type: "heading_1", heading_1: { rich_text: [previewText("A practical content structure")], is_toggleable: false } },
  { id: "preview-paragraph", type: "paragraph", paragraph: { rich_text: [previewText("The article shell keeps the reading column comfortable while supporting navigation stays close by. The same structure should work on mobile, tablet, and desktop screens.")] } },
  { id: "preview-heading-two", type: "heading_2", heading_2: { rich_text: [previewText("한국어 본문과 자연스러운 줄바꿈")], is_toggleable: false } },
  { id: "preview-paragraph-two", type: "paragraph", paragraph: { rich_text: [previewText("한국어 문장과 English technical terms가 섞여 있어도 화면 밖으로 넘치지 않아야 합니다. pstack의 statechart와 TypeScript는 단어 안에서 임의로 잘리지 않고, 한글은 필요한 지점에서 음절 단위로 자연스럽게 이어집니다.")] } },
  { id: "preview-equation", type: "equation", equation: { expression: "E = mc^2" } },
  { id: "preview-mermaid", type: "code", code: { language: "mermaid", rich_text: [previewText("flowchart LR\n  Draft --> Review --> Public")], caption: [] } },
] as unknown as NotionBlockWithChildren[];

export const uiPreviewAuthors: Author[] = ["Alice", "Bob"].map((name) => ({
  id: `preview-author-${name.toLowerCase()}`,
  name,
  peopleIds: [`preview-person-${name.toLowerCase()}`],
  avatar: "",
  bio: "Author profile for archive verification.",
  role: "Writer",
  socials: {},
}));
