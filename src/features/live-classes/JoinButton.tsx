import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Video } from "@/components/icons";
import type { LiveSession } from "./types";

export function JoinButton({ session, size = "sm" }: { session: LiveSession; size?: "sm" | "default" }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  const start = new Date(session.starts_at);
  const end = new Date(start.getTime() + session.duration_minutes * 60_000);
  const openAt = new Date(start.getTime() - 15 * 60_000);

  if (now > end) {
    return <Button size={size} variant="outline" disabled>Session ended</Button>;
  }
  if (now < openAt) {
    const minsToOpen = Math.ceil((openAt.getTime() - now.getTime()) / 60_000);
    return <Button size={size} variant="outline" disabled><Video className="h-4 w-4" /> Opens in {minsToOpen}m</Button>;
  }
  return (
    <Button size={size} asChild>
      <a href={session.meeting_url} target="_blank" rel="noreferrer noopener"><Video className="h-4 w-4" /> Join now</a>
    </Button>
  );
}
