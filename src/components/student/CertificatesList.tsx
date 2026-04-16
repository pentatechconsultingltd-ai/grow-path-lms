import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Award, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import jsPDF from "jspdf";

interface Certificate {
  id: string;
  course_id: string;
  issued_at: string;
  course_title: string;
}

const CertificatesList = () => {
  const { user } = useAuth();
  const [certs, setCerts] = useState<Certificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [studentName, setStudentName] = useState("Student");

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      const { data: profile } = await supabase.from("profiles").select("full_name").eq("user_id", user.id).maybeSingle();
      if (profile?.full_name) setStudentName(profile.full_name);

      const { data } = await supabase.from("certificates").select("id, course_id, issued_at").eq("user_id", user.id).order("issued_at", { ascending: false });
      if (data && data.length > 0) {
        const courseIds = data.map((c: any) => c.course_id);
        const { data: courses } = await supabase.from("courses").select("id, title").in("id", courseIds);
        const titleMap: Record<string, string> = {};
        (courses || []).forEach((c: any) => { titleMap[c.id] = c.title; });
        setCerts(data.map((c: any) => ({ ...c, course_title: titleMap[c.course_id] || "Course" })));
      }
      setLoading(false);
    };
    fetch();
  }, [user]);

  const downloadCert = (cert: Certificate) => {
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const w = doc.internal.pageSize.getWidth();
    const h = doc.internal.pageSize.getHeight();
    doc.setDrawColor(100, 60, 180); doc.setLineWidth(2); doc.rect(10, 10, w - 20, h - 20);
    doc.setLineWidth(0.5); doc.rect(14, 14, w - 28, h - 28);
    doc.setFont("helvetica", "normal"); doc.setFontSize(14); doc.setTextColor(100, 100, 100);
    doc.text("CERTIFICATE OF COMPLETION", w / 2, 40, { align: "center" });
    doc.setDrawColor(100, 60, 180); doc.setLineWidth(0.5); doc.line(w / 2 - 40, 45, w / 2 + 40, 45);
    doc.setFont("helvetica", "bold"); doc.setFontSize(28); doc.setTextColor(30, 30, 60);
    doc.text(studentName, w / 2, 70, { align: "center" });
    doc.setFont("helvetica", "normal"); doc.setFontSize(12); doc.setTextColor(80, 80, 80);
    doc.text("has successfully completed the course", w / 2, 85, { align: "center" });
    doc.setFont("helvetica", "bold"); doc.setFontSize(20); doc.setTextColor(100, 60, 180);
    doc.text(cert.course_title, w / 2, 100, { align: "center", maxWidth: w - 60 });
    doc.setFont("helvetica", "normal"); doc.setFontSize(11); doc.setTextColor(80, 80, 80);
    doc.text(`Date: ${new Date(cert.issued_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`, w / 2, 125, { align: "center" });
    doc.setFontSize(9); doc.setTextColor(150, 150, 150);
    doc.text("GrowPath Learning Management System", w / 2, h - 25, { align: "center" });
    doc.save(`Certificate-${cert.course_title.replace(/\s+/g, "-")}.pdf`);
  };

  if (loading) return <div className="py-8 text-center text-sm text-muted-foreground">Loading certificates...</div>;

  if (certs.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-card p-8 text-center">
        <Award className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
        <p className="font-medium text-foreground">No certificates yet</p>
        <p className="text-sm text-muted-foreground mt-1">Complete a course to earn your first certificate</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
        <Award className="h-5 w-5 text-warning" /> Certificates
      </h2>
      {certs.map((c) => (
        <div key={c.id} className="flex items-center gap-4 rounded-lg border bg-card p-4 hover:shadow-sm transition-shadow">
          <Award className="h-8 w-8 text-warning shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm truncate">{c.course_title}</p>
            <p className="text-xs text-muted-foreground">Issued {new Date(c.issued_at).toLocaleDateString()}</p>
          </div>
          <Button size="sm" variant="outline" onClick={() => downloadCert(c)} className="gap-1.5 shrink-0">
            <Download className="h-3.5 w-3.5" /> PDF
          </Button>
        </div>
      ))}
    </div>
  );
};

export default CertificatesList;
