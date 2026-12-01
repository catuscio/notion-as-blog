"use client";

import { usePathname } from "next/navigation";
import { PaginationNav } from "./PaginationNav";

interface QueryPaginationProps {
  query: string;
  totalItems: number;
  currentPage: number;
  itemsPerPage?: number;
}

export function QueryPagination({ query, ...props }: QueryPaginationProps) {
  const pathname = usePathname();

  function getPageHref(page: number) {
    const params = new URLSearchParams(query);
    if (page <= 1) {
      params.delete("page");
    } else {
      params.set("page", String(page));
    }
    const nextQuery = params.toString();
    return nextQuery ? `${pathname}?${nextQuery}` : pathname;
  }

  return (
    <PaginationNav
      {...props}
      getPageHref={getPageHref}
      onNavigate={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      scroll={false}
    />
  );
}
