import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import CourseCard from "./CourseCard";
import type { Course as UICourse } from "@/data/mockData";

interface Props {
  currentId: string;
  category: string;
}

const RelatedCourses = ({ currentId, category }: Props) => {
  const [courses, setCourses] = useState<UICourse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      // Try same category first
      let { data } = await supabase
        .from("courses")
        .select("id, title, short_description, description, category, price, level, thumbnail_url, rating, students_count, instructor_id")
        .eq("status", "published")
        .eq("category", category)
        .neq("id", currentId)
        .limit(8);

      if (!data || data.length < 4) {
        const { data: more } = await supabase
          .from("courses")
          .select("id, title, short_description, description, category, price, level, thumbnail_url, rating, students_count, instructor_id")
          .eq("status", "published")
          .neq("id", currentId)
          .limit(8);
        const seen = new Set((data || []).map((c) => c.id));
        data = [...(data || []), ...((more || []).filter((c) => !seen.has(c.id)))].slice(0, 8);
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

  return (
    <section className="container mt-16">
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Related courses</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            More learners in {category} also enrolled in these
          </p>
        </div>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {courses.slice(0, 4).map((c) => (
          <CourseCard key={c.id} course={c} />
        ))}
      </div>
    </section>
  );
};

export default RelatedCourses;
