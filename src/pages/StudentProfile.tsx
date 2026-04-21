import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import StudentSidebar from "@/components/student/StudentSidebar";
import ProfileMenu from "@/components/student/ProfileMenu";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  Wallet, Ticket, ShoppingBag, Trophy, Sparkles, Bell, Globe, Settings,
  Briefcase, FileText, CreditCard, ArrowDownToLine, Plus, CheckCircle2, Clock, Heart, ArrowRight,
  Camera, Loader2, Trash2
} from "lucide-react";

interface Purchase {
  id: string;
  amount: number;
  status: string;
  payment_method: string;
  created_at: string;
  completed_at: string | null;
  course_id: string;
  courses?: { title: string } | null;
}

const StudentProfile = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab") || "profile";

  const [fullName, setFullName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  // Saved snapshot — used to compute profile completion so the % matches the
  // header dropdown (which reads from the same DB columns).
  const [savedFullName, setSavedFullName] = useState("");
  const [savedBio, setSavedBio] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be smaller than 5MB");
      return;
    }

    setUploadingAvatar(true);
    try {
      const ext = file.name.split(".").pop();
      const filePath = `${user.id}/avatar-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, { upsert: true, contentType: file.type });
      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage.from("avatars").getPublicUrl(filePath);

      const { error: updateError } = await supabase
        .from("profiles")
        .update({ avatar_url: publicUrl })
        .eq("user_id", user.id);
      if (updateError) throw updateError;

      setAvatarUrl(publicUrl);
      window.dispatchEvent(new CustomEvent("profile:updated"));
      toast.success("Profile photo updated");
    } catch (err: any) {
      toast.error(err.message || "Upload failed");
    } finally {
      setUploadingAvatar(false);
      e.target.value = "";
    }
  };

  const handleAvatarRemove = async () => {
    if (!user || !avatarUrl) return;
    setUploadingAvatar(true);
    try {
      const { error } = await supabase
        .from("profiles")
        .update({ avatar_url: null })
        .eq("user_id", user.id);
      if (error) throw error;
      setAvatarUrl(null);
      window.dispatchEvent(new CustomEvent("profile:updated"));
      toast.success("Profile photo removed");
    } catch (err: any) {
      toast.error(err.message || "Failed to remove");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [certCount, setCertCount] = useState(0);
  const [enrollCount, setEnrollCount] = useState(0);
  const [completedLessons, setCompletedLessons] = useState(0);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ data: profile }, { data: purchasesData }, { count: cCount }, { count: eCount }, { data: lessons }] =
        await Promise.all([
          supabase.from("profiles").select("full_name, bio, avatar_url").eq("user_id", user.id).maybeSingle(),
          supabase.from("purchases").select("*, courses(title)").eq("user_id", user.id).order("created_at", { ascending: false }),
          supabase.from("certificates").select("*", { count: "exact", head: true }).eq("user_id", user.id),
          supabase.from("enrollments").select("*", { count: "exact", head: true }).eq("user_id", user.id),
          supabase.from("lesson_progress").select("id").eq("user_id", user.id).eq("completed", true),
        ]);

      if (profile) {
        setFullName(profile.full_name || "");
        setBio(profile.bio || "");
        setAvatarUrl(profile.avatar_url);
        setSavedFullName(profile.full_name || "");
        setSavedBio(profile.bio || "");
      }
      setPurchases((purchasesData || []) as Purchase[]);
      setCertCount(cCount || 0);
      setEnrollCount(eCount || 0);
      setCompletedLessons(lessons?.length || 0);
    })();
  }, [user]);

  const xp = completedLessons * 10 + certCount * 100;

  // Mock financial data — wallet balance derived from completed purchases credit, coupons placeholder
  const totalSpent = purchases
    .filter((p) => p.status === "completed")
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const walletBalance = 0; // ready for future top-ups
  const rewardPoints = xp;
  const availableCoupons = [
    { code: "WELCOME10", discount: "10% off", expiresAt: "2026-12-31", description: "Welcome bonus on any course" },
    { code: "STREAK7", discount: "$5 off", expiresAt: "2026-06-30", description: "7-day learning streak reward" },
  ];

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: fullName, bio })
      .eq("user_id", user.id);
    setSaving(false);
    if (error) toast.error("Failed to save");
    else {
      setSavedFullName(fullName);
      setSavedBio(bio);
      window.dispatchEvent(new CustomEvent("profile:updated"));
      toast.success("Profile updated");
    }
  };

  const initials = (fullName || user?.email || "S")
    .split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <StudentSidebar />
      <div className="flex-1 overflow-y-auto">
        <header className="sticky top-0 z-30 flex items-center justify-between bg-background/80 backdrop-blur-md border-b border-border px-6 py-4 lg:px-8">
          <div>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Account</p>
            <h1 className="text-sm font-semibold text-foreground">My Profile</h1>
          </div>
          <ProfileMenu />
        </header>

        <div className="px-6 py-6 lg:px-8 lg:py-8 max-w-[1200px] mx-auto space-y-6">
          {/* Profile header card */}
          <Card className="p-6 bg-card border-border">
            <div className="flex flex-col sm:flex-row gap-4 items-start">
              <div className="relative group">
                <Avatar className="h-20 w-20 border-2 border-primary/20">
                  <AvatarImage src={avatarUrl || undefined} />
                  <AvatarFallback className="bg-primary/10 text-primary text-xl font-semibold">{initials}</AvatarFallback>
                </Avatar>
                <label
                  htmlFor="avatar-upload"
                  className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  title="Change profile photo"
                >
                  {uploadingAvatar ? (
                    <Loader2 className="h-5 w-5 text-white animate-spin" />
                  ) : (
                    <Camera className="h-5 w-5 text-white" />
                  )}
                </label>
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                  className="hidden"
                  onChange={handleAvatarUpload}
                  disabled={uploadingAvatar}
                />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-xl font-bold text-foreground">{fullName || "Student"}</h2>
                <p className="text-sm text-muted-foreground">{user?.email}</p>
                <div className="flex flex-wrap gap-2 mt-3">
                  <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 border-0">
                    <Sparkles className="h-3 w-3 mr-1" /> {xp} XP
                  </Badge>
                  <Badge variant="secondary" className="bg-blue-500/10 text-blue-600 border-0">
                    <Trophy className="h-3 w-3 mr-1" /> {certCount} Certificates
                  </Badge>
                  <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600 border-0">
                    {enrollCount} Enrolled
                  </Badge>
                </div>
                <div className="flex items-center gap-2 mt-3">
                  <Button asChild size="sm" variant="outline" disabled={uploadingAvatar}>
                    <label htmlFor="avatar-upload" className="cursor-pointer">
                      <Camera className="h-3.5 w-3.5 mr-1.5" />
                      {avatarUrl ? "Change photo" : "Upload photo"}
                    </label>
                  </Button>
                  {avatarUrl && (
                    <Button size="sm" variant="ghost" onClick={handleAvatarRemove} disabled={uploadingAvatar}>
                      <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Remove
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </Card>

          <Tabs value={tab} onValueChange={(v) => setSearchParams({ tab: v })} className="space-y-6">
            <TabsList className="bg-card border border-border h-auto flex-wrap p-1.5 gap-1">
              <TabsTrigger value="profile">Profile</TabsTrigger>
              <TabsTrigger value="wishlist"><Heart className="h-3.5 w-3.5 mr-1.5" />Wishlist</TabsTrigger>
              <TabsTrigger value="wallet"><Wallet className="h-3.5 w-3.5 mr-1.5" />Wallet</TabsTrigger>
              <TabsTrigger value="coupons"><Ticket className="h-3.5 w-3.5 mr-1.5" />Coupons</TabsTrigger>
              <TabsTrigger value="purchases"><ShoppingBag className="h-3.5 w-3.5 mr-1.5" />Purchases</TabsTrigger>
              <TabsTrigger value="achievements"><Trophy className="h-3.5 w-3.5 mr-1.5" />Achievements</TabsTrigger>
              <TabsTrigger value="career"><Briefcase className="h-3.5 w-3.5 mr-1.5" />Career</TabsTrigger>
              <TabsTrigger value="settings"><Settings className="h-3.5 w-3.5 mr-1.5" />Settings</TabsTrigger>
            </TabsList>

            {/* Profile tab */}
            <TabsContent value="profile" className="space-y-4">
              {/* Live profile completion checklist */}
              {(() => {
                const checklist = [
                  { label: "Add your full name", done: !!savedFullName.trim() },
                  { label: "Upload a profile photo", done: !!avatarUrl },
                  { label: "Write a short bio", done: !!savedBio.trim() },
                  { label: "Enroll in at least one course", done: enrollCount > 0 },
                ];
                const doneCount = checklist.filter((i) => i.done).length;
                const livePct = doneCount * 25;
                return (
                  <Card className="p-6 bg-card border-border">
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <div>
                        <h3 className="text-base font-semibold text-foreground">Profile Completion</h3>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Complete these steps to unlock rewards and personalize your experience.
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-2xl font-bold text-primary">{livePct}%</p>
                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{doneCount}/4 done</p>
                      </div>
                    </div>
                    <div className="w-full h-2 rounded-full bg-muted overflow-hidden mb-4">
                      <div
                        className="h-full bg-gradient-to-r from-primary to-primary/70 transition-all duration-500 ease-out"
                        style={{ width: `${livePct}%` }}
                      />
                    </div>
                    <ul className="space-y-2">
                      {checklist.map((item) => (
                        <li key={item.label} className="flex items-center gap-2.5 text-sm">
                          <div
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-colors ${
                              item.done ? "bg-emerald-500/15 text-emerald-600" : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {item.done ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3 w-3" />}
                          </div>
                          <span className={item.done ? "text-foreground" : "text-muted-foreground"}>{item.label}</span>
                          {item.done && (
                            <Badge variant="secondary" className="ml-auto h-4 px-1.5 text-[9px] bg-emerald-500/10 text-emerald-600 border-0">
                              +25%
                            </Badge>
                          )}
                        </li>
                      ))}
                    </ul>
                    {livePct < 100 && (
                      <p className="text-[11px] text-muted-foreground mt-3 italic">
                        Tip: don't forget to click <span className="font-semibold text-foreground">Save Changes</span> below to lock in your progress.
                      </p>
                    )}
                  </Card>
                );
              })()}

              <Card className="p-6 space-y-4 bg-card border-border">
                <h3 className="text-base font-semibold text-foreground">Personal Information</h3>
                <div className="space-y-3">
                  <div>
                    <Label htmlFor="full_name">Full Name</Label>
                    <Input id="full_name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
                  </div>
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" value={user?.email || ""} disabled />
                  </div>
                  <div>
                    <Label htmlFor="bio">Bio</Label>
                    <Textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} rows={4}
                      placeholder="Tell us about yourself, your goals, interests..." />
                  </div>
                  <Button onClick={handleSave} disabled={saving}>
                    {saving ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </Card>
            </TabsContent>

            {/* Wishlist tab */}
            <TabsContent value="wishlist">
              <Card className="p-6 bg-card border-border">
                <h3 className="text-base font-semibold text-foreground mb-2">My Wishlist</h3>
                <p className="text-sm text-muted-foreground mb-4">Courses you're saving for later.</p>
                <div className="text-center py-12 text-muted-foreground">
                  <Heart className="h-10 w-10 mx-auto mb-2 opacity-40" />
                  <p className="text-sm mb-3">Your wishlist is empty</p>
                  <Button variant="outline" size="sm" onClick={() => navigate("/courses")}>
                    Browse catalog <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </Button>
                </div>
              </Card>
            </TabsContent>

            {/* Wallet tab */}
            <TabsContent value="wallet" className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <Card className="p-5 bg-gradient-to-br from-emerald-500/10 to-emerald-500/5 border-emerald-500/20">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase tracking-wide font-semibold">
                    <Wallet className="h-3.5 w-3.5" /> Wallet Balance
                  </div>
                  <p className="mt-2 text-3xl font-bold text-foreground">${walletBalance.toFixed(2)}</p>
                  <p className="text-xs text-muted-foreground mt-1">Available credit</p>
                </Card>
                <Card className="p-5 bg-gradient-to-br from-amber-500/10 to-amber-500/5 border-amber-500/20">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase tracking-wide font-semibold">
                    <Sparkles className="h-3.5 w-3.5" /> Reward Points
                  </div>
                  <p className="mt-2 text-3xl font-bold text-foreground">{rewardPoints}</p>
                  <p className="text-xs text-muted-foreground mt-1">Redeem for discounts</p>
                </Card>
                <Card className="p-5 bg-gradient-to-br from-blue-500/10 to-blue-500/5 border-blue-500/20">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase tracking-wide font-semibold">
                    <CreditCard className="h-3.5 w-3.5" /> Lifetime Spend
                  </div>
                  <p className="mt-2 text-3xl font-bold text-foreground">${totalSpent.toFixed(2)}</p>
                  <p className="text-xs text-muted-foreground mt-1">Across {purchases.length} purchase(s)</p>
                </Card>
              </div>

              <Card className="p-6 bg-card border-border">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-semibold text-foreground">Quick Actions</h3>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Button variant="outline" className="justify-start h-auto py-3" onClick={() => toast.info("Top-up coming soon")}>
                    <Plus className="h-4 w-4 mr-2" /> Top up wallet
                  </Button>
                  <Button variant="outline" className="justify-start h-auto py-3" onClick={() => toast.info("Withdraw coming soon")}>
                    <ArrowDownToLine className="h-4 w-4 mr-2" /> Withdraw rewards
                  </Button>
                  <Button variant="outline" className="justify-start h-auto py-3" onClick={() => navigate("/profile?tab=purchases")}>
                    <ShoppingBag className="h-4 w-4 mr-2" /> View purchase history
                  </Button>
                  <Button variant="outline" className="justify-start h-auto py-3" onClick={() => navigate("/profile?tab=coupons")}>
                    <Ticket className="h-4 w-4 mr-2" /> Browse coupons
                  </Button>
                </div>
              </Card>
            </TabsContent>

            {/* Coupons tab */}
            <TabsContent value="coupons" className="space-y-4">
              <Card className="p-6 bg-card border-border">
                <h3 className="text-base font-semibold text-foreground mb-4">Available Coupons & Rewards</h3>
                <div className="grid gap-3 md:grid-cols-2">
                  {availableCoupons.map((c) => (
                    <Card key={c.code} className="p-4 border-dashed border-2 border-primary/30 bg-primary/5">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-xs text-muted-foreground">Discount</p>
                          <p className="text-lg font-bold text-foreground">{c.discount}</p>
                        </div>
                        <Badge variant="outline" className="bg-background font-mono">{c.code}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-2">{c.description}</p>
                      <p className="text-[11px] text-muted-foreground mt-2 flex items-center gap-1">
                        <Clock className="h-3 w-3" /> Expires {new Date(c.expiresAt).toLocaleDateString()}
                      </p>
                    </Card>
                  ))}
                </div>
              </Card>
            </TabsContent>

            {/* Purchases tab */}
            <TabsContent value="purchases">
              <Card className="p-6 bg-card border-border">
                <h3 className="text-base font-semibold text-foreground mb-4">Purchase History</h3>
                {purchases.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <ShoppingBag className="h-10 w-10 mx-auto mb-2 opacity-40" />
                    <p className="text-sm">No purchases yet</p>
                    <Button variant="link" onClick={() => navigate("/courses")}>Browse courses</Button>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {purchases.map((p) => (
                      <div key={p.id} className="flex items-center justify-between py-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">
                            {p.courses?.title || "Course"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(p.created_at).toLocaleDateString()} • {p.payment_method}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold text-foreground">${Number(p.amount).toFixed(2)}</p>
                          <Badge
                            variant="secondary"
                            className={
                              p.status === "completed"
                                ? "bg-emerald-500/10 text-emerald-600 border-0"
                                : "bg-amber-500/10 text-amber-600 border-0"
                            }
                          >
                            {p.status === "completed" && <CheckCircle2 className="h-3 w-3 mr-1" />}
                            {p.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </TabsContent>

            {/* Achievements tab */}
            <TabsContent value="achievements">
              <Card className="p-6 bg-card border-border">
                <h3 className="text-base font-semibold text-foreground mb-4">Achievements</h3>
                <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                  <AchievementBadge icon={Trophy} label="First Certificate" earned={certCount > 0} />
                  <AchievementBadge icon={Sparkles} label={`${xp} XP Earned`} earned={xp > 0} />
                  <AchievementBadge icon={CheckCircle2} label="Course Completer" earned={certCount > 0} />
                </div>
              </Card>
            </TabsContent>

            {/* Career tab */}
            <TabsContent value="career">
              <Card className="p-6 bg-card border-border">
                <h3 className="text-base font-semibold text-foreground mb-2">Career Tools</h3>
                <p className="text-sm text-muted-foreground mb-4">Build your career-ready profile.</p>
                <div className="grid gap-3 md:grid-cols-2">
                  <Card className="p-4 bg-muted/30">
                    <Briefcase className="h-5 w-5 text-orange-500 mb-2" />
                    <p className="text-sm font-semibold text-foreground">Career Ready Plan</p>
                    <p className="text-xs text-muted-foreground mt-1">A personalized roadmap to your dream job.</p>
                    <Button size="sm" variant="outline" className="mt-3" onClick={() => toast.info("Coming soon")}>Get started</Button>
                  </Card>
                  <Card className="p-4 bg-muted/30">
                    <FileText className="h-5 w-5 text-emerald-500 mb-2" />
                    <p className="text-sm font-semibold text-foreground">Create Resume</p>
                    <p className="text-xs text-muted-foreground mt-1">Generate a resume from your learning history.</p>
                    <Button size="sm" variant="outline" className="mt-3" onClick={() => toast.info("Coming soon")}>Build resume</Button>
                  </Card>
                </div>
              </Card>
            </TabsContent>

            {/* Settings tab */}
            <TabsContent value="settings">
              <Card className="p-6 space-y-4 bg-card border-border">
                <h3 className="text-base font-semibold text-foreground">Account Settings</h3>
                <SettingRow icon={Bell} title="Notifications" description="Manage email & push notifications"
                  onClick={() => toast.info("Notification settings coming soon")} />
                <Separator />
                <SettingRow icon={Globe} title="Language" description="Change interface language"
                  onClick={() => toast.info("Language switching coming soon")} />
                <Separator />
                <SettingRow icon={Settings} title="Password & Security" description="Update your password"
                  onClick={() => navigate("/forgot-password")} />
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

const AchievementBadge = ({ icon: Icon, label, earned }: { icon: any; label: string; earned: boolean }) => (
  <div className={`flex flex-col items-center text-center p-4 rounded-lg border ${earned ? "border-amber-500/30 bg-amber-500/5" : "border-border bg-muted/30 opacity-50"}`}>
    <div className={`flex h-12 w-12 items-center justify-center rounded-full ${earned ? "bg-amber-500/20" : "bg-muted"}`}>
      <Icon className={`h-6 w-6 ${earned ? "text-amber-500" : "text-muted-foreground"}`} />
    </div>
    <p className="text-xs font-medium text-foreground mt-2">{label}</p>
    <p className="text-[10px] text-muted-foreground">{earned ? "Earned" : "Locked"}</p>
  </div>
);

const SettingRow = ({ icon: Icon, title, description, onClick }: { icon: any; title: string; description: string; onClick: () => void }) => (
  <button onClick={onClick} className="w-full flex items-center justify-between text-left hover:opacity-80 transition-opacity">
    <div className="flex items-center gap-3">
      <Icon className="h-4 w-4 text-muted-foreground" />
      <div>
        <p className="text-sm font-medium text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
    </div>
    <span className="text-xs text-muted-foreground">›</span>
  </button>
);

export default StudentProfile;
