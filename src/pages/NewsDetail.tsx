import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Calendar } from "lucide-react";

interface NewsPost {
  id: string;
  tag: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string | null;
  cover_image_url: string | null;
  published_at: string;
}

const NewsDetail = () => {
  const { slug } = useParams<{ slug: string }>();
  const [post, setPost] = useState<NewsPost | null>(null);
  const [related, setRelated] = useState<NewsPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("news_posts")
        .select("*")
        .eq("slug", slug)
        .eq("is_published", true)
        .maybeSingle();
      if (!active) return;
      if (error || !data) {
        setNotFound(true);
      } else {
        setPost(data as NewsPost);
        const { data: rel } = await supabase
          .from("news_posts")
          .select("*")
          .eq("is_published", true)
          .neq("id", (data as NewsPost).id)
          .order("sort_order")
          .limit(3);
        if (active) setRelated((rel as NewsPost[]) ?? []);
        // SEO
        document.title = `${(data as NewsPost).title} | News`;
      }
      setLoading(false);
    })();
    return () => { active = false; };
  }, [slug]);

  if (loading) {
    return (
      <div className="container py-16">
        <div className="mx-auto h-6 w-40 animate-pulse rounded bg-muted" />
        <div className="mx-auto mt-6 h-10 w-3/4 animate-pulse rounded bg-muted" />
        <div className="mt-10 h-72 w-full animate-pulse rounded-2xl bg-muted" />
      </div>
    );
  }

  if (notFound || !post) {
    return (
      <div className="container py-24 text-center">
        <h1 className="text-2xl font-bold">Article not found</h1>
        <p className="mt-2 text-muted-foreground">The article you're looking for may have been removed.</p>
        <Button asChild className="mt-6">
          <Link to="/"><ArrowLeft className="mr-2 h-4 w-4" /> Back to home</Link>
        </Button>
      </div>
    );
  }

  const date = new Date(post.published_at).toLocaleDateString(undefined, {
    year: "numeric", month: "long", day: "numeric",
  });

  return (
    <article className="bg-background">
      {/* HERO */}
      <header className="bg-muted/30 py-12 md:py-16">
        <div className="container max-w-3xl">
          <Link
            to="/#news"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> All news
          </Link>
          <Badge className="mt-4 bg-[hsl(var(--teal))] text-white hover:bg-[hsl(var(--teal))]">{post.tag}</Badge>
          <h1 className="mt-4 text-3xl font-bold leading-tight md:text-5xl">{post.title}</h1>
          {post.excerpt && (
            <p className="mt-4 text-lg text-muted-foreground">{post.excerpt}</p>
          )}
          <div className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
            <Calendar className="h-3.5 w-3.5" />
            <time dateTime={post.published_at}>{date}</time>
          </div>
        </div>
      </header>

      {/* COVER */}
      <div className="container max-w-4xl -mt-6 md:-mt-10">
        {post.cover_image_url ? (
          <img
            src={post.cover_image_url}
            alt={post.title}
            className="aspect-video w-full rounded-2xl border object-cover shadow-lg"
            loading="lazy"
          />
        ) : (
          <div className="aspect-video w-full rounded-2xl border bg-gradient-to-br from-[hsl(var(--brand-primary))]/30 to-[hsl(var(--teal))]/30 shadow-lg" />
        )}
      </div>

      {/* BODY */}
      <div className="container max-w-3xl py-12 md:py-16">
        <div className="prose prose-slate max-w-none dark:prose-invert">
          {(post.content ?? "").split(/\n\s*\n/).map((para, i) => (
            <p key={i} className="mb-5 text-base leading-relaxed text-foreground/90">{para}</p>
          ))}
        </div>
      </div>

      {/* RELATED */}
      {related.length > 0 && (
        <section className="border-t bg-muted/30 py-12 md:py-16">
          <div className="container">
            <h2 className="mb-8 text-2xl font-bold md:text-3xl">More from PentaTech</h2>
            <div className="grid gap-6 md:grid-cols-3">
              {related.map((n) => (
                <Link
                  key={n.id}
                  to={`/news/${n.slug}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border bg-card transition-all hover:-translate-y-1 hover:shadow-lg"
                >
                  {n.cover_image_url ? (
                    <img src={n.cover_image_url} alt={n.title} className="aspect-video w-full object-cover" loading="lazy" />
                  ) : (
                    <div className="aspect-video bg-gradient-to-br from-[hsl(var(--brand-primary))]/30 to-[hsl(var(--teal))]/30" />
                  )}
                  <div className="flex flex-1 flex-col p-5">
                    <span className="self-start rounded-full bg-[hsl(var(--teal))] px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                      {n.tag}
                    </span>
                    <h3 className="mt-3 text-base font-bold leading-snug group-hover:text-[hsl(var(--teal))]">{n.title}</h3>
                    {n.excerpt && <p className="mt-2 flex-1 text-sm text-muted-foreground">{n.excerpt}</p>}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  );
};

export default NewsDetail;
