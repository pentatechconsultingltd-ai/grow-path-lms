import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle,
} from "@/components/ui/sheet";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { BookOpen, Plus, Search } from "@/components/icons";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { PageLoading } from "@/components/ui/skeletons";
import { requireAuth, mapSupabaseError } from "@/lib/authz";
import { useTenant } from "@/contexts/TenantContext";
import CourseNameLink from "@/components/courses/CourseNameLink";
import CourseThumbnail from "@/components/courses/CourseThumbnail";
import InstructorCell from "@/components/courses/InstructorCell";
import StatusBadge from "@/components/courses/StatusBadge";
import CourseActionsMenu from "@/components/courses/CourseActionsMenu";
import { logAudit } from "@/lib/auditLog";

interface Course {
  id: string;
  title: string;
  subtitle: string | null;
  category: string;
  level: string;
  price: number;
  status: string;
  is_published: boolean;
  students_count: number | null;
  thumbnail_url: string | null;
  instructor_id: string;
  created_by: string | null;
}

interface CourseRow extends Course {
  instructor_name: string | null;
  creator_name: string | null;
  creator_role: "admin" | "instructor" | null;
}

const categories = [
  "Web Development", "Data Science", "Design", "Business", "Marketing",
  "Mobile Development", "Cloud Computing", "Cybersecurity",
];
const levels = ["Beginner", "Intermediate", "Advanced"];

const AdminCourses = () => {
  const navigate = useNavigate();
  const { tenant } = useTenant();
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [sheetOpen, setSheetOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [instructors, setInstructors] = useState<{ user_id: string; full_name: string }[]>([]);

  const [form, setForm] = useState({
    title: "",
    category: "Web Development",
    level: "Beginner",
    instructor_id: "",
    price: "0",
    publishNow: "draft" as "draft" | "publish",
  });
  const [submitting, setSubmitting] = useState(false);

  const fetchCourses = async () => {
    let q = supabase
      .from("courses")
      .select("id, title, subtitle, category, level, price, status, is_published, students_count, thumbnail_url, instructor_id, created_by, tenant_id")
      .order("created_at", { ascending: false });
    if (tenant?.id) q = q.eq("tenant_id", tenant.id);
    const { data } = await q;
    if (!data) { setLoading(false); return; }

    const userIds = Array.from(new Set([
      ...data.map((c) => c.instructor_id).filter(Boolean),
      ...data.map((c) => c.created_by).filter(Boolean) as string[],
    ]));

    const [{ data: profiles }, { data: roles }] = await Promise.all([
      supabase.from("profiles").select("user_id, full_name").in("user_id", userIds),
      supabase.from("user_roles").select("user_id, role").in("user_id", userIds),
    ]);
    const nameMap = Object.fromEntries((profiles || []).map((p) => [p.user_id, p.full_name || null]));
    const roleMap: Record<string, "admin" | "instructor"> = {};
    (roles || []).forEach((r: any) => {
      // admin wins over instructor for attribution
      if (roleMap[r.user_id] === "admin") return;
      if (r.role === "admin" || r.role === "instructor") roleMap[r.user_id] = r.role;
    });

    setCourses(
      data.map((c) => {
        const creatorId = c.created_by || c.instructor_id;
        const instructorRole = roleMap[c.instructor_id];
        const assignedName =
          c.instructor_id && instructorRole === "instructor" ? nameMap[c.instructor_id] : null;
        return {
          ...c,
          instructor_name: assignedName,
          creator_name: creatorId ? nameMap[creatorId] || null : null,
          creator_role: creatorId ? roleMap[creatorId] || null : null,
        } as CourseRow;
      })
    );
    setLoading(false);
  };

  const fetchInstructors = async () => {
    const { data: roles } = await supabase.from("user_roles").select("user_id").eq("role", "instructor");
    if (!roles?.length) return;
    const ids = roles.map((r) => r.user_id);
    const { data: profiles } = await supabase.from("profiles").select("user_id, full_name").in("user_id", ids);
    setInstructors((profiles || []).map((p) => ({ user_id: p.user_id, full_name: p.full_name || "Unnamed" })));
  };

  useEffect(() => { fetchCourses(); fetchInstructors(); }, [tenant?.id]);

  const openQuickAdd = () => {
    setForm({
      title: "",
      category: "Web Development",
      level: "Beginner",
      instructor_id: "",
      price: "0",
      publishNow: "draft",
    });
    setSheetOpen(true);
  };

  const handleQuickAdd = async () => {
    if (!form.title.trim()) {
      toast({ title: "Title is required", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      const ctx = await requireAuth();
      if (!ctx.isAdmin) {
        toast({ title: "Admin access required", variant: "destructive" });
        return;
      }
      const publish = form.publishNow === "publish";
      const payload: any = {
        title: form.title.trim(),
        category: form.category,
        level: form.level,
        price: parseFloat(form.price) || 0,
        is_published: publish,
        status: publish ? "published" : "draft",
        instructor_id: form.instructor_id || ctx.userId,
        created_by: ctx.userId,
        ...(tenant?.id ? { tenant_id: tenant.id } : {}),
      };
      const { data, error } = await supabase
        .from("courses")
        .insert(payload)
        .select("id")
        .single();
      if (error) throw error;
      toast({ title: "Course created", description: "Opening the course builder…" });
      setSheetOpen(false);
      navigate(`/admin/course/${data.id}/curriculum`);
    } catch (err) {
      toast({
        title: "Create failed",
        description: mapSupabaseError(err, "create the course"),
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleChangeStatus = async (courseId: string, next: "draft" | "under_review" | "published" | "archived") => {
    const prev = courses.find((c) => c.id === courseId);
    const { error } = await supabase
      .from("courses")
      .update({ status: next, is_published: next === "published" })
      .eq("id", courseId);
    if (error) {
      toast({ title: "Update failed", description: mapSupabaseError(error), variant: "destructive" });
      return;
    }
    if (next === "published" && prev && !prev.is_published) {
      logAudit("course.published", { targetType: "course", targetId: courseId, targetLabel: prev.title });
    } else if (next !== "published" && prev?.is_published) {
      logAudit("course.unpublished", { targetType: "course", targetId: courseId, targetLabel: prev.title, metadata: { status: next } });
    }
    toast({ title: `Status set to ${next}` });
    fetchCourses();
  };

  const handleDuplicate = async (course: CourseRow) => {
    try {
      const ctx = await requireAuth();
      const { error } = await supabase.from("courses").insert({
        title: `${course.title} (Copy)`,
        subtitle: course.subtitle,
        category: course.category,
        level: course.level,
        price: course.price,
        is_published: false,
        status: "draft",
        instructor_id: course.instructor_id,
        created_by: ctx.userId,
        thumbnail_url: course.thumbnail_url,
      });
      if (error) throw error;
      toast({ title: "Course duplicated" });
      fetchCourses();
    } catch (err) {
      toast({ title: "Duplicate failed", description: mapSupabaseError(err), variant: "destructive" });
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      const { error } = await supabase.from("courses").delete().eq("id", deleteId);
      if (error) throw error;
      toast({ title: "Course deleted" });
      setDeleteId(null);
      fetchCourses();
    } catch (err) {
      toast({ title: "Delete failed", description: mapSupabaseError(err), variant: "destructive" });
    }
  };

  const filtered = courses.filter((c) =>
    c.title.toLowerCase().includes(search.toLowerCase()) ||
    c.category.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <PageLoading />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Courses</h1>
          <p className="text-sm text-muted-foreground">Manage all platform courses</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link to="/admin/create-course"><BookOpen className="mr-2 h-4 w-4" />Full Course Builder</Link>
          </Button>
          <Button onClick={openQuickAdd}><Plus className="mr-2 h-4 w-4" />Quick Add</Button>
        </div>
      </div>

      <div className="relative w-full max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search courses..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="p-4 font-medium text-muted-foreground">Course</th>
                  <th className="p-4 font-medium text-muted-foreground">Instructor</th>
                  <th className="p-4 font-medium text-muted-foreground">Category</th>
                  <th className="p-4 font-medium text-muted-foreground">Level</th>
                  <th className="p-4 font-medium text-muted-foreground">Price</th>
                  <th className="p-4 font-medium text-muted-foreground">Students</th>
                  <th className="p-4 font-medium text-muted-foreground">Status</th>
                  <th className="p-4 w-12" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((course) => (
                  <tr key={course.id} className="group border-b border-border/50 last:border-0 hover:bg-muted/40 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <CourseThumbnail title={course.title} category={course.category} thumbnailUrl={course.thumbnail_url} />
                        <div className="min-w-0 max-w-[260px]">
                          <CourseNameLink
                            courseId={course.id}
                            title={course.title}
                            subtitle={course.subtitle}
                            basePath="/admin"
                          />
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <InstructorCell
                        creatorRole={course.creator_role}
                        creatorName={course.creator_name}
                        assignedInstructorName={course.instructor_name}
                      />
                    </td>
                    <td className="p-4 text-muted-foreground">{course.category}</td>
                    <td className="p-4 text-muted-foreground">{course.level}</td>
                    <td className="p-4">KES {Number(course.price).toLocaleString()}</td>
                    <td className="p-4">{course.students_count || 0}</td>
                    <td className="p-4"><StatusBadge status={course.status || (course.is_published ? "published" : "draft")} /></td>
                    <td className="p-4">
                      <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                        <CourseActionsMenu
                          courseId={course.id}
                          status={course.status || "draft"}
                          basePath="/admin"
                          isAdmin
                          onEditInfo={() => navigate(`/admin/create-course?edit=${course.id}`)}
                          onDuplicate={() => handleDuplicate(course)}
                          onChangeStatus={(next) => handleChangeStatus(course.id, next)}
                          onAssignInstructor={() => navigate(`/admin/assignments?course=${course.id}`)}
                          onDelete={() => setDeleteId(course.id)}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="p-12">
                      <div className="flex flex-col items-center justify-center gap-4 text-center">
                        <BookOpen className="h-12 w-12 text-muted-foreground/40" />
                        <p className="text-sm text-muted-foreground">No courses yet</p>
                        <Button onClick={openQuickAdd}>
                          <Plus className="mr-2 h-4 w-4" /> Create your first course
                        </Button>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Quick Add Sheet */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent className="w-full sm:max-w-md overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Quick Add Course</SheetTitle>
            <SheetDescription>Create a course shell, then jump into the builder to add lessons.</SheetDescription>
          </SheetHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Course Title *</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Intro to Cloud Computing" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Category *</Label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Level</Label>
                <Select value={form.level} onValueChange={(v) => setForm({ ...form, level: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{levels.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Assign Instructor</Label>
              <Select value={form.instructor_id} onValueChange={(v) => setForm({ ...form, instructor_id: v })}>
                <SelectTrigger><SelectValue placeholder="Leave empty to keep as Admin" /></SelectTrigger>
                <SelectContent>
                  {instructors.map((i) => <SelectItem key={i.user_id} value={i.user_id}>{i.full_name}</SelectItem>)}
                </SelectContent>
              </Select>
              <p className="mt-1 text-xs text-muted-foreground">If empty, the course will show your Admin badge as creator.</p>
            </div>
            <div>
              <Label>Price (KES)</Label>
              <Input type="number" min={0} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            </div>
            <div>
              <Label>Status on create</Label>
              <RadioGroup
                value={form.publishNow}
                onValueChange={(v) => setForm({ ...form, publishNow: v as "draft" | "publish" })}
                className="mt-2 grid grid-cols-2 gap-2"
              >
                <Label className="flex cursor-pointer items-center gap-2 rounded-md border p-3 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5">
                  <RadioGroupItem value="draft" /> Save as Draft
                </Label>
                <Label className="flex cursor-pointer items-center gap-2 rounded-md border p-3 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5">
                  <RadioGroupItem value="publish" /> Publish now
                </Label>
              </RadioGroup>
            </div>
          </div>
          <SheetFooter>
            <Button variant="outline" onClick={() => setSheetOpen(false)} disabled={submitting}>Cancel</Button>
            <Button onClick={handleQuickAdd} disabled={submitting}>
              {submitting ? "Creating…" : "Create & Open Builder"}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Course</AlertDialogTitle>
            <AlertDialogDescription>This action cannot be undone. This will permanently delete this course and all its content.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminCourses;
