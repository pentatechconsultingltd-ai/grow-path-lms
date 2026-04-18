import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Copy, Mail, Plus, Trash2, UserPlus } from "lucide-react";

interface Invitation {
  id: string;
  email: string;
  full_name: string;
  token: string;
  status: string;
  expires_at: string;
  created_at: string;
  course_ids: string[];
  institution_id: string | null;
}

const AdminInvitations = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [courses, setCourses] = useState<{ id: string; title: string }[]>([]);
  const [institutions, setInstitutions] = useState<{ id: string; name: string }[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    institution_id: "",
    course_ids: [] as string[],
  });

  const load = async () => {
    const [inv, cs, ins] = await Promise.all([
      supabase.from("student_invitations").select("*").order("created_at", { ascending: false }),
      supabase.from("courses").select("id, title").eq("is_published", true),
      supabase.from("institutions").select("id, name"),
    ]);
    setInvitations((inv.data as Invitation[]) ?? []);
    setCourses(cs.data ?? []);
    setInstitutions(ins.data ?? []);
  };

  useEffect(() => {
    load();
  }, []);

  const generateToken = () =>
    crypto.randomUUID().replace(/-/g, "") + crypto.randomUUID().replace(/-/g, "").slice(0, 16);

  const handleCreate = async () => {
    if (!form.full_name || !form.email || !user) {
      toast({ title: "Missing fields", description: "Name and email are required", variant: "destructive" });
      return;
    }
    setLoading(true);
    const token = generateToken();
    const { data, error } = await supabase
      .from("student_invitations")
      .insert({
        full_name: form.full_name,
        email: form.email.toLowerCase().trim(),
        token,
        institution_id: form.institution_id || null,
        course_ids: form.course_ids,
        invited_by: user.id,
      })
      .select()
      .single();
    setLoading(false);

    if (error) {
      toast({ title: "Failed to create invitation", description: error.message, variant: "destructive" });
      return;
    }

    const link = `${window.location.origin}/invite/${token}`;
    await navigator.clipboard.writeText(link).catch(() => {});
    toast({
      title: "Invitation created",
      description: "Invitation link copied to clipboard. Share it with the student.",
    });
    setOpen(false);
    setForm({ full_name: "", email: "", institution_id: "", course_ids: [] });
    load();
  };

  const copyLink = async (token: string) => {
    const link = `${window.location.origin}/invite/${token}`;
    await navigator.clipboard.writeText(link);
    toast({ title: "Link copied", description: link });
  };

  const revoke = async (id: string) => {
    await supabase.from("student_invitations").update({ status: "revoked" }).eq("id", id);
    toast({ title: "Invitation revoked" });
    load();
  };

  const remove = async (id: string) => {
    await supabase.from("student_invitations").delete().eq("id", id);
    toast({ title: "Invitation deleted" });
    load();
  };

  const statusVariant = (s: string) => {
    if (s === "accepted") return "default";
    if (s === "pending") return "secondary";
    return "destructive";
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Student Invitations</h1>
          <p className="text-muted-foreground">Invite students and assign them to courses or institutions</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <UserPlus className="h-4 w-4 mr-2" /> Invite Student
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Invite a Student</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Full Name</Label>
                <Input
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="Jane Doe"
                />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="jane@example.com"
                />
              </div>
              <div className="space-y-2">
                <Label>Institution (optional)</Label>
                <Select
                  value={form.institution_id}
                  onValueChange={(v) => setForm({ ...form, institution_id: v === "none" ? "" : v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select institution" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {institutions.map((i) => (
                      <SelectItem key={i.id} value={i.id}>{i.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Assign Courses</Label>
                <div className="max-h-48 overflow-y-auto rounded-md border p-3 space-y-2">
                  {courses.length === 0 && (
                    <p className="text-sm text-muted-foreground">No published courses available</p>
                  )}
                  {courses.map((c) => (
                    <label key={c.id} className="flex items-center gap-2 cursor-pointer">
                      <Checkbox
                        checked={form.course_ids.includes(c.id)}
                        onCheckedChange={(checked) => {
                          setForm({
                            ...form,
                            course_ids: checked
                              ? [...form.course_ids, c.id]
                              : form.course_ids.filter((id) => id !== c.id),
                          });
                        }}
                      />
                      <span className="text-sm">{c.title}</span>
                    </label>
                  ))}
                </div>
              </div>
              <Button onClick={handleCreate} disabled={loading} className="w-full">
                {loading ? "Creating..." : "Create Invitation"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" /> All Invitations ({invitations.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Courses</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invitations.map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell className="font-medium">{inv.full_name}</TableCell>
                    <TableCell>{inv.email}</TableCell>
                    <TableCell>{inv.course_ids?.length ?? 0}</TableCell>
                    <TableCell>
                      <Badge variant={statusVariant(inv.status) as any}>{inv.status}</Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(inv.expires_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex gap-1 justify-end">
                        <Button size="sm" variant="ghost" onClick={() => copyLink(inv.token)} title="Copy link">
                          <Copy className="h-4 w-4" />
                        </Button>
                        {inv.status === "pending" && (
                          <Button size="sm" variant="ghost" onClick={() => revoke(inv.id)} title="Revoke">
                            <Plus className="h-4 w-4 rotate-45" />
                          </Button>
                        )}
                        <Button size="sm" variant="ghost" onClick={() => remove(inv.id)} title="Delete">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {invitations.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                      No invitations yet. Click "Invite Student" to get started.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminInvitations;
