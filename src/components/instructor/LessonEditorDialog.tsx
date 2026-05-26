import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { mapSupabaseError } from "@/lib/authz";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Card } from "@/components/ui/card";
import RichTextEditor from "@/components/instructor/RichTextEditor";
import {
  Save, Plus, Trash2, Upload, Link2, FileText, ExternalLink, MessageSquare, Trophy, BookOpen,
} from "@/components/icons";

export interface LessonEditorLesson {
  id: string;
  title: string;
  lesson_type: string;
  content: string | null;
  video_url: string | null;
  file_url: string | null;
  duration_minutes: number | null;
  position: number;
  module_id: string;
  discussion_enabled?: boolean;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  moduleId: string;
  lesson: LessonEditorLesson | null; // null = creating new
  positionFallback: number;
  onSaved: () => void;
}

interface LessonResource {
  id: string;
  title: string;
  file_url: string | null;
  external_url: string | null;
  kind: string;
  position: number;
}

interface QuizQuestion {
  id: string;
  question_text: string;
  options: string[];
  correct_answer_index: number;
  question_type: string;
  explanation: string | null;
  position: number;
}

const LessonEditorDialog = ({ open, onOpenChange, moduleId, lesson, positionFallback, onSaved }: Props) => {
  const { user } = useAuth();
  const [tab, setTab] = useState("content");
  const [savedLessonId, setSavedLessonId] = useState<string | null>(lesson?.id ?? null);
  const [saving, setSaving] = useState(false);

  // Content form
  const [form, setForm] = useState({
    title: lesson?.title ?? "",
    lesson_type: lesson?.lesson_type ?? "video",
    content: lesson?.content ?? "",
    video_url: lesson?.video_url ?? "",
    duration_minutes: lesson?.duration_minutes ?? 0,
    discussion_enabled: lesson?.discussion_enabled ?? true,
  });
  const [file, setFile] = useState<File | null>(null);

  // Reset state when opening a different lesson
  useEffect(() => {
    if (!open) return;
    setSavedLessonId(lesson?.id ?? null);
    setForm({
      title: lesson?.title ?? "",
      lesson_type: lesson?.lesson_type ?? "video",
      content: lesson?.content ?? "",
      video_url: lesson?.video_url ?? "",
      duration_minutes: lesson?.duration_minutes ?? 0,
      discussion_enabled: lesson?.discussion_enabled ?? true,
    });
    setFile(null);
    setTab("content");
  }, [open, lesson]);

  const saveContent = async (): Promise<string | null> => {
    if (!form.title) {
      toast({ title: "Title required", variant: "destructive" });
      return null;
    }
    setSaving(true);
    try {
      let fileUrl: string | null = lesson?.file_url ?? null;
      if (file && user) {
        const ext = file.name.split(".").pop();
        const path = `lessons/${user.id}/${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("course-content").upload(path, file);
        if (upErr) throw upErr;
        const { data } = supabase.storage.from("course-content").getPublicUrl(path);
        fileUrl = data.publicUrl;
      }

      const payload = {
        module_id: moduleId,
        title: form.title,
        lesson_type: form.lesson_type,
        content: form.content || null,
        video_url: form.video_url || null,
        file_url: fileUrl,
        duration_minutes: form.duration_minutes || null,
        discussion_enabled: form.discussion_enabled,
        position: savedLessonId ? (lesson?.position ?? positionFallback) : positionFallback,
      };

      if (savedLessonId) {
        const { error } = await supabase.from("lessons").update(payload).eq("id", savedLessonId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("lessons").insert(payload).select("id").single();
        if (error) throw error;
        setSavedLessonId(data.id);
      }
      toast({ title: "Lesson saved" });
      onSaved();
      return savedLessonId ?? null;
    } catch (err) {
      toast({ title: "Error", description: mapSupabaseError(err, "save lesson"), variant: "destructive" });
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAndClose = async () => {
    const ok = await saveContent();
    if (ok !== null || savedLessonId) onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{lesson ? "Edit Lesson" : "Add Lesson"}</DialogTitle>
        </DialogHeader>

        <Tabs value={tab} onValueChange={setTab} className="mt-2">
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="content"><FileText className="h-3.5 w-3.5 mr-1.5" />Content</TabsTrigger>
            <TabsTrigger value="resources" disabled={!savedLessonId}><BookOpen className="h-3.5 w-3.5 mr-1.5" />Resources</TabsTrigger>
            <TabsTrigger value="quiz" disabled={!savedLessonId}><Trophy className="h-3.5 w-3.5 mr-1.5" />Quiz</TabsTrigger>
            <TabsTrigger value="discussion"><MessageSquare className="h-3.5 w-3.5 mr-1.5" />Discussion</TabsTrigger>
          </TabsList>

          {/* CONTENT */}
          <TabsContent value="content" className="mt-4 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Lesson Title *</Label>
                <Input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Setting up your environment" />
              </div>
              <div>
                <Label>Type</Label>
                <Select value={form.lesson_type} onValueChange={(v) => setForm((f) => ({ ...f, lesson_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="video">Video</SelectItem>
                    <SelectItem value="text">Text</SelectItem>
                    <SelectItem value="pdf">PDF</SelectItem>
                    <SelectItem value="audio">Audio</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {form.lesson_type === "video" && (
              <div>
                <Label>Video URL</Label>
                <Input value={form.video_url} onChange={(e) => setForm((f) => ({ ...f, video_url: e.target.value }))} placeholder="https://youtube.com/watch?v=..." />
              </div>
            )}
            <div>
              <Label>Description / Content</Label>
              <RichTextEditor content={form.content} onChange={(html) => setForm((f) => ({ ...f, content: html }))} placeholder="Write the lesson description..." />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Primary File</Label>
                <Input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} />
                <p className="text-xs text-muted-foreground mt-1">Main lesson file (extra files go in Resources)</p>
              </div>
              <div>
                <Label>Duration (minutes)</Label>
                <Input type="number" min={0} value={form.duration_minutes}
                  onChange={(e) => setForm((f) => ({ ...f, duration_minutes: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button onClick={handleSaveAndClose} disabled={saving}>
                <Save className="mr-1 h-4 w-4" /> {savedLessonId ? "Save changes" : "Create lesson"}
              </Button>
            </div>
          </TabsContent>

          {/* RESOURCES */}
          <TabsContent value="resources" className="mt-4">
            {savedLessonId ? (
              <ResourcesTab lessonId={savedLessonId} />
            ) : (
              <EmptyHint message="Save the lesson first to attach resources." />
            )}
          </TabsContent>

          {/* QUIZ */}
          <TabsContent value="quiz" className="mt-4">
            {savedLessonId ? (
              <QuizTab lessonId={savedLessonId} lessonTitle={form.title} />
            ) : (
              <EmptyHint message="Save the lesson first to build a quiz." />
            )}
          </TabsContent>

          {/* DISCUSSION */}
          <TabsContent value="discussion" className="mt-4 space-y-4">
            <Card className="p-4 flex items-center justify-between">
              <div>
                <p className="font-medium text-sm">Enable discussion thread</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  When on, students see a live Discussion tab on this lesson. When off, the tab is hidden.
                </p>
              </div>
              <Switch
                checked={form.discussion_enabled}
                onCheckedChange={(checked) => setForm((f) => ({ ...f, discussion_enabled: checked }))}
              />
            </Card>
            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
              <Button onClick={handleSaveAndClose} disabled={saving}>
                <Save className="mr-1 h-4 w-4" /> Save changes
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

const EmptyHint = ({ message }: { message: string }) => (
  <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{message}</div>
);

/* ---------------- Resources Tab ---------------- */
const ResourcesTab = ({ lessonId }: { lessonId: string }) => {
  const { user } = useAuth();
  const [items, setItems] = useState<LessonResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("lesson_resources")
      .select("*")
      .eq("lesson_id", lessonId)
      .order("position");
    setItems((data || []) as LessonResource[]);
    setLoading(false);
  }, [lessonId]);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  const addResource = async () => {
    if (!title.trim()) {
      toast({ title: "Title required", variant: "destructive" });
      return;
    }
    if (!file && !externalUrl.trim()) {
      toast({ title: "Add a file or a link", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      let fileUrl: string | null = null;
      if (file && user) {
        const ext = file.name.split(".").pop();
        const path = `resources/${user.id}/${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("course-content").upload(path, file);
        if (upErr) throw upErr;
        const { data } = supabase.storage.from("course-content").getPublicUrl(path);
        fileUrl = data.publicUrl;
      }
      const { error } = await supabase.from("lesson_resources").insert({
        lesson_id: lessonId,
        title: title.trim(),
        file_url: fileUrl,
        external_url: externalUrl.trim() || null,
        kind: file ? "file" : "link",
        position: items.length,
      });
      if (error) throw error;
      setTitle(""); setExternalUrl(""); setFile(null);
      toast({ title: "Resource added" });
      fetchItems();
    } catch (err) {
      toast({ title: "Error", description: mapSupabaseError(err, "add resource"), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const removeResource = async (id: string) => {
    if (!confirm("Remove this resource?")) return;
    const { error } = await supabase.from("lesson_resources").delete().eq("id", id);
    if (error) {
      toast({ title: "Error", description: mapSupabaseError(error, "remove resource"), variant: "destructive" });
      return;
    }
    fetchItems();
  };

  return (
    <div className="space-y-4">
      <Card className="p-4 space-y-3">
        <p className="text-sm font-medium">Add resource</p>
        <Input placeholder="Resource title (e.g. Reading list)" value={title} onChange={(e) => setTitle(e.target.value)} />
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label className="text-xs">File (PDF, DOCX, ZIP)</Label>
            <Input type="file" accept=".pdf,.doc,.docx,.zip,.ppt,.pptx,.xls,.xlsx,.txt" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </div>
          <div>
            <Label className="text-xs">…or external link</Label>
            <Input placeholder="https://..." value={externalUrl} onChange={(e) => setExternalUrl(e.target.value)} />
          </div>
        </div>
        <div className="flex justify-end">
          <Button size="sm" onClick={addResource} disabled={saving}>
            <Plus className="mr-1 h-3 w-3" /> Add
          </Button>
        </div>
      </Card>

      <div className="space-y-2">
        {loading ? (
          <p className="text-sm text-muted-foreground text-center py-4">Loading…</p>
        ) : items.length === 0 ? (
          <EmptyHint message="No resources yet." />
        ) : items.map((r) => (
          <div key={r.id} className="flex items-center gap-3 rounded-md border p-3">
            {r.file_url ? <FileText className="h-4 w-4 text-primary shrink-0" /> : <Link2 className="h-4 w-4 text-primary shrink-0" />}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{r.title}</p>
              {r.external_url && <p className="text-xs text-muted-foreground truncate">{r.external_url}</p>}
            </div>
            {(r.file_url || r.external_url) && (
              <Button size="icon" variant="ghost" className="h-7 w-7" asChild>
                <a href={r.file_url || r.external_url!} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </Button>
            )}
            <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => removeResource(r.id)}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ---------------- Quiz Tab ---------------- */
const QuizTab = ({ lessonId, lessonTitle }: { lessonId: string; lessonTitle: string }) => {
  const [quizId, setQuizId] = useState<string | null>(null);
  const [passingScore, setPassingScore] = useState(70);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data: quiz } = await supabase.from("quizzes").select("id, passing_score").eq("lesson_id", lessonId).maybeSingle();
    if (quiz) {
      setQuizId(quiz.id);
      setPassingScore(quiz.passing_score);
      const { data: qs } = await supabase.from("quiz_questions").select("*").eq("quiz_id", quiz.id).order("position");
      setQuestions(((qs || []) as any[]).map((q) => ({
        ...q,
        options: Array.isArray(q.options) ? q.options : [],
        explanation: q.explanation ?? null,
        question_type: q.question_type ?? "multiple_choice",
      })));
    } else {
      setQuizId(null);
      setQuestions([]);
    }
    setLoading(false);
  }, [lessonId]);

  useEffect(() => { load(); }, [load]);

  const ensureQuiz = async (): Promise<string | null> => {
    if (quizId) return quizId;
    const { data, error } = await supabase.from("quizzes").insert({
      lesson_id: lessonId,
      title: lessonTitle ? `${lessonTitle} Quiz` : "Lesson Quiz",
      passing_score: passingScore,
    }).select("id").single();
    if (error) {
      toast({ title: "Error", description: mapSupabaseError(error, "create quiz"), variant: "destructive" });
      return null;
    }
    setQuizId(data.id);
    return data.id;
  };

  const updatePassingScore = async (value: number) => {
    setPassingScore(value);
    if (quizId) await supabase.from("quizzes").update({ passing_score: value }).eq("id", quizId);
  };

  const addQuestion = async (type: "multiple_choice" | "true_false") => {
    const qz = await ensureQuiz();
    if (!qz) return;
    const defaults = type === "true_false"
      ? { options: ["True", "False"], correct_answer_index: 0 }
      : { options: ["", "", "", ""], correct_answer_index: 0 };
    const { data, error } = await supabase.from("quiz_questions").insert({
      quiz_id: qz,
      question_text: "",
      options: defaults.options,
      correct_answer_index: defaults.correct_answer_index,
      question_type: type,
      position: questions.length,
    }).select("*").single();
    if (error) {
      toast({ title: "Error", description: mapSupabaseError(error, "add question"), variant: "destructive" });
      return;
    }
    setQuestions((q) => [...q, { ...(data as any), options: defaults.options, explanation: null }]);
  };

  const updateQuestion = (id: string, patch: Partial<QuizQuestion>) => {
    setQuestions((qs) => qs.map((q) => (q.id === id ? { ...q, ...patch } : q)));
  };

  const persistQuestion = async (q: QuizQuestion) => {
    const { error } = await supabase.from("quiz_questions").update({
      question_text: q.question_text,
      options: q.options,
      correct_answer_index: q.correct_answer_index,
      question_type: q.question_type,
      explanation: q.explanation,
    }).eq("id", q.id);
    if (error) toast({ title: "Error", description: mapSupabaseError(error, "save question"), variant: "destructive" });
  };

  const deleteQuestion = async (id: string) => {
    if (!confirm("Delete this question?")) return;
    await supabase.from("quiz_questions").delete().eq("id", id);
    setQuestions((qs) => qs.filter((q) => q.id !== id));
  };

  if (loading) return <p className="text-sm text-muted-foreground text-center py-4">Loading…</p>;

  return (
    <div className="space-y-4">
      <Card className="p-4 flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Label className="text-xs">Passing score (%)</Label>
          <Input type="number" min={0} max={100} className="w-20"
            value={passingScore} onChange={(e) => updatePassingScore(Number(e.target.value))} />
        </div>
        <div className="flex-1" />
        <Button size="sm" variant="outline" onClick={() => addQuestion("multiple_choice")}>
          <Plus className="mr-1 h-3 w-3" /> Multiple choice
        </Button>
        <Button size="sm" variant="outline" onClick={() => addQuestion("true_false")}>
          <Plus className="mr-1 h-3 w-3" /> True/False
        </Button>
      </Card>

      {questions.length === 0 ? (
        <EmptyHint message="No questions yet. Add your first question above." />
      ) : questions.map((q, idx) => (
        <Card key={q.id} className="p-4 space-y-3">
          <div className="flex items-start gap-2">
            <span className="text-xs font-medium text-muted-foreground mt-2">Q{idx + 1}</span>
            <Textarea
              placeholder="Question text"
              value={q.question_text}
              onChange={(e) => updateQuestion(q.id, { question_text: e.target.value })}
              onBlur={() => persistQuestion(q)}
              className="flex-1"
            />
            <Button variant="ghost" size="icon" className="text-destructive h-8 w-8" onClick={() => deleteQuestion(q.id)}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="space-y-2 ml-6">
            {q.options.map((opt, oi) => (
              <div key={oi} className="flex items-center gap-2">
                <input
                  type="radio"
                  name={`correct-${q.id}`}
                  checked={q.correct_answer_index === oi}
                  onChange={() => { updateQuestion(q.id, { correct_answer_index: oi }); persistQuestion({ ...q, correct_answer_index: oi }); }}
                />
                {q.question_type === "true_false" ? (
                  <span className="text-sm">{opt}</span>
                ) : (
                  <Input
                    placeholder={`Option ${String.fromCharCode(65 + oi)}`}
                    value={opt}
                    onChange={(e) => {
                      const newOpts = [...q.options];
                      newOpts[oi] = e.target.value;
                      updateQuestion(q.id, { options: newOpts });
                    }}
                    onBlur={() => persistQuestion(q)}
                  />
                )}
              </div>
            ))}
            <p className="text-xs text-muted-foreground">Select the radio for the correct answer.</p>
          </div>

          <div className="ml-6">
            <Label className="text-xs">Explanation (optional)</Label>
            <Textarea
              placeholder="Shown after the student answers"
              value={q.explanation ?? ""}
              onChange={(e) => updateQuestion(q.id, { explanation: e.target.value })}
              onBlur={() => persistQuestion(q)}
            />
          </div>
        </Card>
      ))}
    </div>
  );
};

export default LessonEditorDialog;
