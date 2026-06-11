import { useEffect, useRef, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Gauge, AlertCircle, RotateCw } from "@/components/icons";
import { resolveContentUrl, isPrivateContentUrl } from "@/lib/contentUrl";

interface VideoPlayerProps {
  src: string;
  lessonId: string;
  title?: string;
  onProgress?: (percent: number) => void;
  onCompleteThreshold?: () => void; // fires once when >=80% watched or ended
}

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];

const isEmbedUrl = (url: string) =>
  /youtube\.com|youtu\.be|vimeo\.com|player\.vimeo|loom\.com|wistia/i.test(url);

// Convert common video share URLs to their embeddable iframe form.
const toEmbedSrc = (url: string): string => {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, "");

    // YouTube
    if (host === "youtu.be") {
      const id = u.pathname.slice(1).split("/")[0];
      return id ? `https://www.youtube.com/embed/${id}${u.search.replace(/^\?/, "?") || ""}` : url;
    }
    if (host.endsWith("youtube.com") || host.endsWith("youtube-nocookie.com")) {
      // Already an embed
      if (u.pathname.startsWith("/embed/")) return url;
      // Shorts: /shorts/<id>
      if (u.pathname.startsWith("/shorts/")) {
        const id = u.pathname.split("/")[2];
        return id ? `https://www.youtube.com/embed/${id}` : url;
      }
      // Watch: /watch?v=<id>
      const id = u.searchParams.get("v");
      if (id) {
        const t = u.searchParams.get("t") || u.searchParams.get("start");
        const start = t ? `?start=${parseInt(t, 10) || 0}` : "";
        return `https://www.youtube.com/embed/${id}${start}`;
      }
    }

    // Vimeo
    if (host.endsWith("vimeo.com") && !host.startsWith("player.")) {
      const id = u.pathname.split("/").filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) return `https://player.vimeo.com/video/${id}`;
    }

    // Loom
    if (host.endsWith("loom.com") && u.pathname.startsWith("/share/")) {
      const id = u.pathname.split("/")[2];
      if (id) return `https://www.loom.com/embed/${id}`;
    }
  } catch {
    /* fallthrough */
  }
  return url;
};

const POS_KEY = (id: string) => `lesson-video-pos:${id}`;
const SPEED_KEY = "lesson-video-speed";

const VideoPlayer = ({ src, lessonId, title, onProgress, onCompleteThreshold }: VideoPlayerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [speed, setSpeed] = useState<number>(() => {
    const v = parseFloat(localStorage.getItem(SPEED_KEY) || "1");
    return SPEEDS.includes(v) ? v : 1;
  });
  const [error, setError] = useState(false);
  const firedRef = useRef(false);
  const [retryKey, setRetryKey] = useState(0);
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(null);

  // Resolve signed URLs for private course-content files
  useEffect(() => {
    let active = true;
    if (isEmbedUrl(src) || !isPrivateContentUrl(src)) {
      setResolvedSrc(src);
      return;
    }
    setResolvedSrc(null);
    resolveContentUrl(src).then((u) => { if (active) setResolvedSrc(u); });
    return () => { active = false; };
  }, [src, retryKey]);

  // Embed (YouTube/Vimeo etc.), render iframe, skip native controls
  if (isEmbedUrl(src)) {
    return (
      <div className="mx-auto max-w-5xl aspect-video bg-black">
        <iframe
          src={toEmbedSrc(src)}
          className="w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          title={title || "Lesson video"}
        />
      </div>
    );
  }

  // Apply playback rate when speed or video changes
  useEffect(() => {
    const v = videoRef.current;
    if (v) v.playbackRate = speed;
    localStorage.setItem(SPEED_KEY, String(speed));
  }, [speed, retryKey]);

  // Resume position
  const handleLoadedMetadata = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    v.playbackRate = speed;
    const saved = parseFloat(localStorage.getItem(POS_KEY(lessonId)) || "0");
    if (saved && saved < (v.duration || 0) - 5) {
      v.currentTime = saved;
    }
  }, [lessonId, speed]);

  const handleTimeUpdate = useCallback(() => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    const pct = (v.currentTime / v.duration) * 100;
    onProgress?.(pct);
    // Persist every ~5s
    if (Math.floor(v.currentTime) % 5 === 0) {
      localStorage.setItem(POS_KEY(lessonId), String(v.currentTime));
    }
    if (!firedRef.current && pct >= 80) {
      firedRef.current = true;
      onCompleteThreshold?.();
    }
  }, [lessonId, onProgress, onCompleteThreshold]);

  const handleEnded = useCallback(() => {
    if (!firedRef.current) {
      firedRef.current = true;
      onCompleteThreshold?.();
    }
    localStorage.removeItem(POS_KEY(lessonId));
  }, [lessonId, onCompleteThreshold]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const v = videoRef.current;
      if (!v) return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || (e.target as HTMLElement)?.isContentEditable) return;
      switch (e.key) {
        case " ":
          e.preventDefault();
          v.paused ? v.play() : v.pause();
          break;
        case "ArrowRight":
          v.currentTime = Math.min(v.duration || 0, v.currentTime + 10);
          break;
        case "ArrowLeft":
          v.currentTime = Math.max(0, v.currentTime - 10);
          break;
        case "ArrowUp":
          e.preventDefault();
          v.volume = Math.min(1, v.volume + 0.1);
          break;
        case "ArrowDown":
          e.preventDefault();
          v.volume = Math.max(0, v.volume - 0.1);
          break;
        case "f":
        case "F":
          if (document.fullscreenElement) document.exitFullscreen();
          else v.requestFullscreen?.();
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Reset firedRef when lesson changes
  useEffect(() => {
    firedRef.current = false;
    setError(false);
  }, [lessonId, src]);

  if (error) {
    return (
      <div className="mx-auto max-w-5xl aspect-video bg-black flex items-center justify-center">
        <div className="text-center text-white/80 space-y-3">
          <AlertCircle className="h-10 w-10 mx-auto text-destructive" />
          <p className="text-sm">Video failed to load.</p>
          <Button size="sm" variant="secondary" onClick={() => { setError(false); setRetryKey((k) => k + 1); }}>
            <RotateCw className="h-3.5 w-3.5 mr-1.5" /> Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative mx-auto max-w-5xl bg-black group">
      <video
        key={retryKey}
        ref={videoRef}
        src={resolvedSrc ?? undefined}
        controls
        controlsList="nodownload"
        disablePictureInPicture={false}
        onContextMenu={(e) => e.preventDefault()}
        onLoadedMetadata={handleLoadedMetadata}
        onTimeUpdate={handleTimeUpdate}
        onEnded={handleEnded}
        onError={() => setError(true)}
        className="w-full aspect-video"
        playsInline
      />
      {/* Speed control overlay */}
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="secondary" className="h-8 gap-1.5 bg-black/60 hover:bg-black/80 text-white border-0">
              <Gauge className="h-3.5 w-3.5" />
              {speed}x
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {SPEEDS.map((s) => (
              <DropdownMenuItem key={s} onClick={() => setSpeed(s)} className={s === speed ? "font-semibold" : ""}>
                {s}x {s === speed && "✓"}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
};

export default VideoPlayer;
