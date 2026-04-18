import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, BookOpen, Calendar, CheckCircle2, CreditCard, Mail, Clock } from "lucide-react";

interface Profile {
  user_id: string;
  full_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

interface EnrollmentRow {
  id: string;
  course_id: string;
  enrolled_at: string;
  completed_at: string | null;
  course: { title: string; category: string } | null;
  total_lessons: number;
  completed_lessons: number;
}

interface PurchaseRow {
  id: string;
  amount: number;
  payment_method: string;
  status: string;
  created_at: string;
  completed_at: string | null;
  course_title: string | null;
}

const AdminUserDetail = () => {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [role, setRole] = useState<string>("student");
  const [enrollments, setEnrollments] = useState<EnrollmentRow[]>([]);
  const [purchases, setPurchases] = useState<PurchaseRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    (async () => {
      const [profRes, roleRes, enrRes, purRes] = await Promise.all([
        supabase.from("profiles").select("*").eq("user_id", userId).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", userId).maybeSingle(),
        supabase.from("enrollments").select("id, course_id, enrolled_at, completed_at").eq("user_id", userId),
        supabase.from("purchases").select("id, amount, payment_method, status, created_at, completed_at, course_id").eq("user_id", userId).order("created_at", { ascending: false }),
      ]);

      setProfile(profRes.data as Profile);
      if (roleRes.data) setRole(roleRes.data.role);

      const enrData = enrRes.data ?? [];
      const courseIds = Array.from(new Set([
        ...enrData.map((e) => e.course_id),
        ...((purRes.data ?? []).map((p) => (p as any).course_id).filter(Boolean)),
      ]));

      let coursesMap: Record<string, { title: string; category: string }> = {};
      let lessonsByCourse: Record<string, string[]> = {};
      let progressByLesson: Set<string> = new Set();

      if (courseIds.length) {
        const coursesRes = await supabase.from("courses").select("id, title, category").in("id", courseIds);
        coursesMap = Object.fromEntries((coursesRes.data ?? []).map((c) => [c.id, { title: c.title, category: c.category }]));

        // Fetch modules → lessons for each enrolled course
        const modRes = await supabase.from("modules").select("id, course_id").in("course_id", courseIds);
        const moduleIds = (modRes.data ?? []).map((m) => m.id);
        const moduleToCourse: Record<string, string> = Object.fromEntries((modRes.data ?? []).map((m) => [m.id, m.course_id]));

        if (moduleIds.length) {
          const lessonsRes = await supabase.from("lessons").select("id, module_id").in("module_id", moduleIds);
          for (const l of lessonsRes.data ?? []) {
            const cid = moduleToCourse[l.module_id];
            if (!cid) continue;
            if (!lessonsByCourse[cid]) lessonsByCourse[cid] = [];
            lessonsByCourse[cid].push(l.id);
          }
        }

        // Lesson progress
        const progRes = await supabase.from("lesson_progress").select("lesson_id, completed").eq("user_id", userId).eq("completed", true);
        progressByLesson = new Set((progRes.data ?? []).map((p) => p.lesson_id));
      }

      const enrRows: EnrollmentRow[] = enrData.map((e) => {
        const lessonIds = lessonsByCourse[e.course_id] ?? [];
        const completed = lessonIds.filter((id) => progressByLesson.has(id)).length;
        return {
          id: e.id,
          course_id: e.course_id,
          enrolled_at: e.enrolled_at,
          completed_at: e.completed_at,
          course: coursesMap[e.course_id] ?? null,
          total_lessons: lessonIds.length,
          completed_lessons: completed,
        };
      });
      setEnrollments(enrRows);

      const purRows: PurchaseRow[] = (purRes.data ?? []).map((p: any) => ({
        id: p.id,
        amount: Number(p.amount),
        payment_method: p.payment_method,
        status: p.status,
        created_at: p.created_at,
        completed_at: p.completed_at,
        course_title: coursesMap[p.course_id]?.title ?? null,
      }));
      setPurchases(purRows);

      setLoading(false);
    })();
  }, [userId]);

  if (loading) {
    return <div className="flex min-h-[60vh] items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
    </div>;
  }

  if (!profile) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => navigate("/admin/users")}><ArrowLeft className="h-4 w-4 mr-2" /> Back</Button>
        <Card><CardContent className="p-8 text-center text-muted-foreground">User not found</CardContent></Card>
      </div>
    );
  }

  const initials = (profile.full_name || "U").slice(0, 2).toUpperCase();
  const totalSpent = purchases.filter((p) => p.status === "completed").reduce((s, p) => s + p.amount, 0);
  const completedCourses = enrollments.filter((e) => e.completed_at).length;

  return (
    <div className="space-y-6">
      <Button variant="ghost" onClick={() => navigate("/admin/users")} className="-ml-2">
        <ArrowLeft className="h-4 w-4 mr-2" /> Back to users
      </Button>

      {/* Profile header */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-start gap-5 flex-wrap">
            <Avatar className="h-20 w-20">
              <AvatarFallback className="bg-primary/10 text-xl font-semibold text-primary">{initials}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl font-bold">{profile.full_name || "Unnamed"}</h1>
                <Badge variant="secondary" className="capitalize">{role}</Badge>
              </div>
              {profile.bio && <p className="text-sm text-muted-foreground mt-1">{profile.bio}</p>}
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> Joined {new Date(profile.created_at).toLocaleDateString()}</span>
                <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" /> Last activity {new Date(profile.updated_at).toLocaleString()}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={BookOpen} label="Enrolled" value={enrollments.length} bg="bg-primary/10" color="text-primary" />
        <StatCard icon={CheckCircle2} label="Completed" value={completedCourses} bg="bg-success/10" color="text-success" />
        <StatCard icon={CreditCard} label="Total Spent" value={`KES ${totalSpent.toLocaleString()}`} bg="bg-warning/10" color="text-warning" />
        <StatCard icon={Mail} label="Purchases" value={purchases.length} bg="bg-info/10" color="text-info" />
      </div>

      {/* Enrollments */}
      <Card>
        <CardHeader><CardTitle className="text-base">Enrolled Courses</CardTitle></CardHeader>
        <CardContent>
          {enrollments.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No enrollments yet</p>
          ) : (
            <div className="space-y-4">
              {enrollments.map((e) => {
                const pct = e.total_lessons ? Math.round((e.completed_lessons / e.total_lessons) * 100) : 0;
                return (
                  <div key={e.id} className="rounded-lg border p-4 space-y-2">
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div>
                        <p className="font-medium">{e.course?.title ?? "Unknown course"}</p>
                        <p className="text-xs text-muted-foreground">
                          {e.course?.category} · Enrolled {new Date(e.enrolled_at).toLocaleDateString()}
                        </p>
                      </div>
                      {e.completed_at
                        ? <Badge className="bg-success/10 text-success border-0">Completed</Badge>
                        : <Badge variant="secondary">{pct}% complete</Badge>}
                    </div>
                    <Progress value={pct} className="h-1.5" />
                    <p className="text-xs text-muted-foreground">{e.completed_lessons} / {e.total_lessons} lessons</p>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payments */}
      <Card>
        <CardHeader><CardTitle className="text-base">Payment History</CardTitle></CardHeader>
        <CardContent>
          {purchases.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No payments on record</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Course</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {purchases.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="text-sm text-muted-foreground">{new Date(p.created_at).toLocaleDateString()}</TableCell>
                    <TableCell>{p.course_title ?? "—"}</TableCell>
                    <TableCell className="capitalize text-sm text-muted-foreground">{p.payment_method}</TableCell>
                    <TableCell>
                      <Badge variant={p.status === "completed" ? "default" : p.status === "pending" ? "secondary" : "destructive"}>
                        {p.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-medium">KES {p.amount.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

const StatCard = ({ icon: Icon, label, value, bg, color }: any) => (
  <Card>
    <CardContent className="p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="mt-1 text-xl font-bold">{value}</p>
        </div>
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${bg}`}>
          <Icon className={`h-5 w-5 ${color}`} />
        </div>
      </div>
    </CardContent>
  </Card>
);

export default AdminUserDetail;
