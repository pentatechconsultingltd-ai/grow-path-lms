import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  SearchFilters,
  SearchParams,
  SearchResult,
  buildCacheKey,
  getCachedSearch,
  recordSearch,
  searchCourses,
} from "@/lib/searchService";
import { useAuth } from "@/contexts/AuthContext";
import { useTenant } from "@/contexts/TenantContext";

interface UseCourseSearchOptions {
  query: string;
  filters: SearchFilters;
  page: number;
  perPage: number;
  debounceMs?: number;
  enabled?: boolean;
}

export const useCourseSearch = ({
  query,
  filters,
  page,
  perPage,
  debounceMs = 350,
  enabled = true,
}: UseCourseSearchOptions) => {
  const { user } = useAuth();
  const { tenant } = useTenant();
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  const lastRecordedRef = useRef<string>("");

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), debounceMs);
    return () => clearTimeout(t);
  }, [query, debounceMs]);

  const params: SearchParams = useMemo(
    () => ({ query: debouncedQuery, filters, page, perPage, tenantId: tenant?.id ?? null }),
    [debouncedQuery, filters, page, perPage, tenant?.id]
  );

  const cacheKey = buildCacheKey(params);
  const initialData = getCachedSearch(params) || undefined;

  const result = useQuery<SearchResult>({
    queryKey: ["courseSearch", cacheKey],
    queryFn: () => searchCourses(params),
    enabled,
    initialData,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  // Record meaningful searches once per unique debounced query
  useEffect(() => {
    const q = debouncedQuery.trim();
    if (!q) return;
    const sig = `${q}|${filters.category || "all"}|${filters.level || "all"}`;
    if (lastRecordedRef.current === sig) return;
    lastRecordedRef.current = sig;
    void recordSearch(q, filters, user?.id ?? null);
  }, [debouncedQuery, filters, user?.id]);

  return result;
};
