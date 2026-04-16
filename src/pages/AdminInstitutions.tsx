import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Building2, Plus, Trash2, UserPlus, BookPlus, Users, BookOpen } from "lucide-react";

interface Institution {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
}

interface InstitutionMember {
  id: string;
  user_id: string;
  joined_at: string;
  profile_name?: string;
  email?: string;
}

interface InstitutionCourse {
  id: string;
  course_id: string;
  course_title?: string;
}

const AdminInstitutions = () => {
  const { toast } = useToast();
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [creating, setCreating] = useState(false);

  // Detail view
  const [selectedInst, setSelectedInst] = useState<Institution | null>(null);
  const [members, setMembers] = useState<InstitutionMember[]>([]);
  const [instCourses, setInstCourses] = useState<InstitutionCourse[]>([]);

  // Add member/course dialogs
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [memberEmail, setMemberEmail] = useState("");
  const [addCourseOpen, setAddCourseOpen] = useState(false);
  const [allCourses, setAllCourses] = useState<{ id: string; title: string }[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState("");

  useEffect(() => {
    fetchInstitutions();
  }, []);

  const fetchInstitutions = async () => {
    const { data } = await supabase
      .from("institutions")
      .select("id, name, description, created_at")
      .order("created_at", { ascending: false });
    setInstitutions(data || []);
    setLoading(false);
  };

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    const { data: userData } = await supabase.auth.getUser();
    const { error } = await supabase.from("institutions").insert({
      name: newName.trim(),
      description: newDesc.trim() || null,
      created_by: userData.user!.id,
    });
    setCreating(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Institution created" });
      setNewName("");
      setNewDesc("");
      setCreateOpen(false);
      fetchInstitutions();
    }
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("institutions").delete().eq("id", id);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Institution deleted" });
      if (selectedInst?.id === id) setSelectedInst(null);
      fetchInstitutions();
    }
  };

  const selectInstitution = async (inst: Institution) => {
    setSelectedInst(inst);

    // Fetch members
    const { data: membersData } = await supabase
      .from("institution_members")
      .select("id, user_id, joined_at")
      .eq("institution_id", inst.id);

    if (membersData && membersData.length > 0) {
      const userIds = membersData.map((m) => m.user_id);
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", userIds);
      const profileMap: Record<string, string> = {};
      (profiles || []).forEach((p) => { profileMap[p.user_id] = p.full_name || "Unknown"; });
      setMembers(
        membersData.map((m) => ({ ...m, profile_name: profileMap[m.user_id] || "Unknown" }))
      );
    } else {
      setMembers([]);
    }

    // Fetch courses
    const { data: coursesData } = await supabase
      .from("institution_courses")
      .select("id, course_id")
      .eq("institution_id", inst.id);

    if (coursesData && coursesData.length > 0) {
      const courseIds = coursesData.map((c) => c.course_id);
      const { data: courseDetails } = await supabase
        .from("courses")
        .select("id, title")
        .in("id", courseIds);
      const courseMap: Record<string, string> = {};
      (courseDetails || []).forEach((c) => { courseMap[c.id] = c.title; });
      setInstCourses(
        coursesData.map((c) => ({ ...c, course_title: courseMap[c.course_id] || "Unknown" }))
      );
    } else {
      setInstCourses([]);
    }
  };

  const handleAddMember = async () => {
    if (!memberEmail.trim() || !selectedInst) return;
    // Find user by email via profiles — we need to lookup
    const { data: profiles } = await supabase
      .from("profiles")
      .select("user_id, full_name")
      .limit(100);

    // We need to find the user by email — check auth users isn't possible, so we search profiles
    // Actually let's use a different approach: search by the user_id directly or use email
    // Since we can't query auth.users, let's accept user_id or look for profile by name
    // For simplicity, let's just use user_id input
    const { error } = await supabase
      .from("institution_members")
      .insert({ institution_id: selectedInst.id, user_id: memberEmail.trim() });

    if (error) {
      toast({ title: "Error", description: error.code === "23505" ? "Already a member" : error.message, variant: "destructive" });
    } else {
      toast({ title: "Member added" });
      setMemberEmail("");
      setAddMemberOpen(false);
      selectInstitution(selectedInst);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    const { error } = await supabase.from("institution_members").delete().eq("id", memberId);
    if (!error && selectedInst) selectInstitution(selectedInst);
  };

  const handleAddCourse = async () => {
    if (!selectedCourseId || !selectedInst) return;
    const { error } = await supabase
      .from("institution_courses")
      .insert({ institution_id: selectedInst.id, course_id: selectedCourseId });
    if (error) {
      toast({ title: "Error", description: error.code === "23505" ? "Already assigned" : error.message, variant: "destructive" });
    } else {
      toast({ title: "Course assigned" });
      setSelectedCourseId("");
      setAddCourseOpen(false);
      selectInstitution(selectedInst);
    }
  };

  const handleRemoveCourse = async (icId: string) => {
    const { error } = await supabase.from("institution_courses").delete().eq("id", icId);
    if (!error && selectedInst) selectInstitution(selectedInst);
  };

  const openAddCourse = async () => {
    const { data } = await supabase.from("courses").select("id, title").eq("is_published", true).order("title");
    setAllCourses(data || []);
    setAddCourseOpen(true);
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Institutions</h1>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="h-4 w-4 mr-1" /> Create Institution</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Create Institution</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Name</Label><Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Institution name" /></div>
              <div><Label>Description</Label><Input value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="Optional description" /></div>
            </div>
            <DialogFooter>
              <Button onClick={handleCreate} disabled={creating}>{creating ? "Creating..." : "Create"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Institutions list */}
        <div className="space-y-3">
          {institutions.map((inst) => (
            <Card
              key={inst.id}
              className={`cursor-pointer transition-colors ${selectedInst?.id === inst.id ? "border-primary" : ""}`}
              onClick={() => selectInstitution(inst)}
            >
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Building2 className="h-5 w-5 text-primary" />
                  <div>
                    <p className="font-medium text-sm">{inst.name}</p>
                    {inst.description && <p className="text-xs text-muted-foreground">{inst.description}</p>}
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); handleDelete(inst.id); }}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </CardContent>
            </Card>
          ))}
          {institutions.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">No institutions yet</p>
          )}
        </div>

        {/* Detail panel */}
        {selectedInst && (
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <Users className="h-4 w-4" /> Members ({members.length})
                </CardTitle>
                <Dialog open={addMemberOpen} onOpenChange={setAddMemberOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm"><UserPlus className="h-3.5 w-3.5 mr-1" /> Add Member</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader><DialogTitle>Add Member</DialogTitle></DialogHeader>
                    <div>
                      <Label>User ID</Label>
                      <Input value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} placeholder="Enter user ID" />
                      <p className="text-xs text-muted-foreground mt-1">You can find user IDs in the Users management page.</p>
                    </div>
                    <DialogFooter><Button onClick={handleAddMember}>Add</Button></DialogFooter>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                {members.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No members yet</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Joined</TableHead>
                        <TableHead></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {members.map((m) => (
                        <TableRow key={m.id}>
                          <TableCell className="text-sm">{m.profile_name}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">{new Date(m.joined_at).toLocaleDateString()}</TableCell>
                          <TableCell>
                            <Button variant="ghost" size="icon" onClick={() => handleRemoveMember(m.id)}>
                              <Trash2 className="h-3.5 w-3.5 text-destructive" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <BookOpen className="h-4 w-4" /> Assigned Courses ({instCourses.length})
                </CardTitle>
                <Button size="sm" onClick={openAddCourse}><BookPlus className="h-3.5 w-3.5 mr-1" /> Assign Course</Button>
                <Dialog open={addCourseOpen} onOpenChange={setAddCourseOpen}>
                  <DialogContent>
                    <DialogHeader><DialogTitle>Assign Course</DialogTitle></DialogHeader>
                    <div>
                      <Label>Course</Label>
                      <select
                        value={selectedCourseId}
                        onChange={(e) => setSelectedCourseId(e.target.value)}
                        className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                      >
                        <option value="">Select a course</option>
                        {allCourses.map((c) => (
                          <option key={c.id} value={c.id}>{c.title}</option>
                        ))}
                      </select>
                    </div>
                    <DialogFooter><Button onClick={handleAddCourse}>Assign</Button></DialogFooter>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                {instCourses.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No courses assigned</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Course</TableHead>
                        <TableHead></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {instCourses.map((ic) => (
                        <TableRow key={ic.id}>
                          <TableCell className="text-sm">{ic.course_title}</TableCell>
                          <TableCell>
                            <Button variant="ghost" size="icon" onClick={() => handleRemoveCourse(ic.id)}>
                              <Trash2 className="h-3.5 w-3.5 text-destructive" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminInstitutions;
