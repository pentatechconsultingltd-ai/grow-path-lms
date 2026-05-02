import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from "@/components/ui/alert-dialog";
import {
  BookOpen, Plus, Search, Pencil, Trash2, Star, Eye, EyeOff
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { PageLoading } from "@/components/ui/skeletons";
import { requireAuth, mapSupabaseError } from "@/lib/authz";

interface Course {
  id: string;
  title: string;
  description: string | null;
  category: string;
  level: string;
  price: number;
  is_published: boolean;
  students_count: number | null;
  rating: number | null;
  instructor_id: string;
  instructor_name?: string;
}

const categories = ["Web Development", "Data Science", "Design", "Business", "Marketing", "Mobile Development", "Cloud Computing", "Cybersecurity"];
const levels = ["Beginner", "Intermediate", "Advanced"];

const AdminCourses = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Course | null>(null);

  const [form, setForm] = useState({
    title: "", description: "", category: "Web Development", level: "Beginner", price: "0", is_published: false, instructor_id: ""
  });

  const [instructors, setInstructors] = useState<{ user_id: string; full_name: string }[]>([]);

  const fetchCourses = async () => {
    const { data } = await supabase.from("courses").select("*").order("created_at", { ascending: false });
    if (!data) return;
    const instructorIds = [...new Set(data.map((c) => c.instructor_id))];
    const { data: profiles } = await supabase.from("profiles").select("user_id, full_name").in("user_id", instructorIds);
    const nameMap = Object.fromEntries((profiles || []).map((p) => [p.user_id, p.full_name || "Unknown"]));
    setCourses(data.map((c) => ({ ...c, instructor_name: nameMap[c.instructor_id] || "Unknown" })));
    setLoading(false);
  };

  const fetchInstructors = async () => {
    const { data: roles } = await supabase.from("user_roles").select("user_id").eq("role", "instructor");
    if (!roles?.length) return;
    const ids = roles.map((r) => r.user_id);
    const { data: profiles } = await supabase.from("profiles").select("user_id, full_name").in("user_id", ids);
    setInstructors((profiles || []).map((p) => ({ user_id: p.user_id, full_name: p.full_name || "Unknown" })));
  };

  useEffect(() => { fetchCourses(); fetchInstructors(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ title: "", description: "", category: "Web Development", level: "Beginner", price: "0", is_published: false, instructor_id: instructors[0]?.user_id || "" });
    setDialogOpen(true);
  };

  const openEdit = (course: Course) => {
    setEditing(course);
    setForm({
      title: course.title,
      description: course.description || "",
      category: course.category,
      level: course.level,
      price: String(course.price),
      is_published: course.is_published,
      instructor_id: course.instructor_id,
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.title.trim()) { toast({ title: "Title is required", variant: "destructive" }); return; }
    if (!form.instructor_id) { toast({ title: "Select an instructor", variant: "destructive" }); return; }

    try {
      const ctx = await requireAuth();
      if (!ctx.isAdmin) {
        toast({ title: "Admin access required", variant: "destructive" });
        return;
      }
      // eslint-disable-next-line no-console
      console.debug("[admin courses] save", { userId: ctx.userId, role: ctx.role, editing: !!editing });

      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        category: form.category,
        level: form.level,
        price: parseFloat(form.price) || 0,
        is_published: form.is_published,
        instructor_id: form.instructor_id, // admin policy allows any value
      };

      if (editing) {
        const { error } = await supabase.from("courses").update(payload).eq("id", editing.id);
        if (error) throw error;
        toast({ title: "Course updated" });
      } else {
        const { error } = await supabase.from("courses").insert(payload);
        if (error) throw error;
        toast({ title: "Course created" });
      }
      setDialogOpen(false);
      fetchCourses();
    } catch (error) {
      toast({ title: editing ? "Update failed" : "Create failed", description: mapSupabaseError(error), variant: "destructive" });
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await requireAuth();
      const { error } = await supabase.from("courses").delete().eq("id", deleteId);
      if (error) throw error;
      toast({ title: "Course deleted" });
      setDeleteId(null);
      fetchCourses();
    } catch (error) {
      toast({ title: "Delete failed", description: mapSupabaseError(error), variant: "destructive" });
    }
  };

  const togglePublish = async (course: Course) => {
    await supabase.from("courses").update({ is_published: !course.is_published }).eq("id", course.id);
    fetchCourses();
  };

  const filtered = courses.filter((c) =>
    c.title.toLowerCase().includes(search.toLowerCase()) ||
    c.category.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <PageLoading />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Courses</h1>
          <p className="text-sm text-muted-foreground">Manage all platform courses</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild><Link to="/admin/create-course"><Plus className="mr-2 h-4 w-4" />Full Course Builder</Link></Button>
          <Button onClick={openCreate}><Plus className="mr-2 h-4 w-4" />Quick Add</Button>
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
                  <th className="p-4 font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((course) => (
                  <tr key={course.id} className="border-b border-border/50 last:border-0 hover:bg-muted/30">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg gradient-hero">
                          <BookOpen className="h-4 w-4 text-primary-foreground" />
                        </div>
                        <span className="font-medium truncate max-w-[200px]">{course.title}</span>
                      </div>
                    </td>
                    <td className="p-4 text-muted-foreground">{course.instructor_name}</td>
                    <td className="p-4 text-muted-foreground">{course.category}</td>
                    <td className="p-4"><Badge variant="outline">{course.level}</Badge></td>
                    <td className="p-4">KES {course.price.toLocaleString()}</td>
                    <td className="p-4">{course.students_count || 0}</td>
                    <td className="p-4">
                      <Badge className={course.is_published ? "bg-success/10 text-success border-0" : "bg-warning/10 text-warning border-0"}>
                        {course.is_published ? "Published" : "Draft"}
                      </Badge>
                    </td>
                    <td className="p-4">
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" asChild title="Edit Curriculum">
                            <Link to={`/admin/course/${course.id}/curriculum`}><BookOpen className="h-4 w-4" /></Link>
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => togglePublish(course)} title={course.is_published ? "Unpublish" : "Publish"}>
                            {course.is_published ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(course)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteId(course.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={8} className="p-8 text-center text-muted-foreground">No courses found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Course" : "Create Course"}</DialogTitle>
            <DialogDescription>{editing ? "Update course details" : "Add a new course to the platform"}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div><Label>Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
            <div><Label>Description</Label><Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Category</Label>
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Level</Label>
                <Select value={form.level} onValueChange={(v) => setForm({ ...form, level: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{levels.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Price (KES)</Label><Input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
              <div><Label>Instructor</Label>
                <Select value={form.instructor_id} onValueChange={(v) => setForm({ ...form, instructor_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Select instructor" /></SelectTrigger>
                  <SelectContent>{instructors.map((i) => <SelectItem key={i.user_id} value={i.user_id}>{i.full_name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="published" checked={form.is_published} onChange={(e) => setForm({ ...form, is_published: e.target.checked })} className="rounded" />
              <Label htmlFor="published">Published</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave}>{editing ? "Update" : "Create"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
