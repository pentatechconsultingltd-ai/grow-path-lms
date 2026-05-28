import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { logAudit } from "@/lib/auditLog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2 } from "@/components/icons";
import { useToast } from "@/hooks/use-toast";
import { AudienceKey } from "@/data/businessPlans";

interface Plan {
  id: string;
  audience: AudienceKey;
  name: string;
  price_label: string;
  price_suffix: string | null;
  cta_label: string;
  cta_to: string;
  features: string[];
  is_recommended: boolean;
  sort_order: number;
  is_active: boolean;
}

const AUDIENCES: { key: AudienceKey; label: string }[] = [
  { key: "institutions", label: "Institutions" },
  { key: "ngos", label: "NGOs" },
  { key: "corporates", label: "Corporates" },
  { key: "individuals", label: "Individuals" },
];

const emptyForm = (audience: AudienceKey): Omit<Plan, "id"> => ({
  audience,
  name: "",
  price_label: "",
  price_suffix: "/mo",
  cta_label: "Get started",
  cta_to: "/signup",
  features: [],
  is_recommended: false,
  sort_order: 1,
  is_active: true,
});

const AdminPlans = () => {
  const { toast } = useToast();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<AudienceKey>("institutions");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Plan | null>(null);
  const [form, setForm] = useState<Omit<Plan, "id">>(emptyForm("institutions"));
  const [featuresText, setFeaturesText] = useState("");

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("business_plans")
      .select("*")
      .order("audience")
      .order("sort_order");
    if (error) {
      toast({ title: "Failed to load plans", description: error.message, variant: "destructive" });
    } else {
      setPlans((data as Plan[]) ?? []);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    const f = emptyForm(active);
    setForm(f);
    setFeaturesText("");
    setDialogOpen(true);
  };

  const openEdit = (p: Plan) => {
    setEditing(p);
    setForm({
      audience: p.audience,
      name: p.name,
      price_label: p.price_label,
      price_suffix: p.price_suffix,
      cta_label: p.cta_label,
      cta_to: p.cta_to,
      features: p.features,
      is_recommended: p.is_recommended,
      sort_order: p.sort_order,
      is_active: p.is_active,
    });
    setFeaturesText((p.features ?? []).join("\n"));
    setDialogOpen(true);
  };

  const save = async () => {
    const features = featuresText.split("\n").map((s) => s.trim()).filter(Boolean);
    const payload = { ...form, features };
    if (!payload.name || !payload.price_label) {
      toast({ title: "Name and price are required", variant: "destructive" });
      return;
    }
    if (editing) {
      const { error } = await supabase.from("business_plans").update(payload).eq("id", editing.id);
      if (error) return toast({ title: "Update failed", description: error.message, variant: "destructive" });
      logAudit("plan.changed", { targetType: "plan", targetId: editing.id, targetLabel: payload.name, metadata: { action: "updated" } });
      toast({ title: "Plan updated" });
    } else {
      const { error } = await supabase.from("business_plans").insert(payload);
      if (error) return toast({ title: "Create failed", description: error.message, variant: "destructive" });
      logAudit("plan.changed", { targetType: "plan", targetLabel: payload.name, metadata: { action: "created" } });
      toast({ title: "Plan created" });
    }
    setDialogOpen(false);
    load();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("business_plans").delete().eq("id", id);
    if (error) return toast({ title: "Delete failed", description: error.message, variant: "destructive" });
    toast({ title: "Plan deleted" });
    load();
  };

  const toggleActive = async (p: Plan) => {
    const { error } = await supabase.from("business_plans").update({ is_active: !p.is_active }).eq("id", p.id);
    if (error) return toast({ title: "Update failed", description: error.message, variant: "destructive" });
    load();
  };

  return (
    <div className="container py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Business Plans</h1>
          <p className="text-sm text-muted-foreground">Manage homepage pricing plans for each audience.</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" /> Add plan
        </Button>
      </div>

      <Tabs value={active} onValueChange={(v) => setActive(v as AudienceKey)}>
        <TabsList>
          {AUDIENCES.map((a) => (
            <TabsTrigger key={a.key} value={a.key}>{a.label}</TabsTrigger>
          ))}
        </TabsList>

        {AUDIENCES.map((a) => {
          const rows = plans.filter((p) => p.audience === a.key);
          return (
            <TabsContent key={a.key} value={a.key} className="mt-4">
              <Card>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Order</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>CTA</TableHead>
                      <TableHead>Recommended</TableHead>
                      <TableHead>Active</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading && (
                      <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">Loading…</TableCell></TableRow>
                    )}
                    {!loading && rows.length === 0 && (
                      <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">No plans yet</TableCell></TableRow>
                    )}
                    {rows.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell>{p.sort_order}</TableCell>
                        <TableCell className="font-medium">{p.name}</TableCell>
                        <TableCell>{p.price_label}{p.price_suffix ?? ""}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">{p.cta_label} → {p.cta_to}</TableCell>
                        <TableCell>{p.is_recommended && <Badge>Recommended</Badge>}</TableCell>
                        <TableCell>
                          <Switch checked={p.is_active} onCheckedChange={() => toggleActive(p)} />
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="icon" onClick={() => openEdit(p)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete plan?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This will permanently remove "{p.name}" from the {a.label} tab.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => remove(p.id)}>Delete</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </TabsContent>
          );
        })}
      </Tabs>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit plan" : "Add plan"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Audience</Label>
                <select
                  className="mt-1 w-full rounded-md border bg-background px-3 py-2 text-sm"
                  value={form.audience}
                  onChange={(e) => setForm({ ...form, audience: e.target.value as AudienceKey })}
                >
                  {AUDIENCES.map((a) => (
                    <option key={a.key} value={a.key}>{a.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label>Sort order</Label>
                <Input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} />
              </div>
            </div>
            <div>
              <Label>Plan name</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Growth" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Price label</Label>
                <Input value={form.price_label} onChange={(e) => setForm({ ...form, price_label: e.target.value })} placeholder="KES 8,500" />
              </div>
              <div>
                <Label>Price suffix</Label>
                <Input value={form.price_suffix ?? ""} onChange={(e) => setForm({ ...form, price_suffix: e.target.value || null })} placeholder="/mo" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>CTA label</Label>
                <Input value={form.cta_label} onChange={(e) => setForm({ ...form, cta_label: e.target.value })} />
              </div>
              <div>
                <Label>CTA target</Label>
                <Input value={form.cta_to} onChange={(e) => setForm({ ...form, cta_to: e.target.value })} placeholder="/signup" />
              </div>
            </div>
            <div>
              <Label>Features (one per line)</Label>
              <Textarea
                rows={5}
                value={featuresText}
                onChange={(e) => setFeaturesText(e.target.value)}
                placeholder={"Up to 500 learners\nCustom branding"}
              />
            </div>
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2">
                <Switch checked={form.is_recommended} onCheckedChange={(v) => setForm({ ...form, is_recommended: v })} />
                <span className="text-sm">Recommended</span>
              </label>
              <label className="flex items-center gap-2">
                <Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} />
                <span className="text-sm">Active</span>
              </label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={save}>{editing ? "Save" : "Create"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminPlans;
