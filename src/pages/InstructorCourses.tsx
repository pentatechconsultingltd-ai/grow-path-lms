import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useTenant } from "@/contexts/TenantContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { BookOpen, Plus, Users, ImagePlus, Loader2 } from "@/components/icons";
import { PageLoading } from "@/components/ui/skeletons";
import CourseNameLink from "@/components/courses/CourseNameLink";
import CourseThumbnail from "@/components/courses/CourseThumbnail";
import StatusBadge from "@/components/courses/StatusBadge";
import CourseActionsMenu from "@/components/courses/CourseActionsMenu";

interface CourseRow {
  id: string;
  title: string;
  subtitle: string | null;
  category: string;
  level: string;
  students_count: number | null;
  status: string;
  is_published: boolean;
  thumbnail_url: string | null;
  instructor_id: string;
  created_by: string | null;
}

const InstructorCourses = () => {
  const { user } = useAuth();
  const { tenant } = useTenant();
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [submitId, setSubmitId] = useState<string | null>(null);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const fetchCourses = async () => {
    if (!user) return;
    let q = supabase
      .from("courses")
      .select("id, title, subtitle, category, level, students_count, status, is_published, thumbnail_url, instructor_id, created_by, tenant_id")
      .or(`instructor_id.eq.${user.id},created_by.eq.${user.id}`)
      .order("created_at", { ascending: false });
    // On a tenant subdomain, only show that tenant's courses
    if (tenant?.id) q = q.eq("tenant_id", tenant.id);
    const { data } = await q;
    if (data) setCourses(data as CourseRow[]);
    setLoading(false);
  };

  useEffect(() => { fetchCourses(); }, [user, tenant?.id]);

  const handleThumbnailChange = async (courseId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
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
      const { error: uploadError } = await supabase.storage.from("course-thumbnails").upload(path, file, { upsert: true });
      if (uploadError) throw uploadError;
      const { data: urlData } = supabase.storage.from("course-thumbnails").getPublicUrl(path);
      const newUrl = urlData.publicUrl;
      const { error: updateError } = await supabase.from("courses").update({ thumbnail_url: newUrl }).eq("id", courseId);
      if (updateError) throw updateError;
      setCourses((prev) => prev.map((c) => (c.id === courseId ? { ...c, thumbnail_url: newUrl } : c)));
      toast({ title: "Thumbnail updated" });
    } catch (err: any) {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" });
    } finally {
      setUploadingId(null);
    }
  };

  const handleSubmitForReview = async () => {
    if (!submitId) return;
    const { error } = await supabase.from("courses").update({ status: "under_review" }).eq("id", submitId);
    if (error) {
      toast({ title: "Submit failed", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Submitted for review", description: "Admin will review your course shortly." });
      fetchCourses();
    }
    setSubmitId(null);
  };

  if (loading) return <PageLoading />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">My Courses</h1>
          <p className="text-sm text-muted-foreground">{courses.length} course{courses.length === 1 ? "" : "s"} assigned to you</p>
        </div>
        <Button asChild>
          <Link to="/instructor/create-course"><Plus className="mr-1 h-4 w-4" /> Create Course</Link>
        </Button>
      </div>

      {courses.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-4 py-16 text-center">
            <BookOpen className="h-12 w-12 text-muted-foreground/40" />
            <div>
              <p className="font-medium">No courses assigned yet</p>
              <p className="text-sm text-muted-foreground">Create a draft, or wait for an admin to assign you a course.</p>
            </div>
            <Button asChild>
              <Link to="/instructor/create-course"><Plus className="mr-1 h-4 w-4" /> Create Course</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left">
                    <th className="p-4 font-medium text-muted-foreground">Course</th>
                    <th className="p-4 font-medium text-muted-foreground">Category</th>
                    <th className="p-4 font-medium text-muted-foreground">Level</th>
                    <th className="p-4 font-medium text-muted-foreground">Students</th>
                    <th className="p-4 font-medium text-muted-foreground">Status</th>
                    <th className="p-4 w-12" />
                  </tr>
                </thead>
                <tbody>
                  {courses.map((c) => {
                    const isUploading = uploadingId === c.id;
                    return (
                      <tr key={c.id} className="group border-b border-border/50 last:border-0 hover:bg-muted/40 transition-colors">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => fileInputRefs.current[c.id]?.click()}
                              disabled={isUploading}
                              className="relative shrink-0"
                              aria-label="Change thumbnail"
                            >
                              <CourseThumbnail title={c.title} category={c.category} thumbnailUrl={c.thumbnail_url} />
                              <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-background/70 opacity-0 hover:opacity-100 transition-opacity">
                                {isUploading ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <ImagePlus className="h-4 w-4 text-foreground" />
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
                            <div className="min-w-0 max-w-[260px]">
                              <CourseNameLink courseId={c.id} title={c.title} subtitle={c.subtitle} basePath="/instructor" />
                            </div>
                          </div>
                        </td>
                        <td className="p-4 text-muted-foreground">{c.category}</td>
                        <td className="p-4 text-muted-foreground">{c.level}</td>
                        <td className="p-4">
                          <span className="inline-flex items-center gap-1 text-muted-foreground">
                            <Users className="h-3 w-3" /> {c.students_count || 0}
                          </span>
                        </td>
                        <td className="p-4">
                          <StatusBadge
                            status={c.status || (c.is_published ? "published" : "draft")}
                            variant="instructor"
                          />
                        </td>
                        <td className="p-4">
                          <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                            <CourseActionsMenu
                              courseId={c.id}
                              status={c.status || "draft"}
                              basePath="/instructor"
                              isAdmin={false}
                              onSubmitForReview={() => setSubmitId(c.id)}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      <AlertDialog open={!!submitId} onOpenChange={() => setSubmitId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Submit for review?</AlertDialogTitle>
            <AlertDialogDescription>
              Your course will be locked from edits while an admin reviews it. You'll be notified when it's approved or sent back.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleSubmitForReview}>Submit</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default InstructorCourses;
