import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useTenant } from "@/contexts/TenantContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { requireAuth, mapSupabaseError } from "@/lib/authz";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectSeparator } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import RichTextEditor from "@/components/instructor/RichTextEditor";
import {
  BookOpen, Save, ArrowLeft, Plus, X, Image, Target, Award, PlusCircle, Send,
} from "@/components/icons";

const DEFAULT_CATEGORIES = [
  "Web Development", "Mobile Development", "Data Science", "Machine Learning",
  "Business", "Design", "Marketing", "Photography", "Music", "Health & Fitness",
];

const ADD_NEW_SENTINEL = "__add_new_category__";

const levels = ["Beginner", "Intermediate", "Advanced"];
const languages = ["English", "Swahili", "French", "Spanish", "Arabic"];

const InstructorCreateCourse = () => {
  const { user, userRole } = useAuth();
  const { tenant } = useTenant();
  const navigate = useNavigate();
  const location = useLocation();
  const basePath = location.pathname.startsWith("/admin") ? "/admin" : "/instructor";
  const isAdmin = userRole === "super_admin";
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: "",
    subtitle: "",
    shortDescription: "",
    description: "",
    category: "",
    level: "Beginner",
    language: "English",
    price: 0,
  });

  const [learningOutcomes, setLearningOutcomes] = useState<string[]>([""]);
  const [skills, setSkills] = useState<string[]>([""]);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string>("");

  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [addCatOpen, setAddCatOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");

  const updateField = (key: string, value: string | number) =>
    setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    let active = true;
    (async () => {
      const { data } = await supabase.from("courses").select("category");
      if (!active || !data) return;
      const fromDb = data.map((r: any) => r.category).filter(Boolean) as string[];
      const merged = Array.from(new Set([...DEFAULT_CATEGORIES, ...fromDb])).sort((a, b) => a.localeCompare(b));
      setCategories(merged);
    })();
    return () => { active = false; };
  }, []);

  const handleCategoryChange = (v: string) => {
    if (v === ADD_NEW_SENTINEL) {
      setNewCatName("");
      setAddCatOpen(true);
      return;
    }
    updateField("category", v);
  };

  const confirmAddCategory = () => {
    const name = newCatName.trim();
    if (!name) {
      toast({ title: "Category name required", variant: "destructive" });
      return;
    }
    const exists = categories.find((c) => c.toLowerCase() === name.toLowerCase());
    const finalName = exists ?? name;
    if (!exists) setCategories((prev) => Array.from(new Set([...prev, finalName])).sort((a, b) => a.localeCompare(b)));
    updateField("category", finalName);
    setAddCatOpen(false);
    setNewCatName("");
    toast({ title: exists ? "Category selected" : "Category added", description: finalName });
  };


  const handleThumbnail = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setThumbnailFile(file);
    setThumbnailPreview(URL.createObjectURL(file));
  };

  const addListItem = (setter: React.Dispatch<React.SetStateAction<string[]>>) =>
    setter((prev) => [...prev, ""]);

  const updateListItem = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    index: number,
    value: string
  ) => setter((prev) => prev.map((item, i) => (i === index ? value : item)));

  const removeListItem = (
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    index: number
  ) => setter((prev) => prev.filter((_, i) => i !== index));

  const handleSubmit = async (publish: boolean) => {
    if (!form.title || !form.category) {
      toast({ title: "Missing fields", description: "Title and Category are required.", variant: "destructive" });
      return;
    }

    // Instructors cannot publish, coerce to draft/under_review
    const effectivePublish = isAdmin ? publish : false;
    const submitForReview = !isAdmin && publish;

    setSaving(true);
    try {
      const ctx = await requireAuth();
      // eslint-disable-next-line no-console
      console.debug("[create course] ctx", { userId: ctx.userId, role: ctx.role, publish: effectivePublish, submitForReview });

      let thumbnailUrl: string | null = null;
      if (thumbnailFile) {
        const ext = thumbnailFile.name.split(".").pop();
        const path = `thumbnails/${ctx.userId}/${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("course-thumbnails")
          .upload(path, thumbnailFile);
        if (uploadError) throw uploadError;
        const { data: urlData } = supabase.storage.from("course-thumbnails").getPublicUrl(path);
        thumbnailUrl = urlData.publicUrl;
      }

      const fullDescription = [
        form.description,
        learningOutcomes.filter(Boolean).length
          ? `\n<h3>What You'll Learn</h3><ul>${learningOutcomes.filter(Boolean).map((o) => `<li>${o}</li>`).join("")}</ul>`
          : "",
        skills.filter(Boolean).length
          ? `\n<h3>Skills Gained</h3><ul>${skills.filter(Boolean).map((s) => `<li>${s}</li>`).join("")}</ul>`
          : "",
      ].join("");

      const status = effectivePublish ? "published" : submitForReview ? "under_review" : "draft";

      const { data, error } = await supabase
        .from("courses")
        .insert({
          title: form.title,
          subtitle: form.subtitle || null,
          short_description: form.shortDescription || null,
          description: fullDescription || form.shortDescription,
          category: form.category,
          level: form.level,
          language: form.language,
          price: isAdmin ? form.price : 0,
          instructor_id: ctx.userId,
          created_by: ctx.userId,
          is_published: effectivePublish,
          status,
          thumbnail_url: thumbnailUrl,
          learning_outcomes: learningOutcomes.filter(Boolean),
          tags: skills.filter(Boolean),
          ...(tenant?.id ? { tenant_id: tenant.id } : {}),
        })
        .select("id")
        .single();

      if (error) throw error;

      const successTitle = effectivePublish
        ? "Course Published!"
        : submitForReview
          ? "Submitted for Review"
          : "Draft Saved";
      toast({ title: successTitle, description: "Your course has been created." });
      navigate(`${basePath}/course/${data.id}/curriculum`);
    } catch (err) {
      toast({ title: "Error", description: mapSupabaseError(err, "create the course"), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">Create New Course</h1>
          <p className="text-sm text-muted-foreground">Fill in the details to create your course</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => handleSubmit(false)} disabled={saving}>
            <Save className="mr-1 h-4 w-4" /> Save Draft
          </Button>
          {isAdmin ? (
            <Button onClick={() => handleSubmit(true)} disabled={saving}>
              <BookOpen className="mr-1 h-4 w-4" /> Publish
            </Button>
          ) : (
            <Button onClick={() => handleSubmit(true)} disabled={saving}>
              <Send className="mr-1 h-4 w-4" /> Submit for Review
            </Button>
          )}
        </div>
      </div>

      {/* Basic Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-primary" /> Basic Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label>Course Title *</Label>
              <Input placeholder="e.g. Complete Web Development Bootcamp" value={form.title}
                onChange={(e) => updateField("title", e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <Label>Subtitle</Label>
              <Input placeholder="A brief subtitle for your course" value={form.subtitle}
                onChange={(e) => updateField("subtitle", e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <Label>Short Description</Label>
              <Textarea placeholder="Write a short summary (max 200 chars)" maxLength={200}
                value={form.shortDescription} onChange={(e) => updateField("shortDescription", e.target.value)} />
            </div>
          </div>
          <div>
            <Label>Full Description</Label>
            <RichTextEditor content={form.description} onChange={(html) => updateField("description", html)}
              placeholder="Write a detailed course description..." />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label>Category *</Label>
              <Select value={form.category} onValueChange={handleCategoryChange}>
                <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  <SelectSeparator />
                  <SelectItem value={ADD_NEW_SENTINEL} className="text-primary font-medium">
                    <span className="inline-flex items-center gap-2">
                      <PlusCircle className="h-4 w-4" /> Add new category…
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Level</Label>
              <Select value={form.level} onValueChange={(v) => updateField("level", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {levels.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Language</Label>
              <Select value={form.language} onValueChange={(v) => updateField("language", v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {languages.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          {isAdmin && (
            <div className="max-w-xs">
              <Label>Price (KES)</Label>
              <Input type="number" min={0} value={form.price}
                onChange={(e) => updateField("price", Number(e.target.value))} />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Thumbnail */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Image className="h-4 w-4 text-primary" /> Course Thumbnail
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-start gap-6">
            <div className="flex h-40 w-64 shrink-0 items-center justify-center rounded-lg border-2 border-dashed border-border bg-muted/30 overflow-hidden">
              {thumbnailPreview ? (
                <img src={thumbnailPreview} alt="Thumbnail" className="h-full w-full object-cover" />
              ) : (
                <div className="text-center text-muted-foreground">
                  <Image className="mx-auto h-8 w-8 mb-1" />
                  <p className="text-xs">No image selected</p>
                </div>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="thumb-upload" className="cursor-pointer">
                <div className="inline-flex items-center gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm hover:bg-muted">
                  <Plus className="h-4 w-4" /> Upload Image
                </div>
              </Label>
              <input id="thumb-upload" type="file" accept="image/*" className="hidden" onChange={handleThumbnail} />
              <p className="text-xs text-muted-foreground">Recommended: 1280×720px, JPG or PNG</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Learning Outcomes */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Target className="h-4 w-4 text-primary" /> Learning Outcomes
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">What will students learn from this course?</p>
          {learningOutcomes.map((item, i) => (
            <div key={i} className="flex items-center gap-2">
              <Badge variant="secondary" className="shrink-0">{i + 1}</Badge>
              <Input placeholder="e.g. Build responsive websites with HTML/CSS"
                value={item} onChange={(e) => updateListItem(setLearningOutcomes, i, e.target.value)} />
              {learningOutcomes.length > 1 && (
                <Button type="button" variant="ghost" size="icon" className="shrink-0 h-8 w-8"
                  onClick={() => removeListItem(setLearningOutcomes, i)}>
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => addListItem(setLearningOutcomes)}>
            <Plus className="mr-1 h-3 w-3" /> Add Outcome
          </Button>
        </CardContent>
      </Card>

      {/* Skills */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Award className="h-4 w-4 text-primary" /> Skills Gained
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {skills.map((item, i) => (
            <div key={i} className="flex items-center gap-2">
              <Badge variant="secondary" className="shrink-0">{i + 1}</Badge>
              <Input placeholder="e.g. JavaScript, React, Node.js"
                value={item} onChange={(e) => updateListItem(setSkills, i, e.target.value)} />
              {skills.length > 1 && (
                <Button type="button" variant="ghost" size="icon" className="shrink-0 h-8 w-8"
                  onClick={() => removeListItem(setSkills, i)}>
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={() => addListItem(setSkills)}>
            <Plus className="mr-1 h-3 w-3" /> Add Skill
          </Button>
        </CardContent>
      </Card>

      {/* Add new category dialog */}
      <Dialog open={addCatOpen} onOpenChange={setAddCatOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add new category</DialogTitle>
            <DialogDescription>
              Create a new course category. It will be saved with this course and become available for future courses too.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="new-cat">Category name</Label>
            <Input
              id="new-cat"
              autoFocus
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); confirmAddCategory(); } }}
              placeholder="e.g. Cybersecurity"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddCatOpen(false)}>Cancel</Button>
            <Button onClick={confirmAddCategory}>
              <PlusCircle className="mr-1 h-4 w-4" /> Add category
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default InstructorCreateCourse;
