import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { logAudit } from "@/lib/auditLog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, ExternalLink, Upload, X } from "@/components/icons";
import { useToast } from "@/hooks/use-toast";
import { Link } from "react-router-dom";

interface NewsPost {
  id: string;
  tag: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string | null;
  cover_image_url: string | null;
  sort_order: number;
  is_published: boolean;
  published_at: string;
}

const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 80);

const emptyForm = (): Omit<NewsPost, "id" | "published_at"> => ({
  tag: "NEWS",
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  cover_image_url: "",
  sort_order: 1,
  is_published: true,
});

const AdminNews = () => {
  const { toast } = useToast();
  const [posts, setPosts] = useState<NewsPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<NewsPost | null>(null);
  const [form, setForm] = useState(emptyForm());
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("news_posts")
      .select("*")
      .order("sort_order");
    if (error) toast({ title: "Failed to load news", description: error.message, variant: "destructive" });
    else setPosts((data as NewsPost[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setDialogOpen(true);
  };

  const openEdit = (p: NewsPost) => {
    setEditing(p);
    setForm({
      tag: p.tag,
      title: p.title,
      slug: p.slug,
      excerpt: p.excerpt ?? "",
      content: p.content ?? "",
      cover_image_url: p.cover_image_url ?? "",
      sort_order: p.sort_order,
      is_published: p.is_published,
    });
    setDialogOpen(true);
  };

  const save = async () => {
    if (!form.title) {
      toast({ title: "Title is required", variant: "destructive" });
      return;
    }
    const payload = {
      ...form,
      slug: form.slug?.trim() || slugify(form.title),
      excerpt: form.excerpt || null,
      content: form.content || null,
      cover_image_url: form.cover_image_url || null,
    };
    if (editing) {
      const { error } = await supabase.from("news_posts").update(payload).eq("id", editing.id);
      if (error) return toast({ title: "Update failed", description: error.message, variant: "destructive" });
      if (payload.is_published && !editing.is_published) {
        logAudit("announcement.sent", { targetType: "news_post", targetId: editing.id, targetLabel: payload.title });
      }
      toast({ title: "News post updated" });
    } else {
      const { error } = await supabase.from("news_posts").insert(payload);
      if (error) return toast({ title: "Create failed", description: error.message, variant: "destructive" });
      if (payload.is_published) {
        logAudit("announcement.sent", { targetType: "news_post", targetLabel: payload.title });
      }
      toast({ title: "News post created" });
    }
    setDialogOpen(false);
    load();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("news_posts").delete().eq("id", id);
    if (error) return toast({ title: "Delete failed", description: error.message, variant: "destructive" });
    toast({ title: "News post deleted" });
    load();
  };

  const togglePublished = async (p: NewsPost) => {
    const { error } = await supabase
      .from("news_posts")
      .update({ is_published: !p.is_published })
      .eq("id", p.id);
    if (error) return toast({ title: "Update failed", description: error.message, variant: "destructive" });
    if (!p.is_published) {
      logAudit("announcement.sent", { targetType: "news_post", targetId: p.id, targetLabel: p.title });
    }
    load();
  };

  return (
    <div className="container py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">News & Resources</h1>
          <p className="text-sm text-muted-foreground">Manage homepage Latest News &amp; Resources posts.</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="mr-2 h-4 w-4" /> Add post
        </Button>
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order</TableHead>
              <TableHead>Tag</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Published</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && (
              <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">Loading…</TableCell></TableRow>
            )}
            {!loading && posts.length === 0 && (
              <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">No posts yet</TableCell></TableRow>
            )}
            {posts.map((p) => (
              <TableRow key={p.id}>
                <TableCell>{p.sort_order}</TableCell>
                <TableCell><Badge variant="secondary">{p.tag}</Badge></TableCell>
                <TableCell className="font-medium">{p.title}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{p.slug}</TableCell>
                <TableCell>
                  <Switch checked={p.is_published} onCheckedChange={() => togglePublished(p)} />
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" asChild>
                    <Link to={`/news/${p.slug}`} target="_blank" aria-label="View">
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                  </Button>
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
                        <AlertDialogTitle>Delete post?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will permanently remove "{p.title}".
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit post" : "Add post"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label>Tag</Label>
                <Input value={form.tag} onChange={(e) => setForm({ ...form, tag: e.target.value.toUpperCase() })} placeholder="PRESS" />
              </div>
              <div className="col-span-2">
                <Label>Sort order</Label>
                <Input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} />
              </div>
            </div>
            <div>
              <Label>Title</Label>
              <Input
                value={form.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setForm((f) => ({
                    ...f,
                    title,
                    slug: !editing && (!f.slug || f.slug === slugify(f.title)) ? slugify(title) : f.slug,
                  }));
                }}
              />
            </div>
            <div>
              <Label>Slug</Label>
              <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="my-post-slug" />
            </div>
            <div>
              <Label>Cover image</Label>
              {form.cover_image_url ? (
                <div className="mt-2 flex items-start gap-3">
                  <img src={form.cover_image_url} alt="Cover preview" className="h-24 w-40 rounded border object-cover" />
                  <Button type="button" variant="outline" size="sm" onClick={() => setForm({ ...form, cover_image_url: "" })}>
                    <X className="mr-1 h-3 w-3" /> Remove
                  </Button>
                </div>
              ) : (
                <label className={`mt-2 flex cursor-pointer items-center gap-2 rounded-md border border-dashed bg-muted/30 px-4 py-3 text-sm text-muted-foreground hover:bg-muted/50 ${uploading ? "opacity-60 pointer-events-none" : ""}`}>
                  <Upload className="h-4 w-4" />
                  <span>{uploading ? "Uploading…" : "Click to upload an image"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setUploading(true);
                      const ext = file.name.split(".").pop() || "jpg";
                      const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
                      const { error } = await supabase.storage.from("news-images").upload(path, file, { upsert: false });
                      if (error) {
                        toast({ title: "Upload failed", description: error.message, variant: "destructive" });
                      } else {
                        const { data: pub } = supabase.storage.from("news-images").getPublicUrl(path);
                        setForm((f) => ({ ...f, cover_image_url: pub.publicUrl }));
                      }
                      setUploading(false);
                      e.target.value = "";
                    }}
                  />
                </label>
              )}
              <Input
                className="mt-2"
                value={form.cover_image_url ?? ""}
                onChange={(e) => setForm({ ...form, cover_image_url: e.target.value })}
                placeholder="…or paste an image URL"
              />
            </div>
            <div>
              <Label>Excerpt</Label>
              <Textarea rows={2} value={form.excerpt ?? ""} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} />
            </div>
            <div>
              <Label>Content (paragraphs separated by blank lines)</Label>
              <Textarea rows={10} value={form.content ?? ""} onChange={(e) => setForm({ ...form, content: e.target.value })} />
            </div>
            <label className="flex items-center gap-2">
              <Switch checked={form.is_published} onCheckedChange={(v) => setForm({ ...form, is_published: v })} />
              <span className="text-sm">Published</span>
            </label>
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

export default AdminNews;
