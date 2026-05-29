import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Megaphone, Plus, Send, Trash2, Clock } from "@/components/icons";
import { toast } from "sonner";
import { logAudit } from "@/lib/auditLog";

type AudienceType = "all" | "tenant" | "role";
type AppRole = "student" | "instructor" | "tenant_admin" | "super_admin" | "consultant";

interface Announcement {
  id: string;
  title: string;
  message: string;
  audience_type: AudienceType;
  target_tenant_id: string | null;
  target_role: AppRole | null;
  recipient_count: number;
  created_at: string;
}

interface TenantOpt { id: string; name: string; slug: string }

const ROLE_OPTIONS: AppRole[] = ["student", "instructor", "tenant_admin", "super_admin", "consultant"];

const AdminAnnouncements = () => {
  const [items, setItems] = useState<Announcement[]>([]);
  const [tenants, setTenants] = useState<TenantOpt[]>([]);
  const [tenantMap, setTenantMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [audience, setAudience] = useState<AudienceType>("all");
  const [tenantId, setTenantId] = useState<string>("");
  const [role, setRole] = useState<AppRole>("student");

  const load = async () => {
    setLoading(true);
    const [{ data: anns }, { data: ts }] = await Promise.all([
      supabase.from("announcements").select("*").order("created_at", { ascending: false }),
      supabase.from("tenants").select("id, name, slug").order("name"),
    ]);
    setItems((anns as Announcement[]) || []);
    const tArr = (ts as TenantOpt[]) || [];
    setTenants(tArr);
    setTenantMap(Object.fromEntries(tArr.map((t) => [t.id, t.name])));
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const reset = () => {
    setTitle(""); setMessage(""); setAudience("all"); setTenantId(""); setRole("student");
  };

  const handleSend = async () => {
    if (!title.trim() || !message.trim()) {
      toast.error("Title and message are required");
      return;
    }
    if (audience === "tenant" && !tenantId) {
      toast.error("Select a tenant");
      return;
    }
    setSending(true);
    const { data, error } = await supabase.rpc("send_announcement", {
      _title: title.trim(),
      _message: message.trim(),
      _audience_type: audience,
      _target_tenant_id: audience === "tenant" ? tenantId : null,
      _target_role: audience === "role" ? role : null,
    } as never);
    setSending(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Announcement sent");
    await logAudit("announcement.sent", {
      targetType: "announcement",
      targetId: data as unknown as string,
      targetLabel: title.trim(),
      metadata: { audience_type: audience, target_tenant_id: tenantId || null, target_role: audience === "role" ? role : null },
    });
    setOpen(false);
    reset();
    load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this announcement record? (Already-delivered notifications stay.)")) return;
    const { error } = await supabase.from("announcements").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Deleted");
    setItems((prev) => prev.filter((x) => x.id !== id));
  };

  const audienceLabel = (a: Announcement) => {
    if (a.audience_type === "all") return { label: "All users", className: "bg-emerald-500/10 text-emerald-600 border-emerald-500/30" };
    if (a.audience_type === "tenant") return {
      label: `By tenant — ${tenantMap[a.target_tenant_id ?? ""] || "Unknown"}`,
      className: "bg-amber-500/10 text-amber-600 border-amber-500/30",
    };
    return { label: `By role — ${a.target_role}`, className: "bg-blue-500/10 text-blue-600 border-blue-500/30" };
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold text-foreground">
              <Megaphone className="h-6 w-6 text-primary" /> Announcements
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Send messages to users, tenants, or roles
            </p>
          </div>
          <Button onClick={() => setOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" /> New announcement
          </Button>
        </div>

        <div className="mt-6 space-y-3">
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-10 text-center">
              <Megaphone className="mx-auto h-8 w-8 text-muted-foreground" />
              <p className="mt-2 text-sm font-medium text-foreground">No announcements yet</p>
              <p className="text-xs text-muted-foreground">Send your first message to users.</p>
            </div>
          ) : (
            items.map((a) => {
              const ab = audienceLabel(a);
              return (
                <div key={a.id} className="flex items-start justify-between gap-4 rounded-xl border border-border bg-background p-4">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-foreground">{a.title}</h3>
                    <p className="mt-0.5 text-sm text-muted-foreground">{a.message}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" />
                      <span>{new Date(a.created_at).toLocaleString("en-US", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
                      <Badge variant="outline" className={`rounded-full ${ab.className}`}>{ab.label}</Badge>
                      <span className="text-muted-foreground">· {a.recipient_count} recipients</span>
                    </div>
                  </div>
                  <Button variant="outline" size="icon" onClick={() => handleDelete(a.id)} aria-label="Delete">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              );
            })
          )}
        </div>
      </div>

      <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) reset(); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-primary" /> New announcement
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ann-title">Title</Label>
              <Input id="ann-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Scheduled maintenance on 30 May" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ann-message">Message</Label>
              <Textarea id="ann-message" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Write your message here…" rows={5} />
            </div>
            <div className="space-y-1.5">
              <Label>Audience</Label>
              <Select value={audience} onValueChange={(v) => setAudience(v as AudienceType)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All users</SelectItem>
                  <SelectItem value="tenant">By tenant</SelectItem>
                  <SelectItem value="role">By role</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {audience === "tenant" && (
              <div className="space-y-1.5">
                <Label>Tenant</Label>
                <Select value={tenantId} onValueChange={setTenantId}>
                  <SelectTrigger><SelectValue placeholder="Select tenant" /></SelectTrigger>
                  <SelectContent>
                    {tenants.map((t) => (
                      <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            {audience === "role" && (
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Select value={role} onValueChange={(v) => setRole(v as AppRole)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ROLE_OPTIONS.map((r) => (
                      <SelectItem key={r} value={r}>{r}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSend} disabled={sending} className="gap-2">
              <Send className="h-4 w-4" /> {sending ? "Sending…" : "Send"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminAnnouncements;
