import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, BellRing, CheckCheck, Award, AlarmClock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

interface Notification {
  id: string;
  type: "course_completed" | "course_inactive" | "general";
  title: string;
  message: string;
  link: string | null;
  course_id: string | null;
  read_at: string | null;
  created_at: string;
}

type FilterTab = "all" | "unread";

const formatTime = (iso: string) => {
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric" }) +
    " at " +
    d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true }).toLowerCase();
};

const groupKey = (iso: string): "Today" | "Yesterday" | "Older" => {
  const d = new Date(iso);
  const now = new Date();
  const oneDay = 24 * 60 * 60 * 1000;
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (d.getTime() >= startOfToday) return "Today";
  if (d.getTime() >= startOfToday - oneDay) return "Yesterday";
  return "Older";
};

const iconFor = (t: Notification["type"]) => {
  if (t === "course_completed") return { Icon: Award, color: "text-violet-500", bg: "bg-violet-500/10" };
  if (t === "course_inactive") return { Icon: AlarmClock, color: "text-amber-500", bg: "bg-amber-500/10" };
  return { Icon: Bell, color: "text-primary", bg: "bg-primary/10" };
};

const NotificationBell = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<FilterTab>("all");

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("notifications")
      .select("id, type, title, message, link, course_id, read_at, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);
    if (!error && data) setItems(data as Notification[]);
    setLoading(false);
  }, [user]);

  // Generate inactivity reminders (idempotent server-side)
  const refreshInactivity = useCallback(async () => {
    if (!user) return;
    await supabase.rpc("generate_inactivity_notifications");
  }, [user]);

  useEffect(() => {
    if (!user) return;
    refreshInactivity().then(load);

    const channel = supabase
      .channel("notifications-" + user.id)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` },
        () => load(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, load, refreshInactivity]);

  const unreadCount = items.filter((n) => !n.read_at).length;
  const visible = tab === "unread" ? items.filter((n) => !n.read_at) : items;

  const markAllRead = async () => {
    if (!user || unreadCount === 0) return;
    const ids = items.filter((n) => !n.read_at).map((n) => n.id);
    setItems((prev) => prev.map((n) => (n.read_at ? n : { ...n, read_at: new Date().toISOString() })));
    await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .in("id", ids);
  };

  const handleClick = async (n: Notification) => {
    if (!n.read_at) {
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read_at: new Date().toISOString() } : x)));
      await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", n.id);
    }
    if (n.link) {
      setOpen(false);
      navigate(n.link);
    }
  };

  // Group visible items
  const groups: Record<string, Notification[]> = {};
  for (const n of visible) {
    const k = groupKey(n.created_at);
    (groups[k] = groups[k] || []).push(n);
  }
  const orderedGroups = (["Today", "Yesterday", "Older"] as const).filter((k) => groups[k]?.length);

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <button
          className="relative flex h-9 w-9 items-center justify-center rounded-full transition-all hover:bg-muted focus:outline-none focus:ring-2 focus:ring-primary/40"
          aria-label="Notifications"
        >
          {unreadCount > 0 ? (
            <BellRing className="h-5 w-5 text-foreground" />
          ) : (
            <Bell className="h-5 w-5 text-muted-foreground" />
          )}
          {unreadCount > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-[380px] p-0 overflow-hidden bg-card border-border shadow-2xl"
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-3">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-foreground">Notifications</h3>
            {unreadCount > 0 && (
              <Button
                size="sm"
                variant="ghost"
                onClick={markAllRead}
                className="h-7 px-2 text-xs gap-1 text-primary hover:text-primary"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </Button>
            )}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <button
              onClick={() => setTab("all")}
              className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider transition-colors ${
                tab === "all"
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              All
            </button>
            <button
              onClick={() => setTab("unread")}
              className={`px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider transition-colors ${
                tab === "unread"
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              Unread {unreadCount > 0 && `(${unreadCount})`}
            </button>
          </div>
        </div>

        <div className="border-t border-border" />

        {/* Body */}
        <div className="max-h-[480px] overflow-y-auto">
          {loading ? (
            <div className="py-10 text-center text-sm text-muted-foreground">Loading…</div>
          ) : visible.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                <Bell className="h-5 w-5 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground">
                {tab === "unread" ? "You're all caught up" : "No notifications yet"}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Complete a course to earn your first alert.
              </p>
            </div>
          ) : (
            orderedGroups.map((group) => (
              <div key={group}>
                <p className="px-5 pt-3 pb-1 text-sm font-semibold text-foreground">{group}</p>
                {groups[group].map((n) => {
                  const { Icon, color, bg } = iconFor(n.type);
                  const isUnread = !n.read_at;
                  return (
                    <button
                      key={n.id}
                      onClick={() => handleClick(n)}
                      className={`w-full flex gap-3 px-5 py-3 text-left transition-colors hover:bg-muted/60 ${
                        isUnread ? "bg-primary/[0.03]" : ""
                      }`}
                    >
                      <div className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${bg}`}>
                        <Icon className={`h-5 w-5 ${color}`} />
                        {isUnread && (
                          <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-destructive ring-2 ring-card" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-foreground leading-snug">
                          {n.title}
                        </p>
                        <p className="mt-0.5 text-sm text-muted-foreground leading-snug">
                          {n.message}
                        </p>
                        {n.link && (
                          <p className="mt-1 text-sm font-medium text-primary">
                            {n.type === "course_completed"
                              ? "Go download your certification now!"
                              : n.type === "course_inactive"
                                ? "Resume course"
                                : "View details"}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-muted-foreground">{formatTime(n.created_at)}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default NotificationBell;
