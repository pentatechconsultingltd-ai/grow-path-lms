import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Plus, Star, Users, Eye, Edit2, ImagePlus, Loader2 } from "lucide-react";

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
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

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

  const handleThumbnailChange = async (
    courseId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-selecting same file
    if (!file || !user) return;

    if (!file.type.startsWith("image/")) {
      toast({ title: "Invalid file", description: "Please upload an image.", variant: "destructive" });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "File too large", description: "Max 5 MB.", variant: "destructive" });
      return;
    }

    setUploadingId(courseId);
    try {
      const ext = file.name.split(".").pop();
      const path = `thumbnails/${user.id}/${courseId}-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("course-content")
        .upload(path, file, { upsert: true });
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from("course-content").getPublicUrl(path);
      const newUrl = urlData.publicUrl;

      const { error: updateError } = await supabase
        .from("courses")
        .update({ thumbnail_url: newUrl })
        .eq("id", courseId);
      if (updateError) throw updateError;

      setCourses((prev) =>
        prev.map((c) => (c.id === courseId ? { ...c, thumbnail_url: newUrl } : c))
      );
      toast({ title: "Thumbnail updated", description: "Saved to the database." });
    } catch (err: any) {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" });
    } finally {
      setUploadingId(null);
    }
  };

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
          {courses.map((c) => {
            const isUploading = uploadingId === c.id;
            return (
              <Card key={c.id} className="overflow-hidden">
                <div className="group aspect-video bg-muted relative">
                  {c.thumbnail_url ? (
                    <img src={c.thumbnail_url} alt={c.title} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-1 bg-gradient-to-br from-primary/10 via-muted to-accent/10">
                      <BookOpen className="h-8 w-8 text-primary/60" />
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                        No thumbnail
                      </span>
                    </div>
                  )}

                  <Badge className={`absolute top-2 right-2 text-xs ${c.is_published ? "bg-success/90" : "bg-warning/90"}`}>
                    {c.is_published ? "Published" : "Draft"}
                  </Badge>

                  {/* Change thumbnail overlay */}
                  <button
                    type="button"
                    onClick={() => fileInputRefs.current[c.id]?.click()}
                    disabled={isUploading}
                    className="absolute inset-0 flex items-center justify-center bg-background/0 opacity-0 transition-opacity hover:bg-background/60 hover:opacity-100 focus:opacity-100 disabled:cursor-wait"
                    aria-label="Change thumbnail"
                  >
                    <span className="inline-flex items-center gap-2 rounded-md bg-background px-3 py-1.5 text-xs font-medium shadow">
                      {isUploading ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Uploading…
                        </>
                      ) : (
                        <>
                          <ImagePlus className="h-3.5 w-3.5" />
                          {c.thumbnail_url ? "Change thumbnail" : "Upload thumbnail"}
                        </>
                      )}
                    </span>
                  </button>
                  <input
                    ref={(el) => (fileInputRefs.current[c.id] = el)}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleThumbnailChange(c.id, e)}
                  />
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
            );
          })}
        </div>
      )}
    </div>
  );
};

export default InstructorCourses;
