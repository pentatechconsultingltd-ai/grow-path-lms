import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, UserPlus, Building2, BookOpen, Users, CheckCircle2 } from "lucide-react";

interface StudentRow {
  user_id: string;
  full_name: string;
}

interface CourseRow {
  id: string;
  title: string;
  category: string;
  price: number;
}

interface InstitutionRow {
  id: string;
  name: string;
}

const AdminCourseAssignment = () => {
  const { toast } = useToast();
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [institutions, setInstitutions] = useState<InstitutionRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Student assignment
  const [selectedStudents, setSelectedStudents] = useState<string[]>([]);
  const [selectedCourse, setSelectedCourse] = useState("");
  const [studentSearch, setStudentSearch] = useState("");
  const [assigning, setAssigning] = useState(false);

  // Institution assignment
  const [selectedInstitution, setSelectedInstitution] = useState("");
  const [selectedCoursesForInst, setSelectedCoursesForInst] = useState<string[]>([]);
  const [courseSearch, setCourseSearch] = useState("");
  const [assigningInst, setAssigningInst] = useState(false);

  // Recent assignments
  const [recentEnrollments, setRecentEnrollments] = useState<any[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const [{ data: profilesData }, { data: coursesData }, { data: instData }, { data: enrollData }] = await Promise.all([
      supabase.from("profiles").select("user_id, full_name"),
      supabase.from("courses").select("id, title, category, price").eq("is_published", true).order("title"),
      supabase.from("institutions").select("id, name").order("name"),
      supabase.from("enrollments").select("*").order("enrolled_at", { ascending: false }).limit(20),
    ]);

    // Filter to students only
    const { data: studentRoles } = await supabase.from("user_roles").select("user_id").eq("role", "student");
    const studentIds = new Set((studentRoles || []).map(r => r.user_id));

    setStudents((profilesData || []).filter(p => studentIds.has(p.user_id)).map(p => ({
      user_id: p.user_id,
      full_name: p.full_name || "Unnamed",
    })));
    setCourses(coursesData || []);
    setInstitutions(instData || []);
    setRecentEnrollments(enrollData || []);
    setLoading(false);
  };

  const filteredStudents = useMemo(() => {
    if (!studentSearch) return students;
    return students.filter(s => s.full_name.toLowerCase().includes(studentSearch.toLowerCase()));
  }, [students, studentSearch]);

  const filteredCourses = useMemo(() => {
    if (!courseSearch) return courses;
    return courses.filter(c => c.title.toLowerCase().includes(courseSearch.toLowerCase()));
  }, [courses, courseSearch]);

  const toggleStudent = (uid: string) => {
    setSelectedStudents(prev =>
      prev.includes(uid) ? prev.filter(id => id !== uid) : [...prev, uid]
    );
  };

  const toggleCourseForInst = (cid: string) => {
    setSelectedCoursesForInst(prev =>
      prev.includes(cid) ? prev.filter(id => id !== cid) : [...prev, cid]
    );
  };

  const handleAssignToStudents = async () => {
    if (!selectedCourse || selectedStudents.length === 0) return;
    setAssigning(true);

    const enrollments = selectedStudents.map(uid => ({
      user_id: uid,
      course_id: selectedCourse,
    }));

    const { error } = await supabase.from("enrollments").upsert(enrollments, {
      onConflict: "user_id,course_id",
      ignoreDuplicates: true,
    });

    setAssigning(false);
    if (error) {
      // Fallback: insert one by one
      let successCount = 0;
      for (const e of enrollments) {
        const { error: err } = await supabase.from("enrollments").insert(e);
        if (!err) successCount++;
      }
      toast({ title: `Assigned to ${successCount} student(s)` });
    } else {
      toast({ title: `Course assigned to ${selectedStudents.length} student(s)` });
    }
    setSelectedStudents([]);
    setSelectedCourse("");
    loadData();
  };

  const handleAssignToInstitution = async () => {
    if (!selectedInstitution || selectedCoursesForInst.length === 0) return;
    setAssigningInst(true);

    const assignments = selectedCoursesForInst.map(cid => ({
      institution_id: selectedInstitution,
      course_id: cid,
    }));

    let successCount = 0;
    for (const a of assignments) {
      const { error } = await supabase.from("institution_courses").insert(a);
      if (!error) successCount++;
    }

    setAssigningInst(false);
    toast({ title: `${successCount} course(s) assigned to institution` });
    setSelectedCoursesForInst([]);
    setSelectedInstitution("");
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
      <div>
        <h1 className="text-2xl font-bold">Course Assignment</h1>
        <p className="text-sm text-muted-foreground">Assign courses to students or institutions in bulk</p>
      </div>

      <Tabs defaultValue="students">
        <TabsList>
          <TabsTrigger value="students" className="gap-2"><UserPlus className="h-4 w-4" /> To Students</TabsTrigger>
          <TabsTrigger value="institutions" className="gap-2"><Building2 className="h-4 w-4" /> To Institutions</TabsTrigger>
        </TabsList>

        {/* Assign to Students */}
        <TabsContent value="students" className="space-y-4 mt-4">
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Select Course */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <BookOpen className="h-4 w-4" /> Select Course
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Select value={selectedCourse} onValueChange={setSelectedCourse}>
                  <SelectTrigger><SelectValue placeholder="Choose a course..." /></SelectTrigger>
                  <SelectContent>
                    {courses.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.title}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedCourse && (
                  <div className="mt-3 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-success" />
                    <span className="text-sm font-medium">{courses.find(c => c.id === selectedCourse)?.title}</span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Select Students */}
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
                      <span className="text-sm">{s.full_name}</span>
                    </label>
                  ))}
                  {filteredStudents.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-4">No students found</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => setSelectedStudents(filteredStudents.map(s => s.user_id))}>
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
            onClick={handleAssignToStudents}
            disabled={!selectedCourse || selectedStudents.length === 0 || assigning}
            className="w-full sm:w-auto"
          >
            {assigning ? "Assigning..." : `Assign to ${selectedStudents.length} Student(s)`}
          </Button>
        </TabsContent>

        {/* Assign to Institutions */}
        <TabsContent value="institutions" className="space-y-4 mt-4">
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Select Institution */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Building2 className="h-4 w-4" /> Select Institution
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Select value={selectedInstitution} onValueChange={setSelectedInstitution}>
                  <SelectTrigger><SelectValue placeholder="Choose an institution..." /></SelectTrigger>
                  <SelectContent>
                    {institutions.map(i => (
                      <SelectItem key={i.id} value={i.id}>{i.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            {/* Select Courses */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <BookOpen className="h-4 w-4" /> Select Courses
                  {selectedCoursesForInst.length > 0 && (
                    <Badge variant="secondary">{selectedCoursesForInst.length} selected</Badge>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search courses..."
                    value={courseSearch}
                    onChange={e => setCourseSearch(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <div className="max-h-64 overflow-y-auto space-y-1 border rounded-lg p-2">
                  {filteredCourses.map(c => (
                    <label
                      key={c.id}
                      className="flex items-center gap-3 rounded-md px-3 py-2 hover:bg-muted cursor-pointer"
                    >
                      <Checkbox
                        checked={selectedCoursesForInst.includes(c.id)}
                        onCheckedChange={() => toggleCourseForInst(c.id)}
                      />
                      <span className="text-sm">{c.title}</span>
                      <Badge variant="outline" className="ml-auto text-xs">
                        {c.price === 0 ? "Free" : `KES ${c.price}`}
                      </Badge>
                    </label>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <Button
            onClick={handleAssignToInstitution}
            disabled={!selectedInstitution || selectedCoursesForInst.length === 0 || assigningInst}
            className="w-full sm:w-auto"
          >
            {assigningInst ? "Assigning..." : `Assign ${selectedCoursesForInst.length} Course(s) to Institution`}
          </Button>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminCourseAssignment;
