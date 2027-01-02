import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { MessageSquare, Send, Reply } from "@/components/icons";

interface Discussion {
  id: string;
  lesson_id: string;
  user_id: string;
  parent_id: string | null;
  content: string;
  created_at: string;
  profiles?: { full_name: string | null };
  replies?: Discussion[];
}

const LessonDiscussion = ({ lessonId }: { lessonId: string }) => {
  const { user } = useAuth();
  const [discussions, setDiscussions] = useState<Discussion[]>([]);
  const [newContent, setNewContent] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchDiscussions = async () => {
    const { data } = await supabase
      .from("discussions")
      .select("*")
      .eq("lesson_id", lessonId)
      .order("created_at", { ascending: true });

    if (data) {
      // Fetch profiles for all user_ids
      const userIds = [...new Set(data.map((d: any) => d.user_id))];
      const { data: profiles } = await supabase
        .from("public_profiles" as any)
        .select("user_id, full_name")
        .in("user_id", userIds);

      const profileMap: Record<string, string> = {};
      (profiles || []).forEach((p: any) => {
        profileMap[p.user_id] = p.full_name || "Anonymous";
      });

      // Build threaded structure
      const topLevel: Discussion[] = [];
      const replyMap: Record<string, Discussion[]> = {};

      data.forEach((d: any) => {
        const item = { ...d, profiles: { full_name: profileMap[d.user_id] || "Anonymous" }, replies: [] };
        if (d.parent_id) {
          if (!replyMap[d.parent_id]) replyMap[d.parent_id] = [];
          replyMap[d.parent_id].push(item);
        } else {
          topLevel.push(item);
        }
      });

      topLevel.forEach((t) => {
        t.replies = replyMap[t.id] || [];
      });

      setDiscussions(topLevel);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchDiscussions();
    const channel = supabase
      .channel(`discussion-${lessonId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "discussions", filter: `lesson_id=eq.${lessonId}` }, () => {
        fetchDiscussions();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [lessonId]);

  const handlePost = async (parentId?: string) => {
    if (!user) return;
    const content = parentId ? replyContent : newContent;
    if (!content.trim()) return;

    await supabase.from("discussions").insert({
      lesson_id: lessonId,
      user_id: user.id,
      parent_id: parentId || null,
      content: content.trim(),
    });

    if (parentId) {
      setReplyContent("");
      setReplyTo(null);
    } else {
      setNewContent("");
    }
  };

  const formatDate = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

  if (loading) return <div className="py-4 text-center text-sm text-muted-foreground">Loading discussion...</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-3">
        <MessageSquare className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold">Discussion ({discussions.length})</h3>
      </div>

      {/* New question */}
      <div className="flex gap-2">
        <Textarea
          value={newContent}
          onChange={(e) => setNewContent(e.target.value)}
          placeholder="Ask a question..."
          className="text-sm min-h-[60px]"
        />
        <Button size="sm" onClick={() => handlePost()} disabled={!newContent.trim()} className="shrink-0 self-end">
          <Send className="h-3.5 w-3.5" />
        </Button>
      </div>

      {/* Thread list */}
      <div className="space-y-3">
        {discussions.map((d) => (
          <div key={d.id} className="rounded-lg border bg-card p-3">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-medium">{d.profiles?.full_name}</span>
              <span className="text-[10px] text-muted-foreground">{formatDate(d.created_at)}</span>
            </div>
            <p className="text-sm mb-2">{d.content}</p>
            <button onClick={() => setReplyTo(replyTo === d.id ? null : d.id)} className="text-xs text-primary flex items-center gap-1 hover:underline">
              <Reply className="h-3 w-3" /> Reply ({d.replies?.length || 0})
            </button>

            {/* Replies */}
            {(d.replies || []).map((r) => (
              <div key={r.id} className="ml-4 mt-2 pl-3 border-l-2 border-border">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-xs font-medium">{r.profiles?.full_name}</span>
                  <span className="text-[10px] text-muted-foreground">{formatDate(r.created_at)}</span>
                </div>
                <p className="text-sm">{r.content}</p>
              </div>
            ))}

            {replyTo === d.id && (
              <div className="ml-4 mt-2 flex gap-2">
                <Textarea value={replyContent} onChange={(e) => setReplyContent(e.target.value)} placeholder="Write a reply..." className="text-sm min-h-[40px]" />
                <Button size="sm" onClick={() => handlePost(d.id)} disabled={!replyContent.trim()} className="shrink-0 self-end">
                  <Send className="h-3 w-3" />
                </Button>
              </div>
            )}
          </div>
        ))}
        {discussions.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No discussions yet. Be the first to ask a question!</p>}
      </div>
    </div>
  );
};

export default LessonDiscussion;
