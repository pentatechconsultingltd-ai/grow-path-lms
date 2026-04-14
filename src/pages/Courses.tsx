import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search } from "lucide-react";
import CourseCard from "@/components/courses/CourseCard";
import { supabase } from "@/integrations/supabase/client";
import { categories } from "@/data/mockData";

interface CourseRow {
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
  profiles: { full_name: string | null } | null;
}

const Courses = () => {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [level, setLevel] = useState("all");
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCourses = async () => {
      const { data } = await supabase
        .from("courses")
        .select("id, title, description, category, price, level, rating, students_count, thumbnail_url, instructor_id, profiles!courses_instructor_id_fkey(full_name)")
        .eq("is_published", true)
        .order("created_at", { ascending: false });
      if (data) setCourses(data as unknown as CourseRow[]);
      setLoading(false);
    };
    fetchCourses();
  }, []);

  const filtered = courses.filter((c) => {
    const matchSearch = c.title.toLowerCase().includes(search.toLowerCase()) ||
      (c.description || "").toLowerCase().includes(search.toLowerCase());
    const matchCat = category === "all" || c.category === category;
    const matchLevel = level === "all" || c.level === level;
    return matchSearch && matchCat && matchLevel;
  });

  // Map DB rows to CourseCard format
  const mappedCourses = filtered.map((c) => ({
    id: c.id,
    title: c.title,
    description: c.description || "",
    instructor: c.profiles?.full_name || "Instructor",
    category: c.category,
    thumbnail: c.thumbnail_url || "",
    price: c.price,
    rating: c.rating || 0,
    students: c.students_count || 0,
    lessons: 0,
    duration: "",
    level: c.level as "Beginner" | "Intermediate" | "Advanced",
  }));

  return (
    <div className="py-8 md:py-12">
      <div className="container">
        <h1 className="text-2xl font-bold md:text-3xl">All Courses</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {loading ? "Loading..." : `${filtered.length} course${filtered.length !== 1 ? "s" : ""} available`}
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search courses..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat.id} value={cat.name}>{cat.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={level} onValueChange={setLevel}>
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue placeholder="Level" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Levels</SelectItem>
              <SelectItem value="Beginner">Beginner</SelectItem>
              <SelectItem value="Intermediate">Intermediate</SelectItem>
              <SelectItem value="Advanced">Advanced</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {mappedCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        )}

        {!loading && filtered.length === 0 && (
          <div className="mt-12 text-center text-muted-foreground">
            <p className="text-lg font-medium">No courses found</p>
            <p className="text-sm">Try adjusting your filters</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Courses;
