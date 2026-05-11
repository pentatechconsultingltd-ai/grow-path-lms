import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, UserPlus, Users, BookOpen, CheckCircle2 } from "lucide-react";
import { PageLoading } from "@/components/ui/skeletons";

interface CourseRow {
  id: string;
  title: string;
}

interface StudentRow {
  user_id: string;
  full_name: string;
  email: string | null;
}

interface EnrolledRow {
  enrollment_id: string;
  user_id: string;
  full_name: string;
  course_id: string;
  course_title: string;
  enrolled_at: string;
  completed_at: string | null;
}

const InstructorStudents = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [enrolled, setEnrolled] = useState<EnrolledRow[]>([]);
  const [allStudents, setAllStudents] = useState<StudentRow[]>([]);

  // Assign form state
  const [selectedCourse, setSelectedCourse] = useState("");
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [studentSearch, setStudentSearch] = useState("");
  const [assigning, setAssigning] = useState(false);

  // Enrolled tab filter
  const [enrolledSearch, setEnrolledSearch] = useState("");

  useEffect(() => {
    if (!user) return;
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);

    // 1. Courses owned by this instructor
    const { data: myCourses, error: coursesErr } = await supabase
      .from("courses")
      .select("id, title")
      .or(`instructor_id.eq.${user.id},created_by.eq.${user.id}`)
      .order("title");
    if (coursesErr) console.error("[InstructorStudents] courses error:", coursesErr);
    const courseList = myCourses || [];
    setCourses(courseList);

    if (courseList.length === 0) {
      setEnrolled([]);
      setLoading(false);
      // Still load students so the picker is populated
      await loadStudents();
      return;
    }

    const courseIds = courseList.map(c => c.id);
    const courseTitle = new Map(courseList.map(c => [c.id, c.title]));

    // 2. Enrollments for those courses
    const { data: enrolls, error: enrollErr } = await supabase
      .from("enrollments")
      .select("id, user_id, course_id, enrolled_at, completed_at")
      .in("course_id", courseIds)
      .order("enrolled_at", { ascending: false });
    if (enrollErr) console.error("[InstructorStudents] enrollments error:", enrollErr);

    // 3. Resolve student names
    const userIds = Array.from(new Set((enrolls || []).map(e => e.user_id)));
    let profileMap = new Map<string, string>();
    if (userIds.length) {
      const { data: profs } = await supabase
        .from("profiles")
        .select("user_id, full_name")
        .in("user_id", userIds);
      profileMap = new Map((profs || []).map(p => [p.user_id, p.full_name || "Unnamed"]));
    }

    setEnrolled(
      (enrolls || []).map(e => ({
        enrollment_id: e.id,
        user_id: e.user_id,
        full_name: profileMap.get(e.user_id) || "Unnamed",
        course_id: e.course_id,
        course_title: courseTitle.get(e.course_id) || "—",
        enrolled_at: e.enrolled_at,
        completed_at: e.completed_at,
      })),
    );

    await loadStudents();
  };

  const loadStudents = async () => {
    const { data: roles } = await supabase
      .from("user_roles")
      .select("user_id")
      .eq("role", "student");
    const ids = (roles || []).map(r => r.user_id);
    if (!ids.length) {
      setAllStudents([]);
      setLoading(false);
      return;
    }
    const { data: profs } = await supabase
      .from("profiles")
      .select("user_id, full_name, email")
      .in("user_id", ids);
    setAllStudents(
      (profs || []).map(p => ({
        user_id: p.user_id,
        full_name: p.full_name || "Unnamed",
        email: (p as any).email ?? null,
      })),
    );
    setLoading(false);
  };

  const filteredStudents = useMemo(() => {
    const q = studentSearch.toLowerCase();
    if (!q) return allStudents;
    return allStudents.filter(
      s => s.full_name.toLowerCase().includes(q) || (s.email || "").toLowerCase().includes(q),
    );
  }, [allStudents, studentSearch]);

  const filteredEnrolled = useMemo(() => {
    const q = enrolledSearch.toLowerCase();
    if (!q) return enrolled;
    return enrolled.filter(
      e => e.full_name.toLowerCase().includes(q) || e.course_title.toLowerCase().includes(q),
    );
  }, [enrolled, enrolledSearch]);

  const toggleStudent = (uid: string) => {
    setSelectedStudents(prev =>
      prev.includes(uid) ? prev.filter(id => id !== uid) : [...prev, uid],
    );
  };

  const handleAssign = async () => {
    if (!selectedCourse || selectedStudents.length === 0) return;
    setAssigning(true);

    const rows = selectedStudents.map(uid => ({
      user_id: uid,
      course_id: selectedCourse,
    }));

    let success = 0;
    let dupes = 0;
    for (const row of rows) {
      const { error } = await supabase.from("enrollments").insert(row);
      if (!error) success++;
      else if (error.code === "23505") dupes++;
      else console.error("[InstructorStudents] enroll error:", error);
    }

    setAssigning(false);
    toast({
      title: success > 0 ? `Enrolled ${success} student(s)` : "Nothing to assign",
      description:
        dupes > 0 ? `${dupes} were already enrolled.` : undefined,
    });
    setSelectedStudents([]);
    setSelectedCourse("");
    loadData();
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <PageLoading />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Students</h1>
        <p className="text-sm text-muted-foreground">
          Manage students enrolled in your courses and assign new ones.
        </p>
      </div>

      <Tabs defaultValue="enrolled">
        <TabsList>
          <TabsTrigger value="enrolled" className="gap-2">
            <Users className="h-4 w-4" /> Enrolled ({enrolled.length})
          </TabsTrigger>
          <TabsTrigger value="assign" className="gap-2">
            <UserPlus className="h-4 w-4" /> Assign to Course
          </TabsTrigger>
        </TabsList>

        {/* Enrolled list */}
        <TabsContent value="enrolled" className="space-y-4 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Your Students</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="relative max-w-sm">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search by name or course..."
                  value={enrolledSearch}
                  onChange={e => setEnrolledSearch(e.target.value)}
                  className="pl-9"
                />
              </div>

              {filteredEnrolled.length === 0 ? (
                <div className="py-10 text-center text-sm text-muted-foreground">
                  No students enrolled yet.
                </div>
              ) : (
                <div className="rounded-lg border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Student</TableHead>
                        <TableHead>Course</TableHead>
                        <TableHead>Enrolled</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredEnrolled.map(e => (
                        <TableRow key={e.enrollment_id}>
                          <TableCell className="font-medium">{e.full_name}</TableCell>
                          <TableCell>{e.course_title}</TableCell>
                          <TableCell className="text-muted-foreground">
                            {new Date(e.enrolled_at).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            {e.completed_at ? (
                              <Badge className="bg-success/90">Completed</Badge>
                            ) : (
                              <Badge variant="secondary">In progress</Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Assign students */}
        <TabsContent value="assign" className="space-y-4 mt-4">
          {courses.length === 0 ? (
            <Card>
              <CardContent className="py-10 text-center space-y-2">
                <BookOpen className="h-8 w-8 mx-auto text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  You need at least one course before you can assign students.
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="grid gap-4 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <BookOpen className="h-4 w-4" /> Select Course
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Select value={selectedCourse} onValueChange={setSelectedCourse}>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose one of your courses..." />
                      </SelectTrigger>
                      <SelectContent>
                        {courses.map(c => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {selectedCourse && (
                      <div className="mt-3 flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-success" />
                        <span className="text-sm font-medium">
                          {courses.find(c => c.id === selectedCourse)?.title}
                        </span>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Users className="h-4 w-4" /> Select Students
                      {selectedStudents.length > 0 && (
                        <Badge variant="secondary">{selectedStudents.length} selected</Badge>
                      )}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        placeholder="Search students..."
                        value={studentSearch}
                        onChange={e => setStudentSearch(e.target.value)}
                        className="pl-9"
                      />
                    </div>
                    <div className="max-h-64 overflow-y-auto space-y-1 border rounded-lg p-2">
                      {filteredStudents.map(s => (
                        <label
                          key={s.user_id}
                          className="flex items-center gap-3 rounded-md px-3 py-2 hover:bg-muted cursor-pointer"
                        >
                          <Checkbox
                            checked={selectedStudents.includes(s.user_id)}
                            onCheckedChange={() => toggleStudent(s.user_id)}
                          />
                          <div className="flex flex-col">
                            <span className="text-sm">{s.full_name}</span>
                            {s.email && (
                              <span className="text-[11px] text-muted-foreground">{s.email}</span>
                            )}
                          </div>
                        </label>
                      ))}
                      {filteredStudents.length === 0 && (
                        <p className="text-sm text-muted-foreground text-center py-4">
                          No students found
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedStudents(filteredStudents.map(s => s.user_id))}
                      >
                        Select All
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setSelectedStudents([])}>
                        Clear
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Button
                onClick={handleAssign}
                disabled={!selectedCourse || selectedStudents.length === 0 || assigning}
                className="w-full sm:w-auto"
              >
                {assigning ? "Assigning..." : `Enroll ${selectedStudents.length} Student(s)`}
              </Button>
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default InstructorStudents;
