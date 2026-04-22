import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Award,
  LayoutDashboard,
  Trophy,
  Sparkles,
  Briefcase,
  FileText,
  Globe,
  Settings,
  HelpCircle,
  LogOut,
  Wallet,
  Ticket,
  ShoppingBag,
  User as UserIcon,
  Bell,
  ChevronRight,
} from "lucide-react";

interface ProfileStats {
  fullName: string;
  email: string;
  avatarUrl: string | null;
  bio: string | null;
  xp: number;
  profileCompletion: number;
  certificateCount: number;
  enrollmentCount: number;
}

const ProfileMenu = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [stats, setStats] = useState<ProfileStats>({
    fullName: "",
    email: user?.email || "",
    avatarUrl: null,
    bio: null,
    xp: 0,
    profileCompletion: 0,
    certificateCount: 0,
    enrollmentCount: 0,
  });

  const load = async () => {
    if (!user) return;
    const [{ data: profile }, { count: certCount }, { count: enrollCount }, { data: completed }] = await Promise.all([
      supabase.from("profiles").select("full_name, avatar_url, bio").eq("user_id", user.id).maybeSingle(),
      supabase.from("certificates").select("*", { count: "exact", head: true }).eq("user_id", user.id),
      supabase.from("enrollments").select("*", { count: "exact", head: true }).eq("user_id", user.id),
      supabase.from("lesson_progress").select("id").eq("user_id", user.id).eq("completed", true),
    ]);

    const xp = (completed?.length || 0) * 10 + (certCount || 0) * 100;

    // Profile completion: name (25), avatar (25), bio (25), at least 1 enrollment (25)
    let completion = 0;
    if (profile?.full_name) completion += 25;
    if (profile?.avatar_url) completion += 25;
    if (profile?.bio) completion += 25;
    if ((enrollCount || 0) > 0) completion += 25;

    setStats({
      fullName: profile?.full_name || user.email?.split("@")[0] || "Student",
      email: user.email || "",
      avatarUrl: profile?.avatar_url ? `${profile.avatar_url}?t=${Date.now()}` : null,
      bio: profile?.bio || null,
      xp,
      profileCompletion: completion,
      certificateCount: certCount || 0,
      enrollmentCount: enrollCount || 0,
    });
  };

  useEffect(() => {
    if (!user) return;
    load();
    const handler = () => load();
    window.addEventListener("profile:updated", handler);
    window.addEventListener("focus", handler);
    return () => {
      window.removeEventListener("profile:updated", handler);
      window.removeEventListener("focus", handler);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Refetch every time dropdown opens — guarantees menu mirrors saved DB state
  useEffect(() => {
    if (open && user) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const initials = stats.fullName
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center gap-2 rounded-full p-1 transition-all hover:bg-muted focus:outline-none focus:ring-2 focus:ring-primary/40">
          <Avatar className="h-9 w-9 border border-border">
            <AvatarImage src={stats.avatarUrl || undefined} alt={stats.fullName} />
            <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
              {initials || "S"}
            </AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-80 p-0 overflow-y-auto max-h-[85vh] bg-card border-border shadow-2xl"
      >
        {/* Header — profile snapshot */}
        <div className="p-4 border-b border-border">
          <div className="flex items-start gap-3">
            <Avatar className="h-12 w-12 border-2 border-primary/20">
              <AvatarImage src={stats.avatarUrl || undefined} alt={stats.fullName} />
              <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                {initials || "S"}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{stats.fullName}</p>
              <p className="text-xs text-muted-foreground truncate">{stats.email}</p>
              <button
                onClick={() => navigate("/profile")}
                className="mt-1.5 flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                Finish your profile
                <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          </div>
          <button
            onClick={() => navigate("/profile")}
            className="mt-3 w-full text-left space-y-1 rounded-md p-1.5 -m-1.5 hover:bg-muted/60 transition-colors group"
            title="Click to finish your profile"
          >
            <div className="flex items-center justify-between text-[11px] text-muted-foreground">
              <span className="group-hover:text-foreground transition-colors">Profile completion</span>
              <span className="font-semibold text-foreground">{stats.profileCompletion}%</span>
            </div>
            <Progress value={stats.profileCompletion} className="h-1.5" />
            {stats.profileCompletion < 100 && (
              <p className="text-[10px] text-primary font-medium pt-0.5 flex items-center gap-1">
                Complete your profile to earn rewards
                <ChevronRight className="h-2.5 w-2.5" />
              </p>
            )}
          </button>
        </div>

        {/* XP row */}
        <button
          onClick={() => navigate("/profile?tab=achievements")}
          className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted/60 transition-colors border-b border-border"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/10">
              <Sparkles className="h-4 w-4 text-amber-500" />
            </div>
            <span className="text-sm font-medium text-foreground">XP</span>
          </div>
          <span className="text-sm font-bold text-amber-500">{stats.xp}</span>
        </button>

        {/* Quick links — learning */}
        <DropdownMenuLabel className="px-4 pt-3 pb-1 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
          Learning
        </DropdownMenuLabel>
        <MenuRow icon={Award} iconColor="text-violet-500" iconBg="bg-violet-500/10"
          label="Claim Your Certificates" badge={stats.certificateCount > 0 ? String(stats.certificateCount) : undefined}
          onClick={() => navigate("/dashboard?tab=certificates")} />
        <MenuRow icon={LayoutDashboard} iconColor="text-blue-500" iconBg="bg-blue-500/10"
          label="Your Dashboard" onClick={() => navigate("/dashboard")} />
        <MenuRow icon={Trophy} iconColor="text-amber-500" iconBg="bg-amber-500/10"
          label="Your Achievements" onClick={() => navigate("/profile?tab=achievements")} />
        <MenuRow icon={Sparkles} iconColor="text-pink-500" iconBg="bg-pink-500/10"
          label="Recommended For You" onClick={() => navigate("/courses")} />

        {/* Career */}
        <DropdownMenuLabel className="px-4 pt-3 pb-1 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
          Career
        </DropdownMenuLabel>
        <MenuRow icon={Briefcase} iconColor="text-orange-500" iconBg="bg-orange-500/10"
          label="Career Ready Plan" tag="New" onClick={() => navigate("/profile?tab=career")} />
        <MenuRow icon={FileText} iconColor="text-emerald-500" iconBg="bg-emerald-500/10"
          label="Create Resume" tag="New" onClick={() => navigate("/profile?tab=resume")} />

        {/* Wallet & financial */}
        <DropdownMenuLabel className="px-4 pt-3 pb-1 text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
          Wallet
        </DropdownMenuLabel>
        <MenuRow icon={Wallet} iconColor="text-green-500" iconBg="bg-green-500/10"
          label="Balance & Wallet" onClick={() => navigate("/profile?tab=wallet")} />
        <MenuRow icon={Ticket} iconColor="text-purple-500" iconBg="bg-purple-500/10"
          label="Coupons & Rewards" onClick={() => navigate("/profile?tab=coupons")} />
        <MenuRow icon={ShoppingBag} iconColor="text-cyan-500" iconBg="bg-cyan-500/10"
          label="My Purchases" onClick={() => navigate("/profile?tab=purchases")} />

        <DropdownMenuSeparator className="my-1" />

        {/* Account */}
        <MenuRow icon={UserIcon} iconColor="text-foreground" iconBg="bg-muted"
          label="Profile" onClick={() => navigate("/profile")} />
        <MenuRow icon={Bell} iconColor="text-foreground" iconBg="bg-muted"
          label="Notifications" onClick={() => navigate("/profile?tab=notifications")} />
        <MenuRow icon={Globe} iconColor="text-foreground" iconBg="bg-muted"
          label="Change Language" onClick={() => navigate("/profile?tab=language")} />
        <MenuRow icon={Settings} iconColor="text-foreground" iconBg="bg-muted"
          label="Account Settings" onClick={() => navigate("/profile?tab=settings")} />
        <MenuRow icon={HelpCircle} iconColor="text-foreground" iconBg="bg-muted"
          label="Help Center" onClick={() => navigate("/dashboard?tab=help")} />

        <DropdownMenuSeparator className="my-1" />
        <DropdownMenuItem
          onClick={handleSignOut}
          className="px-4 py-2.5 text-sm text-destructive focus:text-destructive focus:bg-destructive/10 cursor-pointer"
        >
          <LogOut className="h-4 w-4 mr-2.5" />
          Logout
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

interface MenuRowProps {
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
  iconBg: string;
  label: string;
  badge?: string;
  tag?: string;
  onClick: () => void;
}

const MenuRow = ({ icon: Icon, iconColor, iconBg, label, badge, tag, onClick }: MenuRowProps) => (
  <button
    onClick={onClick}
    className="w-full flex items-center justify-between px-4 py-2 hover:bg-muted/60 transition-colors text-left"
  >
    <div className="flex items-center gap-2.5 min-w-0">
      <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${iconBg}`}>
        <Icon className={`h-3.5 w-3.5 ${iconColor}`} />
      </div>
      <span className="text-sm text-foreground truncate">{label}</span>
      {tag && (
        <Badge variant="secondary" className="h-4 px-1.5 text-[9px] bg-primary/15 text-primary border-0">
          {tag}
        </Badge>
      )}
    </div>
    {badge && (
      <span className="text-xs font-semibold text-muted-foreground">{badge}</span>
    )}
  </button>
);

export default ProfileMenu;
