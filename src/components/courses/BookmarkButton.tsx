import { useEffect, useState } from "react";
import { Bookmark, BookmarkCheck } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";

interface Props {
  courseId: string;
  className?: string;
}

const BookmarkButton = ({ courseId, className }: Props) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("course_bookmarks")
      .select("id")
      .eq("user_id", user.id)
      .eq("course_id", courseId)
      .maybeSingle()
      .then(({ data }) => setSaved(!!data));
  }, [user, courseId]);

  const toggle = async () => {
    if (!user) {
      toast({ title: "Please log in", description: "Log in to save courses." });
      return;
    }
    setBusy(true);
    if (saved) {
      const { error } = await supabase
        .from("course_bookmarks")
        .delete()
        .eq("user_id", user.id)
        .eq("course_id", courseId);
      if (!error) {
        setSaved(false);
        toast({ title: "Removed from saved" });
      }
    } else {
      const { error } = await supabase
        .from("course_bookmarks")
        .insert({ user_id: user.id, course_id: courseId });
      if (!error) {
        setSaved(true);
        toast({ title: "Saved!", description: "Find it in your saved courses." });
      }
    }
    setBusy(false);
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={toggle}
      disabled={busy}
      className={`border-white/40 bg-white/10 text-white backdrop-blur hover:bg-white/20 hover:text-white ${className || ""}`}
    >
      {saved ? (
        <>
          <BookmarkCheck className="mr-2 h-4 w-4" /> Saved
        </>
      ) : (
        <>
          <Bookmark className="mr-2 h-4 w-4" /> Save
        </>
      )}
    </Button>
  );
};

export default BookmarkButton;
