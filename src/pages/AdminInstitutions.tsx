import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Building2, Plus, Trash2, UserPlus, BookPlus, Users, BookOpen } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";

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
  full_name: string;
  email?: string;
}

interface InstitutionCourse {
  id: string;
  course_id: string;
  course_title?: string;
}

interface AcceptedInvitee {
  user_id: string;
  full_name: string;
  email: string;
}

const AdminInstitutions = () => {
  const { toast } = useToast();
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [creating, setCreating] = useState(false);

  const [selectedInst, setSelectedInst] = useState<Institution | null>(null);
  const [members, setMembers] = useState<InstitutionMember[]>([]);
  const [instCourses, setInstCourses] = useState<InstitutionCourse[]>([]);

  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [acceptedInvitees, setAcceptedInvitees] = useState<AcceptedInvitee[]>([]);
  const [pickedInviteeId, setPickedInviteeId] = useState("");
  const [addCourseOpen, setAddCourseOpen] = useState(false);
  const [allCourses, setAllCourses] = useState<{ id: string; title: string }[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState("");

  // Manual add member
  const [memberMode, setMemberMode] = useState<"existing" | "manual">("existing");
  const [manualName, setManualName] = useState("");
  const [manualEmail, setManualEmail] = useState("");
  const [manualCourseIds, setManualCourseIds] = useState<string[]>([]);
  const [submittingManual, setSubmittingManual] = useState(false);

  useEffect(() => { fetchInstitutions(); }, []);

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
      setNewName(""); setNewDesc(""); setCreateOpen(false);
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
    await Promise.all([loadMembers(inst.id), loadCourses(inst.id)]);
  };

  const loadMembers = async (instId: string) => {
    const { data: membersData } = await supabase
      .from("institution_members")
      .select("id, user_id, joined_at")
      .eq("institution_id", instId);

    if (!membersData?.length) { setMembers([]); return; }

    const userIds = membersData.map((m) => m.user_id);
    const [{ data: profiles }, { data: invs }] = await Promise.all([
      supabase.from("profiles").select("user_id, full_name").in("user_id", userIds),
      supabase
        .from("student_invitations")
        .select("accepted_user_id, full_name, email")
        .in("accepted_user_id", userIds),
    ]);

    const profileMap = new Map<string, string>();
    (profiles || []).forEach((p) => p.full_name && profileMap.set(p.user_id, p.full_name));
    const invMap = new Map<string, { name: string; email: string }>();
    (invs || []).forEach((i) =>
      i.accepted_user_id && invMap.set(i.accepted_user_id, { name: i.full_name, email: i.email })
    );

    setMembers(
      membersData.map((m) => {
        const fromInv = invMap.get(m.user_id);
        const name = profileMap.get(m.user_id) || fromInv?.name || "Unknown";
        return { ...m, full_name: name, email: fromInv?.email };
      })
    );
  };

  const loadCourses = async (instId: string) => {
    const { data: coursesData } = await supabase
      .from("institution_courses")
      .select("id, course_id")
      .eq("institution_id", instId);

    if (!coursesData?.length) { setInstCourses([]); return; }
    const courseIds = coursesData.map((c) => c.course_id);
    const { data: courseDetails } = await supabase
      .from("courses").select("id, title").in("id", courseIds);
    const courseMap = new Map<string, string>();
    (courseDetails || []).forEach((c) => courseMap.set(c.id, c.title));
    setInstCourses(
      coursesData.map((c) => ({ ...c, course_title: courseMap.get(c.course_id) || "Unknown" }))
    );
  };

  const openAddMember = async () => {
    if (!selectedInst) return;
    // Fetch students who accepted invitations tied to this institution and aren't already members
    const { data: invs } = await supabase
      .from("student_invitations")
      .select("accepted_user_id, full_name, email")
      .eq("institution_id", selectedInst.id)
      .eq("status", "accepted")
      .not("accepted_user_id", "is", null);

    const existingIds = new Set(members.map((m) => m.user_id));
    const list: AcceptedInvitee[] = (invs || [])
      .filter((i) => i.accepted_user_id && !existingIds.has(i.accepted_user_id))
      .map((i) => ({ user_id: i.accepted_user_id!, full_name: i.full_name, email: i.email }));

    setAcceptedInvitees(list);
    setPickedInviteeId("");
    setManualName("");
    setManualEmail("");
    setManualCourseIds([]);
    setMemberMode("existing");
    // preload published courses for manual mode picker
    const { data: pub } = await supabase
      .from("courses").select("id, title").eq("is_published", true).order("title");
    setAllCourses(pub || []);
    setAddMemberOpen(true);
  };

  const handleManualAdd = async () => {
    if (!selectedInst || !manualName.trim() || !manualEmail.trim()) return;
    setSubmittingManual(true);
    const { data, error } = await supabase.functions.invoke("add-institution-member", {
      body: {
        institution_id: selectedInst.id,
        full_name: manualName.trim(),
        email: manualEmail.trim().toLowerCase(),
        course_ids: manualCourseIds,
      },
    });
    setSubmittingManual(false);
    if (error || (data as any)?.error) {
      toast({
        title: "Could not add member",
        description: (data as any)?.error || error?.message,
        variant: "destructive",
      });
      return;
    }
    toast({
      title: (data as any)?.created ? "Member added & invited" : "Existing user added",
      description: (data as any)?.created
        ? "A welcome email with login credentials has been sent."
        : "User was already registered and has been added to this institution.",
    });
    setAddMemberOpen(false);
    loadMembers(selectedInst.id);
  };

  const handleAddMember = async () => {
    if (!pickedInviteeId || !selectedInst) return;
    const { error } = await supabase
      .from("institution_members")
      .insert({ institution_id: selectedInst.id, user_id: pickedInviteeId });

    if (error) {
      toast({
        title: "Error",
        description: error.code === "23505" ? "Already a member" : error.message,
        variant: "destructive",
      });
    } else {
      toast({ title: "Member added" });
      setPickedInviteeId("");
      setAddMemberOpen(false);
      loadMembers(selectedInst.id);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    const { error } = await supabase.from("institution_members").delete().eq("id", memberId);
    if (!error && selectedInst) loadMembers(selectedInst.id);
  };

  const handleAddCourse = async () => {
    if (!selectedCourseId || !selectedInst) return;
    const { error } = await supabase
      .from("institution_courses")
      .insert({ institution_id: selectedInst.id, course_id: selectedCourseId });
    if (error) {
      toast({
        title: "Error",
        description: error.code === "23505" ? "Already assigned" : error.message,
        variant: "destructive",
      });
    } else {
      toast({ title: "Course assigned" });
      setSelectedCourseId("");
      setAddCourseOpen(false);
      loadCourses(selectedInst.id);
    }
  };

  const handleRemoveCourse = async (icId: string) => {
    const { error } = await supabase.from("institution_courses").delete().eq("id", icId);
    if (!error && selectedInst) loadCourses(selectedInst.id);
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
    <div className="space-y-6 p-6">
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

        {/* Detail panel with tabs */}
        {selectedInst && (
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-primary" /> {selectedInst.name}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="members" className="w-full">
                  <TabsList className="grid grid-cols-2 w-full max-w-md">
                    <TabsTrigger value="members">
                      <Users className="h-4 w-4 mr-2" /> Members ({members.length})
                    </TabsTrigger>
                    <TabsTrigger value="courses">
                      <BookOpen className="h-4 w-4 mr-2" /> Courses ({instCourses.length})
                    </TabsTrigger>
                  </TabsList>

                  {/* MEMBERS TAB */}
                  <TabsContent value="members" className="mt-4 space-y-3">
                    <div className="flex justify-end">
                      <Dialog open={addMemberOpen} onOpenChange={setAddMemberOpen}>
                        <DialogTrigger asChild>
                          <Button size="sm" onClick={openAddMember}>
                            <UserPlus className="h-3.5 w-3.5 mr-1" /> Add Member
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-md">
                          <DialogHeader>
                            <DialogTitle>Add Member</DialogTitle>
                            <DialogDescription>
                              Add a student to <span className="font-medium">{selectedInst.name}</span>.
                            </DialogDescription>
                          </DialogHeader>

                          <Tabs value={memberMode} onValueChange={(v) => setMemberMode(v as any)}>
                            <TabsList className="grid grid-cols-2 w-full">
                              <TabsTrigger value="existing">From invitees</TabsTrigger>
                              <TabsTrigger value="manual">Add manually</TabsTrigger>
                            </TabsList>

                            <TabsContent value="existing" className="space-y-2 mt-4">
                              <Label>Student</Label>
                              {acceptedInvitees.length === 0 ? (
                                <p className="text-sm text-muted-foreground py-4 text-center border rounded-md">
                                  No eligible students. Invite a student to this institution first, or use "Add manually".
                                </p>
                              ) : (
                                <Select value={pickedInviteeId} onValueChange={setPickedInviteeId}>
                                  <SelectTrigger><SelectValue placeholder="Pick a student" /></SelectTrigger>
                                  <SelectContent>
                                    {acceptedInvitees.map((s) => (
                                      <SelectItem key={s.user_id} value={s.user_id}>
                                        {s.full_name} <span className="text-muted-foreground">· {s.email}</span>
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              )}
                              <DialogFooter className="mt-4">
                                <Button onClick={handleAddMember} disabled={!pickedInviteeId}>Add</Button>
                              </DialogFooter>
                            </TabsContent>

                            <TabsContent value="manual" className="space-y-3 mt-4">
                              <div>
                                <Label>Full name</Label>
                                <Input value={manualName} onChange={(e) => setManualName(e.target.value)} placeholder="Jane Doe" />
                              </div>
                              <div>
                                <Label>Email</Label>
                                <Input type="email" value={manualEmail} onChange={(e) => setManualEmail(e.target.value)} placeholder="jane@example.com" />
                              </div>
                              <div>
                                <Label>Enroll in courses (optional)</Label>
                                <div className="max-h-40 overflow-y-auto border rounded-md p-2 space-y-1.5">
                                  {allCourses.length === 0 ? (
                                    <p className="text-xs text-muted-foreground p-2">No published courses</p>
                                  ) : allCourses.map((c) => (
                                    <label key={c.id} className="flex items-center gap-2 text-sm cursor-pointer hover:bg-muted/50 rounded px-1.5 py-1">
                                      <Checkbox
                                        checked={manualCourseIds.includes(c.id)}
                                        onCheckedChange={(v) => setManualCourseIds((prev) =>
                                          v ? [...prev, c.id] : prev.filter((id) => id !== c.id)
                                        )}
                                      />
                                      {c.title}
                                    </label>
                                  ))}
                                </div>
                              </div>
                              <p className="text-xs text-muted-foreground">
                                A student account will be created and a welcome email with a temporary password will be sent.
                              </p>
                              <DialogFooter>
                                <Button
                                  onClick={handleManualAdd}
                                  disabled={submittingManual || !manualName.trim() || !manualEmail.trim()}
                                >
                                  {submittingManual ? "Adding..." : "Create & Add"}
                                </Button>
                              </DialogFooter>
                            </TabsContent>
                          </Tabs>
                        </DialogContent>
                      </Dialog>
                    </div>

                    {members.length === 0 ? (
                      <p className="text-sm text-muted-foreground py-6 text-center">No members yet</p>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Email</TableHead>
                            <TableHead>Joined</TableHead>
                            <TableHead className="w-12"></TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {members.map((m) => (
                            <TableRow key={m.id}>
                              <TableCell className="text-sm font-medium">{m.full_name}</TableCell>
                              <TableCell className="text-sm text-muted-foreground">{m.email ?? "—"}</TableCell>
                              <TableCell className="text-xs text-muted-foreground">
                                {new Date(m.joined_at).toLocaleDateString()}
                              </TableCell>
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
                  </TabsContent>

                  {/* COURSES TAB */}
                  <TabsContent value="courses" className="mt-4 space-y-3">
                    <div className="flex justify-end">
                      <Button size="sm" onClick={openAddCourse}>
                        <BookPlus className="h-3.5 w-3.5 mr-1" /> Assign Course
                      </Button>
                      <Dialog open={addCourseOpen} onOpenChange={setAddCourseOpen}>
                        <DialogContent>
                          <DialogHeader><DialogTitle>Assign Course</DialogTitle></DialogHeader>
                          <div className="space-y-2">
                            <Label>Course</Label>
                            <Select value={selectedCourseId} onValueChange={setSelectedCourseId}>
                              <SelectTrigger><SelectValue placeholder="Select a course" /></SelectTrigger>
                              <SelectContent>
                                {allCourses.map((c) => (
                                  <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <DialogFooter><Button onClick={handleAddCourse} disabled={!selectedCourseId}>Assign</Button></DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </div>

                    {instCourses.length === 0 ? (
                      <p className="text-sm text-muted-foreground py-6 text-center">No courses assigned</p>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Course</TableHead>
                            <TableHead className="w-12"></TableHead>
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
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminInstitutions;
