import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Star, Send } from "@/components/icons";
import { useToast } from "@/hooks/use-toast";

interface Review {
  id: string;
  user_id: string;
  rating: number;
  review_text: string | null;
  created_at: string;
  profile_name: string;
}

const StarRating = ({ value, onChange, readonly = false }: { value: number; onChange?: (v: number) => void; readonly?: boolean }) => (
  <div className="flex gap-0.5">
    {[1, 2, 3, 4, 5].map((s) => (
      <button
        key={s}
        type="button"
        disabled={readonly}
        onClick={() => onChange?.(s)}
        className={readonly ? "cursor-default" : "cursor-pointer hover:scale-110 transition-transform"}
      >
        <Star className={`h-4 w-4 ${s <= value ? "fill-warning text-warning" : "text-muted-foreground/30"}`} />
      </button>
    ))}
  </div>
);

const CourseReviews = ({ courseId }: { courseId: string }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [myRating, setMyRating] = useState(0);
  const [myText, setMyText] = useState("");
  const [hasReviewed, setHasReviewed] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchReviews = async () => {
    const { data } = await supabase
      .from("course_reviews")
      .select("*")
      .eq("course_id", courseId)
      .order("created_at", { ascending: false });

    if (data) {
      const userIds = [...new Set(data.map((r: any) => r.user_id))];
      const { data: profiles } = await supabase
        .from("public_profiles" as any)
        .select("user_id, full_name")
        .in("user_id", userIds);

      const profileMap: Record<string, string> = {};
      (profiles || []).forEach((p: any) => { profileMap[p.user_id] = p.full_name || "Student"; });

      const mapped = data.map((r: any) => ({
        ...r,
        profile_name: profileMap[r.user_id] || "Student",
      }));
      setReviews(mapped);

      if (user) {
        const mine = mapped.find((r: any) => r.user_id === user.id);
        if (mine) {
          setHasReviewed(true);
          setMyRating(mine.rating);
          setMyText(mine.review_text || "");
        }
      }
    }
    setLoading(false);
  };

  useEffect(() => { fetchReviews(); }, [courseId, user]);

  const handleSubmit = async () => {
    if (!user || myRating === 0) return;
    const { error } = await supabase.from("course_reviews").upsert(
      { course_id: courseId, user_id: user.id, rating: myRating, review_text: myText || null },
      { onConflict: "course_id,user_id" }
    );
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Review submitted!" });
      setHasReviewed(true);
      fetchReviews();
    }
  };

  const avg = reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : "0";

  if (loading) return null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Reviews</h2>
        <div className="flex items-center gap-2">
          <StarRating value={Math.round(Number(avg))} readonly />
          <span className="text-sm font-medium">{avg}</span>
          <span className="text-xs text-muted-foreground">({reviews.length})</span>
        </div>
      </div>

      {/* Submit review */}
      {user && (
        <div className="rounded-lg border p-4 space-y-3">
          <p className="text-sm font-medium">{hasReviewed ? "Update your review" : "Leave a review"}</p>
          <StarRating value={myRating} onChange={setMyRating} />
          <Textarea value={myText} onChange={(e) => setMyText(e.target.value)} placeholder="Write your review (optional)..." className="text-sm" />
          <Button size="sm" onClick={handleSubmit} disabled={myRating === 0} className="gap-1.5">
            <Send className="h-3.5 w-3.5" /> {hasReviewed ? "Update" : "Submit"}
          </Button>
        </div>
      )}

      {/* Review list */}
      <div className="space-y-3">
        {reviews.map((r) => (
          <div key={r.id} className="rounded-lg border p-3">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-medium">{r.profile_name}</span>
              <StarRating value={r.rating} readonly />
              <span className="text-[10px] text-muted-foreground ml-auto">
                {new Date(r.created_at).toLocaleDateString()}
              </span>
            </div>
            {r.review_text && <p className="text-sm text-muted-foreground">{r.review_text}</p>}
          </div>
        ))}
        {reviews.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No reviews yet</p>}
      </div>
    </div>
  );
};

export default CourseReviews;
