import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Plus, Star, Users, Eye, Edit2 } from "lucide-react";

interface CourseRow {
  id: string;
  title: string;
  category: string;
  price: number;
  students_count: number | null;
  rating: number | null;
  is_published: boolean;
  thumbnail_url: string | null;
}

const InstructorCourses = () => {
  const { user } = useAuth();
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("courses")
      .select("id, title, category, price, students_count, rating, is_published, thumbnail_url")
      .eq("instructor_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (data) setCourses(data);
        setLoading(false);
      });
  }, [user]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">My Courses</h1>
          <p className="text-sm text-muted-foreground">{courses.length} courses total</p>
        </div>
        <Button asChild>
          <Link to="/instructor/create-course"><Plus className="mr-1 h-4 w-4" /> Create Course</Link>
        </Button>
      </div>

      {courses.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <BookOpen className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
            <p className="font-medium">No courses yet</p>
            <Button className="mt-4" asChild>
              <Link to="/instructor/create-course"><Plus className="mr-1 h-4 w-4" /> Create Course</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => (
            <Card key={c.id} className="overflow-hidden">
              <div className="aspect-video bg-muted relative">
                {c.thumbnail_url ? (
                  <img src={c.thumbnail_url} alt={c.title} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center">
                    <BookOpen className="h-8 w-8 text-muted-foreground" />
                  </div>
                )}
                <Badge className={`absolute top-2 right-2 text-xs ${c.is_published ? "bg-success/90" : "bg-warning/90"}`}>
                  {c.is_published ? "Published" : "Draft"}
                </Badge>
              </div>
              <CardContent className="p-4 space-y-2">
                <h3 className="font-medium text-sm line-clamp-2">{c.title}</h3>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Users className="h-3 w-3" />{c.students_count || 0}</span>
                  {c.rating ? (
                    <span className="flex items-center gap-1"><Star className="h-3 w-3 fill-warning text-warning" />{c.rating}</span>
                  ) : null}
                  <span>KES {c.price.toLocaleString()}</span>
                </div>
                <div className="flex gap-2 pt-1">
                  <Button size="sm" variant="outline" className="flex-1 h-8 text-xs" asChild>
                    <Link to={`/instructor/course/${c.id}/curriculum`}><Edit2 className="mr-1 h-3 w-3" /> Edit</Link>
                  </Button>
                  <Button size="sm" variant="ghost" className="h-8 text-xs" asChild>
                    <Link to={`/courses/${c.id}`}><Eye className="mr-1 h-3 w-3" /> View</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default InstructorCourses;
