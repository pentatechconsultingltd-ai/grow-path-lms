import { supabase } from "@/integrations/supabase/client";

export interface SearchFilters {
  category?: string; // "all" or category name
  level?: string; // "all" | "Beginner" | "Intermediate" | "Advanced"
}

export interface SearchParams {
  query: string;
  filters: SearchFilters;
  page: number;
  perPage: number;
  /** When set, restrict results to this tenant (and shared/no-tenant courses). */
  tenantId?: string | null;
}

export interface CourseSearchRow {
  id: string;
  title: string;
  description: string | null;
  category: string;
  price: number;
  level: string;
  rating: number | null;
  students_count: number | null;
  thumbnail_url: string | null;
  instructor_id: string;
}

export interface SearchResult {
  rows: CourseSearchRow[];
  total: number;
  instructorNames: Record<string, string>;
}

const STORAGE_KEY = "lms.search.cache.v1";
const LAST_QUERY_KEY = "lms.search.lastQuery.v1";
const RECENT_KEY = "lms.search.recent.v1";
const MAX_RECENT = 8;
const TTL_MS = 5 * 60 * 1000; // 5 min

interface CacheEntry {
  ts: number;
  result: SearchResult;
}

// In-memory cache shared across the app
const memoryCache = new Map<string, CacheEntry>();

export const buildCacheKey = (p: SearchParams): string =>
  JSON.stringify({
    q: p.query.trim().toLowerCase(),
    c: p.filters.category || "all",
    l: p.filters.level || "all",
    page: p.page,
    pp: p.perPage,
    t: p.tenantId || "platform",
  });

const readLocalCache = (key: string): CacheEntry | null => {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}:${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEntry;
    if (Date.now() - parsed.ts > TTL_MS) return null;
    return parsed;
  } catch {
    return null;
  }
};

const writeLocalCache = (key: string, result: SearchResult) => {
  try {
    const entry: CacheEntry = { ts: Date.now(), result };
    localStorage.setItem(`${STORAGE_KEY}:${key}`, JSON.stringify(entry));
  } catch {
    // ignore quota errors
  }
};

export const getCachedSearch = (p: SearchParams): SearchResult | null => {
  const key = buildCacheKey(p);
  const mem = memoryCache.get(key);
  if (mem && Date.now() - mem.ts <= TTL_MS) return mem.result;
  const local = readLocalCache(key);
  if (local) {
    memoryCache.set(key, local);
    return local.result;
  }
  return null;
};

// Deduplicate concurrent identical requests
const inflight = new Map<string, Promise<SearchResult>>();

export const searchCourses = async (p: SearchParams): Promise<SearchResult> => {
  const key = buildCacheKey(p);

  const cached = getCachedSearch(p);
  if (cached) return cached;

  const existing = inflight.get(key);
  if (existing) return existing;

  const promise = (async (): Promise<SearchResult> => {
    const from = (p.page - 1) * p.perPage;
    const to = from + p.perPage - 1;

    let query = supabase
      .from("courses")
      .select(
        "id, title, description, category, price, level, rating, students_count, thumbnail_url, instructor_id",
        { count: "exact" }
      )
      .eq("is_published", true);

    const q = p.query.trim();
    if (q) {
      // Case-insensitive search across title and description
      const escaped = q.replace(/[%,]/g, " ");
      query = query.or(`title.ilike.%${escaped}%,description.ilike.%${escaped}%`);
    }
    if (p.filters.category && p.filters.category !== "all") {
      query = query.eq("category", p.filters.category);
    }
    if (p.filters.level && p.filters.level !== "all") {
      query = query.eq("level", p.filters.level);
    }
    // Tenant scoping: when on a tenant subdomain, show that tenant's courses
    // PLUS shared platform courses (tenant_id IS NULL). On the root site
    // (tenantId not provided), show everything that's published.
    if (p.tenantId) {
      query = query.or(`tenant_id.eq.${p.tenantId},tenant_id.is.null`);
    }

    query = query.order("created_at", { ascending: false }).range(from, to);

    const { data, count, error } = await query;
    if (error) throw error;

    const rows = (data || []) as CourseSearchRow[];

    // Fetch instructor names for the rows
    const instructorIds = [...new Set(rows.map((r) => r.instructor_id).filter(Boolean))];
    let instructorNames: Record<string, string> = {};
    if (instructorIds.length > 0) {
      const { data: profiles } = await (supabase as any)
        .from("public_profiles")
        .select("user_id, full_name")
        .in("user_id", instructorIds);
      (profiles || []).forEach((pr) => {
        instructorNames[pr.user_id] = pr.full_name || "Instructor";
      });
    }

    const result: SearchResult = {
      rows,
      total: count ?? rows.length,
      instructorNames,
    };

    memoryCache.set(key, { ts: Date.now(), result });
    writeLocalCache(key, result);
    return result;
  })();

  inflight.set(key, promise);
  try {
    const r = await promise;
    return r;
  } finally {
    inflight.delete(key);
  }
};

// ---- Persistence: recent queries / last query ----

export interface RecentSearch {
  query: string;
  filters: SearchFilters;
  ts: number;
}

export const getRecentSearches = (): RecentSearch[] => {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as RecentSearch[];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
};

export const getLastQuery = (): { query: string; filters: SearchFilters } | null => {
  try {
    const raw = localStorage.getItem(LAST_QUERY_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const recordSearch = async (
  query: string,
  filters: SearchFilters,
  userId: string | null
): Promise<void> => {
  const trimmed = query.trim();
  if (!trimmed) return;

  // Update last query
  try {
    localStorage.setItem(LAST_QUERY_KEY, JSON.stringify({ query: trimmed, filters }));
  } catch {
    /* ignore */
  }

  // Update recent (deduped)
  try {
    const recent = getRecentSearches().filter(
      (r) => r.query.toLowerCase() !== trimmed.toLowerCase()
    );
    recent.unshift({ query: trimmed, filters, ts: Date.now() });
    localStorage.setItem(RECENT_KEY, JSON.stringify(recent.slice(0, MAX_RECENT)));
  } catch {
    /* ignore */
  }

  // Backend persistence (fire & forget; both auth + anon paths)
  try {
    const row: Record<string, unknown> = {
      query: trimmed,
      filters: filters as unknown as Record<string, unknown>,
    };
    if (userId) row.user_id = userId;
    // Cast required because generated types omit nullable user_id default
    await supabase.from("search_history").insert(row as never);
  } catch {
    // Non-fatal. UI still works without backend log
  }
};

export const clearRecentSearches = () => {
  try {
    localStorage.removeItem(RECENT_KEY);
  } catch {
    /* ignore */
  }
};
