import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription, DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Search, Pencil, Trash2, GraduationCap, BookOpen, Plus, Ban, ShieldOff } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";

interface Instructor {
  user_id: string;
  full_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  created_at: string;
  is_suspended: boolean;
  course_count: number;
  total_students: number;
}

const AdminInstructors = () => {
  const [instructors, setInstructors] = useState<Instructor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [editInstructor, setEditInstructor] = useState<Instructor | null>(null);
  const [fireInstructor, setFireInstructor] = useState<Instructor | null>(null);
  const [editForm, setEditForm] = useState({ full_name: "", bio: "" });

  // Create
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ email: "", password: "", full_name: "", bio: "" });
  const [creating, setCreating] = useState(false);

  const fetchInstructors = async () => {
    const { data: roles } = await supabase.from("user_roles").select("user_id").eq("role", "instructor");
    if (!roles?.length) { setInstructors([]); setLoading(false); return; }

    const ids = roles.map((r) => r.user_id);
    const [profilesRes, coursesRes] = await Promise.all([
      supabase.from("profiles").select("user_id, full_name, bio, avatar_url, created_at, is_suspended").in("user_id", ids),
      supabase.from("courses").select("instructor_id, students_count").in("instructor_id", ids),
    ]);

    const stats: Record<string, { count: number; students: number }> = {};
    (coursesRes.data || []).forEach((c) => {
      if (!stats[c.instructor_id]) stats[c.instructor_id] = { count: 0, students: 0 };
      stats[c.instructor_id].count++;
      stats[c.instructor_id].students += c.students_count || 0;
    });

    setInstructors(
      (profilesRes.data || []).map((p: any) => ({
        ...p,
        course_count: stats[p.user_id]?.count || 0,
        total_students: stats[p.user_id]?.students || 0,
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

  const handleCreate = async () => {
    if (!createForm.email.trim() || !createForm.password.trim()) {
      toast({ title: "Email and password required", variant: "destructive" });
      return;
    }
    setCreating(true);
    const { data, error } = await supabase.functions.invoke("admin-instructor-manage", {
      body: { action: "create", ...createForm, email: createForm.email.trim().toLowerCase() },
    });
    setCreating(false);
    if (error || (data as any)?.error) {
      toast({ title: "Create failed", description: (data as any)?.error || error?.message, variant: "destructive" });
      return;
    }
    toast({ title: "Instructor created", description: "They can now sign in with the temporary password." });
    setCreateOpen(false);
    setCreateForm({ email: "", password: "", full_name: "", bio: "" });
    fetchInstructors();
  };

  const handleSuspendToggle = async (inst: Instructor) => {
    const next = !inst.is_suspended;
    const { data, error } = await supabase.functions.invoke("admin-instructor-manage", {
      body: { action: "suspend", user_id: inst.user_id, suspended: next },
    });
    if (error || (data as any)?.error) {
      toast({ title: "Failed", description: (data as any)?.error || error?.message, variant: "destructive" });
      return;
    }
    toast({ title: next ? "Instructor suspended" : "Instructor reinstated" });
    fetchInstructors();
  };

  const handleFire = async () => {
    if (!fireInstructor) return;
    const { data, error } = await supabase.functions.invoke("admin-instructor-manage", {
      body: { action: "fire", user_id: fireInstructor.user_id },
    });
    if (error || (data as any)?.error) {
      toast({ title: "Failed", description: (data as any)?.error || error?.message, variant: "destructive" });
      return;
    }
    toast({ title: "Instructor account deleted" });
    setFireInstructor(null);
    fetchInstructors();
  };

  const filtered = instructors.filter((i) =>
    (i.full_name || "").toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Instructors</h1>
          <p className="text-sm text-muted-foreground">Manage platform instructors ({instructors.length} total)</p>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-1" /> Add Instructor</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Instructor</DialogTitle>
              <DialogDescription>Create an instructor account with a temporary password they'll use to sign in.</DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div><Label>Full name</Label><Input value={createForm.full_name} onChange={(e) => setCreateForm({ ...createForm, full_name: e.target.value })} placeholder="Jane Doe" /></div>
              <div><Label>Email</Label><Input type="email" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} placeholder="jane@example.com" /></div>
              <div><Label>Temporary password</Label><Input type="text" value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} placeholder="Min 6 characters" /></div>
              <div><Label>Bio (optional)</Label><Input value={createForm.bio} onChange={(e) => setCreateForm({ ...createForm, bio: e.target.value })} /></div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={creating}>{creating ? "Creating..." : "Create"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="relative w-full max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search instructors..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card><CardContent className="p-5"><div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10"><GraduationCap className="h-5 w-5 text-primary" /></div>
          <div><p className="text-xs text-muted-foreground">Total Instructors</p><p className="text-xl font-bold">{instructors.length}</p></div>
        </div></CardContent></Card>
        <Card><CardContent className="p-5"><div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-info/10"><BookOpen className="h-5 w-5 text-info" /></div>
          <div><p className="text-xs text-muted-foreground">Total Courses</p><p className="text-xl font-bold">{instructors.reduce((s, i) => s + i.course_count, 0)}</p></div>
        </div></CardContent></Card>
        <Card><CardContent className="p-5"><div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-success/10"><GraduationCap className="h-5 w-5 text-success" /></div>
          <div><p className="text-xs text-muted-foreground">Total Students Taught</p><p className="text-xl font-bold">{instructors.reduce((s, i) => s + i.total_students, 0).toLocaleString()}</p></div>
        </div></CardContent></Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="p-4 font-medium text-muted-foreground">Instructor</th>
                  <th className="p-4 font-medium text-muted-foreground">Status</th>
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
                        <div>
                          <p className="font-medium">{inst.full_name || "Unnamed"}</p>
                          {inst.bio && <p className="text-xs text-muted-foreground line-clamp-1 max-w-xs">{inst.bio}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      {inst.is_suspended
                        ? <Badge variant="destructive" className="gap-1"><Ban className="h-3 w-3" /> Suspended</Badge>
                        : <Badge variant="outline" className="border-success/40 text-success">Active</Badge>}
                    </td>
                    <td className="p-4"><Badge variant="outline">{inst.course_count}</Badge></td>
                    <td className="p-4">{inst.total_students.toLocaleString()}</td>
                    <td className="p-4 text-muted-foreground">{new Date(inst.created_at).toLocaleDateString()}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1.5" title={inst.is_suspended ? "Reinstate" : "Suspend"}>
                          <Switch checked={!inst.is_suspended} onCheckedChange={() => handleSuspendToggle(inst)} />
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(inst)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setFireInstructor(inst)} title="Fire (delete account)">
                          <ShieldOff className="h-4 w-4" />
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

      {/* Edit */}
      <Dialog open={!!editInstructor} onOpenChange={() => setEditInstructor(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Edit Instructor</DialogTitle><DialogDescription>Update instructor profile details</DialogDescription></DialogHeader>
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

      {/* Fire */}
      <AlertDialog open={!!fireInstructor} onOpenChange={() => setFireInstructor(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Fire Instructor?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes <strong>{fireInstructor?.full_name || "this instructor"}</strong>'s account. They will lose all access immediately. Their courses will remain on the platform.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleFire} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete account</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AdminInstructors;
