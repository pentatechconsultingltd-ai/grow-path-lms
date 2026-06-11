import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { FileText, Download, File, ExternalLink, Link2 } from "@/components/icons";
import { resolveContentUrl } from "@/lib/contentUrl";

interface Resource {
  id: string;
  title: string;
  file_url: string | null;
  external_url?: string | null;
}

interface Props {
  lessonId?: string;
  courseId: string;
}

const LessonResources = ({ lessonId, courseId }: Props) => {
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      const collected: Resource[] = [];

      // 1) Per-lesson resources (new lesson_resources table)
      if (lessonId) {
        const { data: lr } = await supabase
          .from("lesson_resources")
          .select("id, title, file_url, external_url")
          .eq("lesson_id", lessonId)
          .order("position");
        (lr || []).forEach((r: any) => collected.push(r));
      }

      // 2) Legacy fallback: file_url on non-video lessons in this course
      const { data: modules } = await supabase
        .from("modules")
        .select("id")
        .eq("course_id", courseId);

      if (modules && modules.length > 0) {
        const moduleIds = modules.map((m: any) => m.id);
        const { data: lessons } = await supabase
          .from("lessons")
          .select("id, title, file_url, lesson_type")
          .in("module_id", moduleIds)
          .neq("lesson_type", "video")
          .not("file_url", "is", null);
        (lessons || []).forEach((l: any) =>
          collected.push({ id: `legacy-${l.id}`, title: l.title, file_url: l.file_url })
        );
      }

      setResources(collected);
      setLoading(false);
    };
    fetch();
  }, [lessonId, courseId]);

  const getFileIcon = (url: string) => {
    if (url.includes(".pdf")) return <FileText className="h-4 w-4 text-destructive" />;
    if (url.includes(".ppt") || url.includes(".pptx")) return <File className="h-4 w-4 text-warning" />;
    return <File className="h-4 w-4 text-primary" />;
  };

  const getFileName = (url: string) => {
    try { return decodeURIComponent(url.split("/").pop() || "Resource"); } catch { return "Resource"; }
  };

  if (loading) return <div className="py-4 text-center text-sm text-muted-foreground">Loading resources...</div>;

  if (resources.length === 0) {
    return (
      <div className="py-8 text-center text-muted-foreground">
        <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">No downloadable resources for this lesson</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold flex items-center gap-2 mb-3">
        <FileText className="h-4 w-4 text-primary" /> Resources ({resources.length})
      </h3>
      {resources.map((r) => {
        const url = r.file_url || r.external_url || "";
        const isLink = !r.file_url && !!r.external_url;
        return (
          <div key={r.id} className="flex items-center gap-3 rounded-lg border p-3 hover:bg-muted/50 transition-colors">
            {isLink ? <Link2 className="h-4 w-4 text-primary" /> : (r.file_url ? getFileIcon(r.file_url) : null)}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{r.title}</p>
              <p className="text-[10px] text-muted-foreground truncate">{r.file_url ? getFileName(r.file_url) : r.external_url}</p>
            </div>
            {url && (
              <Button size="sm" variant="ghost" asChild>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={async (e) => {
                    if (isLink || !r.file_url) return;
                    e.preventDefault();
                    const signed = await resolveContentUrl(r.file_url);
                    if (signed) window.open(signed, "_blank", "noopener,noreferrer");
                  }}
                >
                  {isLink ? <ExternalLink className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
                </a>
              </Button>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default LessonResources;
