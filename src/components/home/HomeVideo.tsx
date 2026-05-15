import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface VideoSetting {
  url: string;
  type: "link" | "upload";
  poster_url?: string;
}

const getYouTubeEmbed = (url: string): string | null => {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  if (m) return `https://www.youtube.com/embed/${m[1]}`;
  return null;
};

const getVimeoEmbed = (url: string): string | null => {
  const m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (m) return `https://player.vimeo.com/video/${m[1]}`;
  return null;
};

const HomeVideo = () => {
  const [video, setVideo] = useState<VideoSetting | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", "home_video")
        .maybeSingle();
      if (!active) return;
      const v = (data?.value as unknown as VideoSetting | null) ?? null;
      if (v && v.url) setVideo(v);
    })();
    return () => { active = false; };
  }, []);

  const ytEmbed = video?.url ? getYouTubeEmbed(video.url) : null;
  const vimeoEmbed = video?.url ? getVimeoEmbed(video.url) : null;
  const embedSrc = ytEmbed || vimeoEmbed;
  const isFile = !!video?.url && !embedSrc;

  return (
    <div className="relative">
      <div className="absolute -left-3 -top-3 h-20 w-20 rounded-2xl border-4 border-[hsl(var(--teal))]" />
      <div className="absolute -bottom-3 -right-3 h-24 w-24 rounded-2xl border-4 border-[hsl(var(--brand-primary))]" />
      <div className="relative aspect-video overflow-hidden rounded-2xl bg-gradient-to-br from-[hsl(var(--brand-primary))] to-[hsl(var(--teal))] shadow-2xl">
        {playing && embedSrc ? (
          <iframe
            src={`${embedSrc}?autoplay=1`}
            title="Homepage video"
            className="absolute inset-0 h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : playing && isFile ? (
          <video
            src={video!.url}
            poster={video?.poster_url || undefined}
            controls
            autoPlay
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <>
            {video?.poster_url && (
              <img src={video.poster_url} alt="Video preview" className="absolute inset-0 h-full w-full object-cover" />
            )}
            <div className="absolute inset-0 flex items-center justify-center">
              <button
                type="button"
                onClick={() => video?.url && setPlaying(true)}
                disabled={!video?.url}
                aria-label={video?.url ? "Play video" : "Video coming soon"}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-[hsl(var(--brand-primary))] shadow-xl transition-transform hover:scale-110 disabled:cursor-not-allowed disabled:opacity-70"
              >
                <Play className="ml-1 h-7 w-7 fill-current" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default HomeVideo;
