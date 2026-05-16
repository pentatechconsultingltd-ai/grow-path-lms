import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Award, Download } from "@/components/icons";
import { useToast } from "@/hooks/use-toast";
import jsPDF from "jspdf";

interface Props {
  courseId: string;
  courseTitle: string;
  studentName: string;
  progressPercent: number;
}

const CertificateGenerator = ({ courseId, courseTitle, studentName, progressPercent }: Props) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [generating, setGenerating] = useState(false);

  const generateCertificate = async () => {
    if (!user) return;
    setGenerating(true);

    try {
      // Record certificate in DB
      await supabase.from("certificates").upsert(
        { user_id: user.id, course_id: courseId },
        { onConflict: "user_id,course_id" }
      );

      const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
      const w = doc.internal.pageSize.getWidth();
      const h = doc.internal.pageSize.getHeight();

      // Border
      doc.setDrawColor(100, 60, 180);
      doc.setLineWidth(2);
      doc.rect(10, 10, w - 20, h - 20);
      doc.setLineWidth(0.5);
      doc.rect(14, 14, w - 28, h - 28);

      // Header
      doc.setFont("helvetica", "normal");
      doc.setFontSize(14);
      doc.setTextColor(100, 100, 100);
      doc.text("CERTIFICATE OF COMPLETION", w / 2, 40, { align: "center" });

      // Title decoration
      doc.setDrawColor(100, 60, 180);
      doc.setLineWidth(0.5);
      doc.line(w / 2 - 40, 45, w / 2 + 40, 45);

      // Student name
      doc.setFont("helvetica", "bold");
      doc.setFontSize(28);
      doc.setTextColor(30, 30, 60);
      doc.text(studentName, w / 2, 70, { align: "center" });

      // Body text
      doc.setFont("helvetica", "normal");
      doc.setFontSize(12);
      doc.setTextColor(80, 80, 80);
      doc.text("has successfully completed the course", w / 2, 85, { align: "center" });

      // Course title
      doc.setFont("helvetica", "bold");
      doc.setFontSize(20);
      doc.setTextColor(100, 60, 180);
      doc.text(courseTitle, w / 2, 100, { align: "center", maxWidth: w - 60 });

      // Date
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.setTextColor(80, 80, 80);
      doc.text(`Date: ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`, w / 2, 125, { align: "center" });

      // Footer
      doc.setFontSize(9);
      doc.setTextColor(150, 150, 150);
      doc.text("GrowPath Learning Management System", w / 2, h - 25, { align: "center" });

      doc.save(`Certificate-${courseTitle.replace(/\s+/g, "-")}.pdf`);
      toast({ title: "Certificate downloaded!" });
    } catch (e) {
      toast({ title: "Error generating certificate", variant: "destructive" });
    }
    setGenerating(false);
  };

  if (progressPercent < 100) return null;

  return (
    <Button onClick={generateCertificate} disabled={generating} variant="outline" className="gap-2">
      <Award className="h-4 w-4 text-warning" />
      {generating ? "Generating..." : "Download Certificate"}
      <Download className="h-3.5 w-3.5" />
    </Button>
  );
};

export default CertificateGenerator;
