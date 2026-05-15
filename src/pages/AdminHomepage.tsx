import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Upload, X, Video } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface VideoSetting {
  url: string;
  type: "link" | "upload";
  poster_url?: string;
}

const empty: VideoSetting = { url: "", type: "link", poster_url: "" };

const AdminHomepage = () => {
  const { toast } = useToast();
  const [video, setVideo] = useState<VideoSetting>(empty);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "home_video")
        .maybeSingle();
      const v = (data?.value as unknown as VideoSetting | null) ?? null;
      if (v) setVideo({ ...empty, ...v });
      setLoading(false);
    })();
  }, []);

  const uploadFile = async (file: File, bucket: string): Promise<string | null> => {
    setUploading(true);
    const ext = file.name.split(".").pop() || "bin";
    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: false });
    setUploading(false);
    if (error) {
      toast({ title: "Upload failed", description: error.message, variant: "destructive" });
      return null;
    }
    return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  };

  const save = async () => {
    setSaving(true);
    const { error } = await supabase
      .from("site_settings")
      .upsert([{ key: "home_video", value: video as unknown as Record<string, unknown> }], { onConflict: "key" });
    setSaving(false);
    if (error) return toast({ title: "Save failed", description: error.message, variant: "destructive" });
    toast({ title: "Homepage video updated" });
  };

  if (loading) return <div className="container py-8 text-muted-foreground">Loading…</div>;

  return (
    <div className="container max-w-3xl py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Homepage</h1>
        <p className="text-sm text-muted-foreground">Manage the hero video shown in the "Everything you can do" section.</p>
      </div>

      <Card className="p-6">
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold">
          <Video className="h-4 w-4" /> Hero video
        </div>

        <RadioGroup
          value={video.type}
          onValueChange={(v) => setVideo({ ...video, type: v as "link" | "upload", url: "" })}
          className="mb-6 grid grid-cols-2 gap-3"
        >
          <label className={`flex cursor-pointer items-center gap-2 rounded-md border p-3 ${video.type === "link" ? "border-[hsl(var(--teal))] bg-muted/30" : ""}`}>
            <RadioGroupItem value="link" id="r-link" />
            <span className="text-sm">Paste a link (YouTube, Vimeo, MP4 URL)</span>
          </label>
          <label className={`flex cursor-pointer items-center gap-2 rounded-md border p-3 ${video.type === "upload" ? "border-[hsl(var(--teal))] bg-muted/30" : ""}`}>
            <RadioGroupItem value="upload" id="r-up" />
            <span className="text-sm">Upload a video file</span>
          </label>
        </RadioGroup>

        {video.type === "link" ? (
          <div>
            <Label>Video URL</Label>
            <Input
              value={video.url}
              onChange={(e) => setVideo({ ...video, url: e.target.value })}
              placeholder="https://www.youtube.com/watch?v=… or https://example.com/video.mp4"
            />
            <p className="mt-2 text-xs text-muted-foreground">YouTube and Vimeo links auto-embed; direct MP4/WebM links play in the page.</p>
          </div>
        ) : (
          <div>
            <Label>Video file</Label>
            {video.url ? (
              <div className="mt-2 flex items-center justify-between rounded-md border bg-muted/30 px-3 py-2 text-sm">
                <a href={video.url} target="_blank" rel="noopener noreferrer" className="truncate hover:underline">{video.url}</a>
                <Button type="button" variant="ghost" size="sm" onClick={() => setVideo({ ...video, url: "" })}>
                  <X className="h-3 w-3" />
                </Button>
              </div>
            ) : (
              <label className={`mt-2 flex cursor-pointer items-center gap-2 rounded-md border border-dashed bg-muted/30 px-4 py-3 text-sm text-muted-foreground hover:bg-muted/50 ${uploading ? "opacity-60 pointer-events-none" : ""}`}>
                <Upload className="h-4 w-4" />
                <span>{uploading ? "Uploading…" : "Click to upload (MP4, WebM)"}</span>
                <input
                  type="file"
                  accept="video/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const url = await uploadFile(f, "site-assets");
                    if (url) setVideo({ ...video, url });
                    e.target.value = "";
                  }}
                />
              </label>
            )}
          </div>
        )}

        <div className="mt-6">
          <Label>Poster image (optional)</Label>
          {video.poster_url ? (
            <div className="mt-2 flex items-start gap-3">
              <img src={video.poster_url} alt="Poster" className="h-24 w-40 rounded border object-cover" />
              <Button type="button" variant="outline" size="sm" onClick={() => setVideo({ ...video, poster_url: "" })}>
                <X className="mr-1 h-3 w-3" /> Remove
              </Button>
            </div>
          ) : (
            <label className={`mt-2 flex cursor-pointer items-center gap-2 rounded-md border border-dashed bg-muted/30 px-4 py-3 text-sm text-muted-foreground hover:bg-muted/50 ${uploading ? "opacity-60 pointer-events-none" : ""}`}>
              <Upload className="h-4 w-4" />
              <span>{uploading ? "Uploading…" : "Upload a poster image"}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const url = await uploadFile(f, "site-assets");
                  if (url) setVideo({ ...video, poster_url: url });
                  e.target.value = "";
                }}
              />
            </label>
          )}
          <Input
            className="mt-2"
            value={video.poster_url ?? ""}
            onChange={(e) => setVideo({ ...video, poster_url: e.target.value })}
            placeholder="…or paste an image URL"
          />
        </div>

        <div className="mt-8 flex justify-end gap-2">
          <Button onClick={save} disabled={saving || uploading}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default AdminHomepage;
