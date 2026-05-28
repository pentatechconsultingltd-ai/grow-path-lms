import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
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
import { Search, Pencil, Trash2, Plus, Eye, Link2 } from "@/components/icons";
import { logAudit } from "@/lib/auditLog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";
import { PageLoading } from "@/components/ui/skeletons";
import { mapSupabaseError } from "@/lib/authz";

interface UserRow {
  user_id: string;
  full_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  role: string;
  created_at: string;
}

const roleColors: Record<string, string> = {
  admin: "bg-warning/10 text-warning border-0",
  instructor: "bg-primary/10 text-primary border-0",
  student: "bg-info/10 text-info border-0",
};

const AdminUsers = () => {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [editUser, setEditUser] = useState<UserRow | null>(null);
  const [deleteUser, setDeleteUser] = useState<UserRow | null>(null);
  const [editForm, setEditForm] = useState({ full_name: "", bio: "", role: "student" });
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ email: "", password: "", full_name: "", role: "student" });
  const [creating, setCreating] = useState(false);
  const [mergeFor, setMergeFor] = useState<UserRow | null>(null);
  const [mergeWith, setMergeWith] = useState<UserRow | null>(null);
  const [merging, setMerging] = useState(false);

  const fetchUsers = async () => {
    const [profilesRes, rolesRes] = await Promise.all([
      supabase.from("profiles").select("user_id, full_name, bio, avatar_url, created_at"),
      supabase.from("user_roles").select("user_id, role"),
    ]);
    const roleMap = Object.fromEntries((rolesRes.data || []).map((r) => [r.user_id, r.role]));
    const merged: UserRow[] = (profilesRes.data || []).map((p) => ({
      ...p,
      role: roleMap[p.user_id] || "student",
    }));
    setUsers(merged);
    setLoading(false);
  };

  useEffect(() => { fetchUsers(); }, []);

  const openEdit = (user: UserRow) => {
    setEditUser(user);
    setEditForm({ full_name: user.full_name || "", bio: user.bio || "", role: user.role });
  };

  const handleUpdate = async () => {
    if (!editUser) return;
    const { error: profileErr } = await supabase.from("profiles").update({
      full_name: editForm.full_name.trim() || null,
      bio: editForm.bio.trim() || null,
    }).eq("user_id", editUser.user_id);

    if (profileErr) { toast({ title: "Update failed", description: mapSupabaseError(profileErr, "update profile"), variant: "destructive" }); return; }

    if (editForm.role !== editUser.role) {
      const { error: roleErr } = await supabase.from("user_roles").update({ role: editForm.role as any }).eq("user_id", editUser.user_id);
      if (roleErr) { toast({ title: "Role update failed", description: mapSupabaseError(roleErr, "update role"), variant: "destructive" }); return; }
      logAudit("user.role_changed", { targetType: "user", targetId: editUser.user_id, targetLabel: editUser.full_name || editUser.user_id, metadata: { from: editUser.role, to: editForm.role } });
    }

    toast({ title: "User updated" });
    setEditUser(null);
    fetchUsers();
  };

  const handleDelete = async () => {
    if (!deleteUser) return;
    const { error: e1 } = await supabase.from("user_roles").delete().eq("user_id", deleteUser.user_id);
    if (e1) { toast({ title: "Delete failed", description: mapSupabaseError(e1, "remove user"), variant: "destructive" }); return; }
    const { error: e2 } = await supabase.from("profiles").delete().eq("user_id", deleteUser.user_id);
    if (e2) { toast({ title: "Delete failed", description: mapSupabaseError(e2, "remove user"), variant: "destructive" }); return; }
    logAudit("user.deleted", { targetType: "user", targetId: deleteUser.user_id, targetLabel: deleteUser.full_name || deleteUser.user_id });
    toast({ title: "User removed" });
    setDeleteUser(null);
    fetchUsers();
  };

  const handleCreate = async () => {
    if (!createForm.email || !createForm.password || !createForm.role) {
      toast({ title: "Please fill all required fields", variant: "destructive" });
      return;
    }
    if (createForm.password.length < 6) {
      toast({ title: "Password must be at least 6 characters", variant: "destructive" });
      return;
    }
    setCreating(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await supabase.functions.invoke("create-user", {
        body: {
          email: createForm.email,
          password: createForm.password,
          full_name: createForm.full_name,
          role: createForm.role,
        },
      });
      if (res.error || res.data?.error) {
        toast({ title: "Failed to create user", description: res.data?.error || res.error?.message, variant: "destructive" });
      } else {
        logAudit("user.created", { targetType: "user", targetLabel: createForm.email, metadata: { role: createForm.role, full_name: createForm.full_name } });
        toast({ title: "User created successfully" });
        setShowCreate(false);
        setCreateForm({ email: "", password: "", full_name: "", role: "student" });
        // Small delay for the trigger to create profile/role
        setTimeout(() => fetchUsers(), 1000);
      }
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
    setCreating(false);
  };

  const normalizeName = (n: string | null) => (n || "").trim().toLowerCase().replace(/\s+/g, " ");
  const duplicatesByName = (() => {
    const map = new Map<string, UserRow[]>();
    users.forEach((u) => {
      const key = normalizeName(u.full_name);
      if (!key) return;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(u);
    });
    return map;
  })();

  const findDuplicateFor = (u: UserRow): UserRow | null => {
    const key = normalizeName(u.full_name);
    if (!key) return null;
    const group = duplicatesByName.get(key) || [];
    if (group.length < 2) return null;
    // Pick the other most-recent duplicate to surface
    return group.find((x) => x.user_id !== u.user_id) || null;
  };

  const openMerge = (a: UserRow) => {
    const b = findDuplicateFor(a);
    if (!b) return;
    // Order: older first (kept), newer second (deleted)
    const [older, newer] = new Date(a.created_at).getTime() <= new Date(b.created_at).getTime() ? [a, b] : [b, a];
    setMergeFor(older);
    setMergeWith(newer);
  };

  const handleMerge = async () => {
    if (!mergeFor || !mergeWith) return;
    setMerging(true);
    const dupId = mergeWith.user_id;
    const { error: e1 } = await supabase.from("user_roles").delete().eq("user_id", dupId);
    if (e1) { toast({ title: "Merge failed", description: mapSupabaseError(e1, "remove duplicate role"), variant: "destructive" }); setMerging(false); return; }
    const { error: e2 } = await supabase.from("profiles").delete().eq("user_id", dupId);
    if (e2) { toast({ title: "Merge failed", description: mapSupabaseError(e2, "remove duplicate profile"), variant: "destructive" }); setMerging(false); return; }
    logAudit("user.merged", { targetType: "user", targetId: mergeFor.user_id, targetLabel: mergeFor.full_name || mergeFor.user_id, metadata: { kept: mergeFor.user_id, removed: dupId } });
    toast({ title: "Accounts merged", description: `Kept older account, removed duplicate.` });
    setMergeFor(null); setMergeWith(null); setMerging(false);
    fetchUsers();
  };

  const filtered = users.filter((u) => {
    const matchSearch = (u.full_name || "").toLowerCase().includes(search.toLowerCase()) ||
      u.user_id.toLowerCase().includes(search.toLowerCase());
    const matchRole = roleFilter === "all" || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  if (loading) return <PageLoading />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Users</h1>
          <p className="text-sm text-muted-foreground">Manage all platform users ({users.length} total)</p>
        </div>
        <Button onClick={() => setShowCreate(true)} className="gap-2">
          <Plus className="h-4 w-4" /> Create User
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search users..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="student">Students</SelectItem>
            <SelectItem value="instructor">Instructors</SelectItem>
            <SelectItem value="admin">Admins</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="p-4 font-medium text-muted-foreground">User</th>
                  <th className="p-4 font-medium text-muted-foreground">Role</th>
                  <th className="p-4 font-medium text-muted-foreground">Bio</th>
                  <th className="p-4 font-medium text-muted-foreground">Joined</th>
                  <th className="p-4 font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((user) => (
                  <tr key={user.user_id} className="border-b border-border/50 last:border-0 hover:bg-muted/30">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarFallback className="bg-primary/10 text-xs font-medium text-primary">
                            {(user.full_name || "U").slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{user.full_name || "Unnamed"}</p>
                          <p className="text-xs text-muted-foreground truncate max-w-[180px]">{user.user_id.slice(0, 8)}...</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <Badge className={roleColors[user.role] || ""}>{user.role}</Badge>
                    </td>
                    <td className="p-4 text-muted-foreground truncate max-w-[200px]">{user.bio || " "}</td>
                    <td className="p-4 text-muted-foreground">{new Date(user.created_at).toLocaleDateString()}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => navigate(`/admin/users/${user.user_id}`)} title="View insights">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(user)} title="Edit">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        {findDuplicateFor(user) && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 gap-1 text-warning hover:text-warning"
                            onClick={() => openMerge(user)}
                            title="Merge with duplicate account"
                          >
                            <Link2 className="h-4 w-4" /> Merge
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteUser(user)} title="Remove">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No users found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Create User Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New User</DialogTitle>
            <DialogDescription>Create a new user account with a specific role</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div><Label>Email *</Label><Input type="email" placeholder="user@example.com" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} /></div>
            <div><Label>Password *</Label><Input type="password" placeholder="Min 6 characters" value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} /></div>
            <div><Label>Full Name</Label><Input placeholder="John Doe" value={createForm.full_name} onChange={(e) => setCreateForm({ ...createForm, full_name: e.target.value })} /></div>
            <div><Label>Role *</Label>
              <Select value={createForm.role} onValueChange={(v) => setCreateForm({ ...createForm, role: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="student">Student</SelectItem>
                  <SelectItem value="instructor">Instructor</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={creating}>{creating ? "Creating..." : "Create User"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editUser} onOpenChange={() => setEditUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>Update user profile and role</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div><Label>Full Name</Label><Input value={editForm.full_name} onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })} /></div>
            <div><Label>Bio</Label><Input value={editForm.bio} onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })} /></div>
            <div><Label>Role</Label>
              <Select value={editForm.role} onValueChange={(v) => setEditForm({ ...editForm, role: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="student">Student</SelectItem>
                  <SelectItem value="instructor">Instructor</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditUser(null)}>Cancel</Button>
            <Button onClick={handleUpdate}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteUser} onOpenChange={() => setDeleteUser(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove User</AlertDialogTitle>
            <AlertDialogDescription>This will remove the user's profile and role from the platform. The authentication account will remain.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Merge accounts dialog */}
      <Dialog open={!!mergeFor && !!mergeWith} onOpenChange={(o) => { if (!o) { setMergeFor(null); setMergeWith(null); } }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Merge duplicate accounts</DialogTitle>
            <DialogDescription>
              The older account will be kept. The duplicate's profile and role will be removed. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          {mergeFor && mergeWith && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                { u: mergeFor, label: "Keep (older)", tone: "border-primary/40 bg-primary/5" },
                { u: mergeWith, label: "Remove (newer duplicate)", tone: "border-destructive/40 bg-destructive/5" },
              ].map(({ u, label, tone }) => (
                <div key={u.user_id} className={`rounded-md border p-4 ${tone}`}>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
                  <p className="mt-2 font-semibold">{u.full_name || "Unnamed"}</p>
                  <Badge className={`mt-1 ${roleColors[u.role] || ""}`}>{u.role}</Badge>
                  <dl className="mt-3 space-y-1 text-xs">
                    <div><dt className="inline text-muted-foreground">UUID: </dt><dd className="inline break-all font-mono">{u.user_id}</dd></div>
                    <div><dt className="inline text-muted-foreground">Joined: </dt><dd className="inline">{new Date(u.created_at).toLocaleString()}</dd></div>
                  </dl>
                </div>
              ))}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setMergeFor(null); setMergeWith(null); }}>Cancel</Button>
            <Button onClick={handleMerge} disabled={merging}>{merging ? "Merging..." : "Confirm Merge"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminUsers;
