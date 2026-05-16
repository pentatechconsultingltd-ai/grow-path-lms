import { useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useCorporate } from "../context";
import { toast } from "@/hooks/use-toast";
import { Upload } from "@/components/icons";

const DEFAULT_SECONDARY = "#1F2937";

export const WorkspaceSection = () => {
  const { tenant, refresh } = useCorporate();
  const [name, setName] = useState(tenant?.name ?? "");
  const [brand, setBrand] = useState(tenant?.brand_color ?? "#534AB7");
  const [secondary, setSecondary] = useState(tenant?.secondary_color ?? DEFAULT_SECONDARY);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!tenant) return null;
  const workspaceUrl = tenant.custom_domain || `${tenant.slug}.cloudproject.click`;

  const save = async () => {
    setSaving(true);
    const { error } = await supabase
      .from("tenants")
      .update({ name, brand_color: brand, secondary_color: secondary })
      .eq("id", tenant.id);
    setSaving(false);
    if (error) { toast({ title: "Failed", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Workspace updated" });
    refresh();
  };

  const uploadLogo = async (file: File) => {
    if (!file.type.startsWith("image/")) { toast({ title: "Pick an image file", variant: "destructive" }); return; }
    if (file.size > 2 * 1024 * 1024) { toast({ title: "Max 2 MB", variant: "destructive" }); return; }
    setUploading(true);
    const ext = (file.name.split(".").pop() || "png").toLowerCase();
    const path = `${tenant.id}/logo-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from("tenant-assets").upload(path, file, { upsert: true });
    if (upErr) { setUploading(false); toast({ title: "Upload failed", description: upErr.message, variant: "destructive" }); return; }
    const { data: signed } = await supabase.storage.from("tenant-assets").createSignedUrl(path, 60 * 60 * 24 * 365);
    const logoUrl = signed?.signedUrl;
    if (!logoUrl) { setUploading(false); toast({ title: "Could not sign URL", variant: "destructive" }); return; }
    const { error } = await supabase.from("tenants").update({ logo_url: logoUrl }).eq("id", tenant.id);
    setUploading(false);
    if (error) { toast({ title: "Failed", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Logo updated" });
    refresh();
  };

  return (
    <Card>
      <CardHeader><CardTitle>Workspace</CardTitle></CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="ws-name">Company name</Label>
            <Input id="ws-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Workspace URL</Label>
            <a
              href={`https://${workspaceUrl}`}
              target="_blank"
              rel="noreferrer"
              className="block truncate rounded-md border bg-muted/30 px-3 py-2 font-mono text-sm text-primary hover:underline"
            >
              {workspaceUrl}
            </a>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Logo</Label>
          <div className="flex items-center gap-4">
            {tenant.logo_url ? (
              <img src={tenant.logo_url} alt={tenant.name} className="h-14 w-14 rounded-lg border object-cover" />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-lg border bg-muted text-xs text-muted-foreground">No logo</div>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadLogo(f); e.target.value = ""; }}
            />
            <Button variant="outline" disabled={uploading} onClick={() => fileRef.current?.click()}>
              <Upload className="mr-2 h-4 w-4" />
              {uploading ? "Uploading…" : "Upload new logo"}
            </Button>
            <span className="text-xs text-muted-foreground">PNG or SVG, max 2 MB.</span>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="ws-brand">Primary brand color</Label>
            <div className="flex items-center gap-2">
              <input
                id="ws-brand"
                type="color"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="h-10 w-14 cursor-pointer rounded-md border"
              />
              <Input value={brand} onChange={(e) => setBrand(e.target.value)} className="font-mono" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ws-secondary">Secondary color</Label>
            <div className="flex items-center gap-2">
              <input
                id="ws-secondary"
                type="color"
                value={secondary || DEFAULT_SECONDARY}
                onChange={(e) => setSecondary(e.target.value)}
                className="h-10 w-14 cursor-pointer rounded-md border"
              />
              <Input value={secondary || ""} onChange={(e) => setSecondary(e.target.value)} className="font-mono" placeholder="#1F2937" />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t pt-4 text-sm">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Status</span>
            <Badge>{tenant.status}</Badge>
          </div>
          <Button onClick={save} disabled={saving}>{saving ? "Saving…" : "Save changes"}</Button>
        </div>
      </CardContent>
    </Card>
  );
};
