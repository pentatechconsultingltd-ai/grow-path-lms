import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Search } from "@/components/icons";
import { supabase } from "@/integrations/supabase/client";
import CourseCard from "./CourseCard";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Course as UICourse } from "@/data/mockData";

interface Props {
  currentId: string;
  category: string;
}

const PAGE = 8;

const SkeletonCard = () => (
  <div className="overflow-hidden rounded-md border border-border/60 bg-card">
    <Skeleton className="aspect-[16/10] w-full" />
    <div className="space-y-3 p-4">
      <Skeleton className="h-4 w-20" />
      <Skeleton className="h-5 w-3/4" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-5/6" />
      <div className="flex justify-between pt-2">
        <Skeleton className="h-5 w-16" />
        <Skeleton className="h-5 w-20" />
      </div>
    </div>
  </div>
);

const RelatedCourses = ({ currentId, category }: Props) => {
  const [courses, setCourses] = useState<UICourse[]>([]);
  const [visible, setVisible] = useState(PAGE);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<string>("all");
  const [price, setPrice] = useState<string>("all");
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Fetch
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setVisible(PAGE);

      const cols =
        "id, title, short_description, description, category, price, level, thumbnail_url, rating, students_count, instructor_id";

      let { data } = await supabase
        .from("courses")
        .select(cols)
        .eq("status", "published")
        .eq("category", category)
        .neq("id", currentId)
        .order("students_count", { ascending: false })
        .limit(48);

      if (!data || data.length < 4) {
        const { data: more } = await supabase
          .from("courses")
          .select(cols)
          .eq("status", "published")
          .neq("id", currentId)
          .order("students_count", { ascending: false })
          .limit(48);
        const seen = new Set((data || []).map((c) => c.id));
        data = [...(data || []), ...((more || []).filter((c) => !seen.has(c.id)))];
      }

      if (cancelled) return;
      const mapped: UICourse[] = (data || []).map((c: any) => ({
        id: c.id,
        title: c.title,
        description: c.short_description || c.description || "",
        instructor: "",
        category: c.category,
        thumbnail: c.thumbnail_url || "",
        price: Number(c.price) || 0,
        rating: Number(c.rating) || 0,
        students: c.students_count || 0,
        lessons: 0,
        duration: "",
        level: (c.level as UICourse["level"]) || "Beginner",
      }));
      setCourses(mapped);
      setLoading(false);
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [currentId, category]);

  // Filter
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((c) => {
      if (level !== "all" && c.level !== level) return false;
      if (price === "free" && c.price !== 0) return false;
      if (price === "paid" && c.price === 0) return false;
      if (q && !c.title.toLowerCase().includes(q) && !c.description.toLowerCase().includes(q))
        return false;
      return true;
    });
  }, [courses, query, level, price]);

  // Reset paging when filters change
  useEffect(() => {
    setVisible(PAGE);
  }, [query, level, price]);

  // Infinite scroll
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible((v) => (v < filtered.length ? v + PAGE : v));
        }
      },
      { rootMargin: "300px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [filtered.length, visible]);

  if (!loading && courses.length === 0) return null;

  const shown = filtered.slice(0, visible);
  const hasMore = visible < filtered.length;

  return (
    <section className="container mt-16">
      <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Related courses</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            More learners in {category} also enrolled in these
          </p>
        </div>
        {!loading && (
          <span className="text-xs text-muted-foreground">
            Showing {shown.length} of {filtered.length}
          </span>
        )}
      </div>

      {/* Search + filters */}
      <div className="sticky top-16 lg:top-[72px] z-30 -mx-4 mb-6 flex flex-col gap-3 border-b bg-background/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search related courses…"
            className="pl-9"
          />
        </div>
        <Select value={level} onValueChange={setLevel}>
          <SelectTrigger className="sm:w-44">
            <SelectValue placeholder="Level" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All levels</SelectItem>
            <SelectItem value="Beginner">Beginner</SelectItem>
            <SelectItem value="Intermediate">Intermediate</SelectItem>
            <SelectItem value="Advanced">Advanced</SelectItem>
          </SelectContent>
        </Select>
        <Select value={price} onValueChange={setPrice}>
          <SelectTrigger className="sm:w-40">
            <SelectValue placeholder="Price" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any price</SelectItem>
            <SelectItem value="free">Free</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Unified grid for all devices */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {loading
          ? Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)
          : shown.map((c) => <CourseCard key={c.id} course={c} />)}
      </div>

      {!loading && filtered.length === 0 && (
        <div className="mt-8 rounded-md border bg-muted/30 p-10 text-center text-sm text-muted-foreground">
          No courses match your search. Try a different keyword or filter.
        </div>
      )}

      {!loading && hasMore && (
        <>
          <div ref={sentinelRef} className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <SkeletonCard key={`more-${i}`} />
            ))}
          </div>
          <div className="mt-4 flex items-center justify-center text-xs text-muted-foreground">
            <Loader2 className="mr-2 h-3 w-3 animate-spin" /> Loading more…
          </div>
        </>
      )}

      {!loading && !hasMore && filtered.length > 0 && (
        <p className="mt-8 text-center text-xs text-muted-foreground">
          You've reached the end
        </p>
      )}
    </section>
  );
};

export default RelatedCourses;
