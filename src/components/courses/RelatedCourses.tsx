import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import CourseCard from "./CourseCard";

import type { Course as UICourse } from "@/data/mockData";

interface Props {
  currentId: string;
  category: string;
}

const PAGE = 4;

const RelatedCourses = ({ currentId, category }: Props) => {
  const [courses, setCourses] = useState<UICourse[]>([]);
  const [visible, setVisible] = useState(PAGE);
  const [loading, setLoading] = useState(true);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  // Infinite scroll: load more when sentinel enters viewport
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible((v) => (v < courses.length ? v + PAGE : v));
        }
      },
      { rootMargin: "200px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [courses.length, visible]);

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
        .limit(24);

      if (!data || data.length < 4) {
        const { data: more } = await supabase
          .from("courses")
          .select(cols)
          .eq("status", "published")
          .neq("id", currentId)
          .order("students_count", { ascending: false })
          .limit(24);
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

  if (loading || courses.length === 0) return null;

  const shown = courses.slice(0, visible);
  const hasMore = visible < courses.length;

  return (
    <section className="container mt-16">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Related courses</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            More learners in {category} also enrolled in these
          </p>
        </div>
        <span className="hidden text-xs text-muted-foreground sm:block">
          Showing {shown.length} of {courses.length}
        </span>
      </div>

      {/* Mobile: horizontal carousel */}
      <div className="-mx-4 sm:hidden">
        <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {courses.map((c) => (
            <div key={c.id} className="w-[78%] shrink-0 snap-start">
              <CourseCard course={c} />
            </div>
          ))}
        </div>
        <p className="px-4 text-center text-xs text-muted-foreground">
          Swipe to see more →
        </p>
      </div>

      {/* Tablet/Desktop: grid + infinite scroll */}
      <div className="hidden sm:block">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {shown.map((c) => (
            <CourseCard key={c.id} course={c} />
          ))}
        </div>
        {hasMore ? (
          <div
            ref={sentinelRef}
            className="mt-8 flex h-16 items-center justify-center text-sm text-muted-foreground"
          >
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading more courses…
          </div>
        ) : (
          <p className="mt-8 text-center text-xs text-muted-foreground">
            You've reached the end
          </p>
        )}
      </div>
    </section>
  );
};

export default RelatedCourses;
