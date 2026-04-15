import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from "@/components/ui/alert-dialog";
import { Search, Pencil, Trash2, GraduationCap, BookOpen } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

interface Instructor {
  user_id: string;
  full_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  created_at: string;
  course_count: number;
  total_students: number;
}

const AdminInstructors = () => {
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editInstructor, setEditInstructor] = useState<Instructor | null>(null);
  const [deleteInstructor, setDeleteInstructor] = useState<Instructor | null>(null);
  const [editForm, setEditForm] = useState({ full_name: "", bio: "" });

  const fetchInstructors = async () => {
    const { data: roles } = await supabase.from("user_roles").select("user_id").eq("role", "instructor");
    if (!roles?.length) { setLoading(false); return; }

    const ids = roles.map((r) => r.user_id);
    const [profilesRes, coursesRes] = await Promise.all([
      supabase.from("profiles").select("user_id, full_name, bio, avatar_url, created_at").in("user_id", ids),
      supabase.from("courses").select("instructor_id, students_count").in("instructor_id", ids),
    ]);

    const courseStats: Record<string, { count: number; students: number }> = {};
    (coursesRes.data || []).forEach((c) => {
      if (!courseStats[c.instructor_id]) courseStats[c.instructor_id] = { count: 0, students: 0 };
      courseStats[c.instructor_id].count++;
      courseStats[c.instructor_id].students += c.students_count || 0;
    });

    setInstructors(
      (profilesRes.data || []).map((p) => ({
        ...p,
        course_count: courseStats[p.user_id]?.count || 0,
        total_students: courseStats[p.user_id]?.students || 0,
      }))
    );
    setLoading(false);
  };

  useEffect(() => { fetchInstructors(); }, []);

  const openEdit = (inst: Instructor) => {
    setEditInstructor(inst);
    setEditForm({ full_name: inst.full_name || "", bio: inst.bio || "" });
  };

  const handleUpdate = async () => {
    if (!editInstructor) return;
    const { error } = await supabase.from("profiles").update({
      full_name: editForm.full_name.trim() || null,
      bio: editForm.bio.trim() || null,
    }).eq("user_id", editInstructor.user_id);

    if (error) { toast({ title: "Update failed", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Instructor updated" });
    setEditInstructor(null);
    fetchInstructors();
  };

  const handleDemote = async () => {
    if (!deleteInstructor) return;
    // Demote to student role
    await supabase.from("user_roles").update({ role: "student" as any }).eq("user_id", deleteInstructor.user_id);
    toast({ title: "Instructor demoted to student" });
    setDeleteInstructor(null);
    fetchInstructors();
  };

  const filtered = instructors.filter((i) =>
    (i.full_name || "").toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="flex min-h-[60vh] items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Instructors</h1>
        <p className="text-sm text-muted-foreground">Manage platform instructors ({instructors.length} total)</p>
      </div>

      <div className="relative w-full max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search instructors..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                <GraduationCap className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Instructors</p>
                <p className="text-xl font-bold">{instructors.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-info/10">
                <BookOpen className="h-5 w-5 text-info" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Courses</p>
                <p className="text-xl font-bold">{instructors.reduce((s, i) => s + i.course_count, 0)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10">
                <GraduationCap className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total Students Taught</p>
                <p className="text-xl font-bold">{instructors.reduce((s, i) => s + i.total_students, 0).toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="p-4 font-medium text-muted-foreground">Instructor</th>
                  <th className="p-4 font-medium text-muted-foreground">Bio</th>
                  <th className="p-4 font-medium text-muted-foreground">Courses</th>
                  <th className="p-4 font-medium text-muted-foreground">Students</th>
                  <th className="p-4 font-medium text-muted-foreground">Joined</th>
                  <th className="p-4 font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((inst) => (
                  <tr key={inst.user_id} className="border-b border-border/50 last:border-0 hover:bg-muted/30">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarFallback className="bg-primary/10 text-xs font-medium text-primary">
                            {(inst.full_name || "I").slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <p className="font-medium">{inst.full_name || "Unnamed"}</p>
                      </div>
                    </td>
                    <td className="p-4 text-muted-foreground truncate max-w-[200px]">{inst.bio || "—"}</td>
                    <td className="p-4">
                      <Badge variant="outline">{inst.course_count}</Badge>
                    </td>
                    <td className="p-4">{inst.total_students.toLocaleString()}</td>
                    <td className="p-4 text-muted-foreground">{new Date(inst.created_at).toLocaleDateString()}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(inst)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteInstructor(inst)} title="Demote to student">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">No instructors found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={!!editInstructor} onOpenChange={() => setEditInstructor(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Instructor</DialogTitle>
            <DialogDescription>Update instructor profile details</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div><Label>Full Name</Label><Input value={editForm.full_name} onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })} /></div>
            <div><Label>Bio</Label><Input value={editForm.bio} onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditInstructor(null)}>Cancel</Button>
            <Button onClick={handleUpdate}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Demote confirmation */}
      <AlertDialog open={!!deleteInstructor} onOpenChange={() => setDeleteInstructor(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Demote Instructor</AlertDialogTitle>
            <AlertDialogDescription>This will change {deleteInstructor?.full_name || "this instructor"}'s role to student. Their courses will remain on the platform.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDemote} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Demote</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminInstructors;
