"use client";

import { useState, useEffect } from "react";
import {
  MAX_SEARCH_QUERY_LENGTH,
  MIN_SEARCH_QUERY_LENGTH,
  type SearchErrorCode,
  type SearchErrorResponse,
  type SearchResult,
} from "@/lib/searchContract";

const SEARCH_API = "/api/search";
const SEARCH_DEBOUNCE_MS = 300;

export function useSearch() {
  const [query, updateQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<SearchErrorCode | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);

  function setQuery(value: string) {
    updateQuery(value);
    setResults([]);
    setError(value.trim().length > MAX_SEARCH_QUERY_LENGTH ? "QUERY_TOO_LONG" : null);
    setLoading(false);
    setActiveIndex(-1);
  }

  useEffect(() => {
    const normalizedQuery = query.trim();
    if (normalizedQuery.length < MIN_SEARCH_QUERY_LENGTH) {
      return;
    }

    if (normalizedQuery.length > MAX_SEARCH_QUERY_LENGTH) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(
          `${SEARCH_API}?q=${encodeURIComponent(normalizedQuery)}`,
          { signal: controller.signal },
        );
        if (!response.ok) {
          const body = (await response.json().catch(() => null)) as SearchErrorResponse | null;
          if (controller.signal.aborted) return;
          setResults([]);
          setActiveIndex(-1);
          setError(body?.error.code ?? "SEARCH_UNAVAILABLE");
          return;
        }
        const nextResults = (await response.json()) as SearchResult[];
        if (controller.signal.aborted) return;
        setResults(nextResults);
        setActiveIndex(-1);
      } catch (requestError) {
        if (controller.signal.aborted || (requestError instanceof DOMException && requestError.name === "AbortError")) return;
        setResults([]);
        setActiveIndex(-1);
        setError("SEARCH_UNAVAILABLE");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return { query, setQuery, results, loading, error, activeIndex, setActiveIndex };
}
