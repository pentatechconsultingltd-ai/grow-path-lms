import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

interface NewsPost {
  id: string;
  tag: string;
  title: string;
  slug: string;
  excerpt: string | null;
  cover_image_url: string | null;
  published_at: string;
}

const PAGE_SIZE = 9;
const SITE_URL = "https://pentatech.lovable.app";

const NewsList = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("q") ?? "";
  const tag = searchParams.get("tag") ?? "";
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1);

  const [posts, setPosts] = useState<NewsPost[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState(search);

  // Load all tags once
  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("news_posts")
        .select("tag")
        .eq("is_published", true);
      const unique = Array.from(new Set((data ?? []).map((r: any) => r.tag).filter(Boolean))).sort();
      setTags(unique as string[]);
    })();
  }, []);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  // Load posts (filtered, paginated)
  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      let q = supabase
        .from("news_posts")
        .select("id, tag, title, slug, excerpt, cover_image_url, published_at", { count: "exact" })
        .eq("is_published", true);
      if (tag) q = q.eq("tag", tag);
      if (search) {
        const term = `%${search}%`;
        q = q.or(`title.ilike.${term},excerpt.ilike.${term},content.ilike.${term}`);
      }
      const from = (page - 1) * PAGE_SIZE;
      q = q.order("sort_order").order("published_at", { ascending: false }).range(from, from + PAGE_SIZE - 1);
      const { data, count } = await q;
      if (!active) return;
      setPosts((data as NewsPost[]) ?? []);
      setTotal(count ?? 0);
      setLoading(false);
    })();
    return () => { active = false; };
  }, [search, tag, page]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / PAGE_SIZE)), [total]);

  const updateParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (v === null || v === "") next.delete(k);
      else next.set(k, v);
    });
    setSearchParams(next);
  };

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    updateParams({ q: searchInput.trim() || null, page: null });
  };

  return (
    <div className="bg-background">
      <Helmet>
        <title>News & Resources | PentaTech</title>
        <meta name="description" content="Latest news, product updates, and stories from PentaTech and the GrowPath community." />
        <link rel="canonical" href={`${SITE_URL}/news`} />
        <meta property="og:title" content="News & Resources | PentaTech" />
        <meta property="og:description" content="Latest news, product updates, and stories from PentaTech." />
        <meta property="og:url" content={`${SITE_URL}/news`} />
        <meta property="og:type" content="website" />
      </Helmet>

      {/* HERO */}
      <header className="bg-muted/30 py-12 md:py-16">
        <div className="container max-w-4xl text-center">
          <h1 className="text-3xl font-bold md:text-5xl">News & Resources</h1>
          <p className="mt-3 text-muted-foreground">See what's new at PentaTech and across the GrowPath community.</p>

          <form onSubmit={submitSearch} className="mx-auto mt-8 flex max-w-xl items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search articles…"
                aria-label="Search articles"
                className="pl-9"
              />
            </div>
            <Button type="submit">Search</Button>
          </form>

          {/* Tag filters */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => updateParams({ tag: null, page: null })}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                !tag ? "bg-[hsl(var(--teal))] text-white" : "bg-muted text-muted-foreground hover:bg-muted/70"
              }`}
            >
              All
            </button>
            {tags.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => updateParams({ tag: t === tag ? null : t, page: null })}
                className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider transition ${
                  t === tag ? "bg-[hsl(var(--teal))] text-white" : "bg-muted text-muted-foreground hover:bg-muted/70"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* GRID */}
      <section className="py-12 md:py-16">
        <div className="container">
          {loading ? (
            <div className="grid gap-6 md:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="overflow-hidden rounded-2xl border bg-card">
                  <div className="aspect-video animate-pulse bg-muted" />
                  <div className="space-y-3 p-5">
                    <div className="h-4 w-20 animate-pulse rounded bg-muted" />
                    <div className="h-5 w-full animate-pulse rounded bg-muted" />
                    <div className="h-4 w-3/4 animate-pulse rounded bg-muted" />
                  </div>
                </div>
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="rounded-2xl border bg-card py-16 text-center">
              <p className="text-base font-semibold">No articles found</p>
              <p className="mt-1 text-sm text-muted-foreground">Try a different search or tag.</p>
              {(search || tag) && (
                <Button variant="outline" className="mt-4" onClick={() => setSearchParams(new URLSearchParams())}>
                  Clear filters
                </Button>
              )}
            </div>
          ) : (
            <>
              <div className="grid gap-6 md:grid-cols-3">
                {posts.map((n) => (
                  <article
                    key={n.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border bg-card transition-all hover:-translate-y-1 hover:shadow-lg"
                  >
                    {n.cover_image_url ? (
                      <img src={n.cover_image_url} alt={n.title} loading="lazy" className="aspect-video w-full object-cover" />
                    ) : (
                      <div className="aspect-video bg-gradient-to-br from-[hsl(var(--brand-primary))]/30 to-[hsl(var(--teal))]/30" />
                    )}
                    <div className="flex flex-1 flex-col p-5">
                      <Badge className="self-start bg-[hsl(var(--teal))] text-white hover:bg-[hsl(var(--teal))]">{n.tag}</Badge>
                      <h2 className="mt-3 text-base font-bold leading-snug group-hover:text-[hsl(var(--teal))]">
                        <Link to={`/news/${n.slug}`}>{n.title}</Link>
                      </h2>
                      {n.excerpt && <p className="mt-2 flex-1 text-sm text-muted-foreground">{n.excerpt}</p>}
                      <Link
                        to={`/news/${n.slug}`}
                        className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[hsl(var(--teal))] underline-offset-4 hover:underline"
                      >
                        Read more <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    disabled={page <= 1}
                    onClick={() => updateParams({ page: String(page - 1) })}
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="px-3 text-sm text-muted-foreground">
                    Page {page} of {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    disabled={page >= totalPages}
                    onClick={() => updateParams({ page: String(page + 1) })}
                    aria-label="Next page"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
};

export default NewsList;
