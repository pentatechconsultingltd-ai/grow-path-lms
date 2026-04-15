import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import {
  ArrowLeft, Plus, Trash2, Edit2, Save, HelpCircle, CheckCircle, XCircle
} from "lucide-react";

interface Quiz {
  id: string;
  title: string;
  lesson_id: string;
  passing_score: number;
  lesson_title?: string;
  module_title?: string;
  questions: Question[];
}

interface Question {
  id: string;
  question_text: string;
  options: string[];
  correct_answer_index: number;
  position: number;
}

interface LessonOption {
  id: string;
  title: string;
  module_title: string;
}

const InstructorQuizBuilder = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const basePath = location.pathname.startsWith("/admin") ? "/admin" : "/instructor";
  const [courseTitle, setCourseTitle] = useState("");
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [lessons, setLessons] = useState<LessonOption[]>([]);
  const [loading, setLoading] = useState(true);

  // Quiz dialog
  const [quizDialogOpen, setQuizDialogOpen] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState<Quiz | null>(null);
  const [quizForm, setQuizForm] = useState({ title: "", lesson_id: "", passing_score: 70 });

  // Question editor state
  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);
  const [questionDialogOpen, setQuestionDialogOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [qForm, setQForm] = useState({
    question_text: "",
    options: ["", "", "", ""],
    correct_answer_index: 0,
    is_true_false: false,
  });

  const fetchData = useCallback(async () => {
    if (!courseId) return;
    const { data: course } = await supabase.from("courses").select("title").eq("id", courseId).single();
    if (course) setCourseTitle(course.title);

    // Get modules → lessons
    const { data: mods } = await supabase.from("modules").select("id, title").eq("course_id", courseId).order("position");
    const modIds = (mods || []).map((m) => m.id);
    const { data: lsns } = await supabase.from("lessons").select("id, title, module_id").in("module_id", modIds.length ? modIds : [""]).order("position");

    const lessonOptions: LessonOption[] = (lsns || []).map((l) => ({
      id: l.id,
      title: l.title,
      module_title: mods?.find((m) => m.id === l.module_id)?.title || "",
    }));
    setLessons(lessonOptions);

    // Get quizzes
    const lessonIds = lessonOptions.map((l) => l.id);
    const { data: qzs } = await supabase.from("quizzes").select("*").in("lesson_id", lessonIds.length ? lessonIds : [""]).order("created_at");

    // Get questions for all quizzes
    const quizIds = (qzs || []).map((q) => q.id);
    const { data: questions } = await supabase.from("quiz_questions").select("*").in("quiz_id", quizIds.length ? quizIds : [""]).order("position");

    const quizzesWithData: Quiz[] = (qzs || []).map((q) => {
      const lesson = lessonOptions.find((l) => l.id === q.lesson_id);
      return {
        ...q,
        lesson_title: lesson?.title,
        module_title: lesson?.module_title,
        questions: ((questions || []).filter((qq) => qq.quiz_id === q.id)).map((qq) => ({
          ...qq,
          options: Array.isArray(qq.options) ? (qq.options as string[]) : [],
        })),
      };
    });

    setQuizzes(quizzesWithData);
    setLoading(false);
  }, [courseId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Quiz CRUD
  const openQuizDialog = (quiz?: Quiz) => {
    if (quiz) {
      setEditingQuiz(quiz);
      setQuizForm({ title: quiz.title, lesson_id: quiz.lesson_id, passing_score: quiz.passing_score });
    } else {
      setEditingQuiz(null);
      setQuizForm({ title: "", lesson_id: "", passing_score: 70 });
    }
    setQuizDialogOpen(true);
  };

  const saveQuiz = async () => {
    if (!quizForm.title || !quizForm.lesson_id) {
      toast({ title: "Title and lesson are required", variant: "destructive" });
      return;
    }
    try {
      if (editingQuiz) {
        await supabase.from("quizzes").update({
          title: quizForm.title,
          lesson_id: quizForm.lesson_id,
          passing_score: quizForm.passing_score,
        }).eq("id", editingQuiz.id);
      } else {
        await supabase.from("quizzes").insert({
          title: quizForm.title,
          lesson_id: quizForm.lesson_id,
          passing_score: quizForm.passing_score,
        });
      }
      toast({ title: editingQuiz ? "Quiz Updated" : "Quiz Created" });
      setQuizDialogOpen(false);
      fetchData();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  // Question CRUD
  const openQuestionDialog = (quizId: string, q?: Question) => {
    setActiveQuizId(quizId);
    if (q) {
      setEditingQuestion(q);
      const isTF = q.options.length === 2 && q.options[0] === "True" && q.options[1] === "False";
      setQForm({
        question_text: q.question_text,
        options: isTF ? ["True", "False", "", ""] : [...q.options, ...Array(4 - q.options.length).fill("")].slice(0, 4),
        correct_answer_index: q.correct_answer_index,
        is_true_false: isTF,
      });
    } else {
      setEditingQuestion(null);
      setQForm({ question_text: "", options: ["", "", "", ""], correct_answer_index: 0, is_true_false: false });
    }
    setQuestionDialogOpen(true);
  };

  const saveQuestion = async () => {
    if (!activeQuizId || !qForm.question_text) return;
    const finalOptions = qForm.is_true_false
      ? ["True", "False"]
      : qForm.options.filter(Boolean);

    if (finalOptions.length < 2) {
      toast({ title: "At least 2 options required", variant: "destructive" });
      return;
    }

    const quiz = quizzes.find((q) => q.id === activeQuizId);
    try {
      const payload = {
        quiz_id: activeQuizId,
        question_text: qForm.question_text,
        options: finalOptions,
        correct_answer_index: qForm.correct_answer_index,
        position: editingQuestion ? editingQuestion.position : (quiz?.questions.length ?? 0),
      };

      if (editingQuestion) {
        await supabase.from("quiz_questions").update(payload).eq("id", editingQuestion.id);
      } else {
        await supabase.from("quiz_questions").insert(payload);
      }

      toast({ title: editingQuestion ? "Question Updated" : "Question Added" });
      setQuestionDialogOpen(false);
      fetchData();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const deleteQuestion = async (id: string) => {
    // quiz_questions has no DELETE policy, so we need admin — but instructors should be able to manage their own.
    // For now we'll try; it may require a migration to add delete policy.
    const { error } = await supabase.from("quiz_questions").delete().eq("id", id);
    if (error) {
      toast({ title: "Cannot delete", description: "Missing permissions", variant: "destructive" });
      return;
    }
    toast({ title: "Question Deleted" });
    fetchData();
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(`${basePath}/course/${courseId}/curriculum`)}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">Quiz Builder</h1>
          <p className="text-sm text-muted-foreground">{courseTitle}</p>
        </div>
        <Button onClick={() => openQuizDialog()}>
          <Plus className="mr-1 h-4 w-4" /> Create Quiz
        </Button>
      </div>

      {quizzes.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <HelpCircle className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
            <p className="font-medium">No quizzes yet</p>
            <p className="text-sm text-muted-foreground mt-1">Create a quiz to assess your students</p>
            <Button className="mt-4" onClick={() => openQuizDialog()}>
              <Plus className="mr-1 h-4 w-4" /> Create Quiz
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {quizzes.map((quiz) => (
            <Card key={quiz.id}>
              <CardHeader className="p-4">
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <CardTitle className="text-base">{quiz.title}</CardTitle>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {quiz.module_title} → {quiz.lesson_title} · Pass: {quiz.passing_score}%
                    </p>
                  </div>
                  <Badge variant="secondary">{quiz.questions.length} questions</Badge>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openQuizDialog(quiz)}>
                    <Edit2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-0 pb-4 px-4 space-y-2">
                {quiz.questions.map((q, qi) => (
                  <div key={q.id} className="flex items-start gap-2 rounded-md border border-border/50 bg-muted/20 p-3">
                    <Badge variant="outline" className="shrink-0 mt-0.5">{qi + 1}</Badge>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{q.question_text}</p>
                      <div className="mt-1.5 grid gap-1">
                        {q.options.map((opt, oi) => (
                          <div key={oi} className={`flex items-center gap-1.5 text-xs ${oi === q.correct_answer_index ? "text-success font-medium" : "text-muted-foreground"}`}>
                            {oi === q.correct_answer_index ? (
                              <CheckCircle className="h-3 w-3" />
                            ) : (
                              <XCircle className="h-3 w-3" />
                            )}
                            {opt}
                          </div>
                        ))}
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => openQuestionDialog(quiz.id, q)}>
                      <Edit2 className="h-3 w-3" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => deleteQuestion(q.id)}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                ))}
                <Button variant="ghost" size="sm" className="text-primary" onClick={() => openQuestionDialog(quiz.id)}>
                  <Plus className="mr-1 h-3 w-3" /> Add Question
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Quiz Dialog */}
      <Dialog open={quizDialogOpen} onOpenChange={setQuizDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingQuiz ? "Edit Quiz" : "Create Quiz"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Quiz Title *</Label>
              <Input value={quizForm.title} onChange={(e) => setQuizForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Module 1 Assessment" />
            </div>
            <div>
              <Label>Attach to Lesson *</Label>
              <Select value={quizForm.lesson_id} onValueChange={(v) => setQuizForm((f) => ({ ...f, lesson_id: v }))}>
                <SelectTrigger><SelectValue placeholder="Select a lesson" /></SelectTrigger>
                <SelectContent>
                  {lessons.map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.module_title} → {l.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Passing Score (%)</Label>
              <Input type="number" min={0} max={100} value={quizForm.passing_score}
                onChange={(e) => setQuizForm((f) => ({ ...f, passing_score: Number(e.target.value) }))} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setQuizDialogOpen(false)}>Cancel</Button>
              <Button onClick={saveQuiz}><Save className="mr-1 h-4 w-4" /> Save</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Question Dialog */}
      <Dialog open={questionDialogOpen} onOpenChange={setQuestionDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingQuestion ? "Edit Question" : "Add Question"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Label>True/False</Label>
              <Switch checked={qForm.is_true_false}
                onCheckedChange={(checked) => {
                  setQForm((f) => ({
                    ...f,
                    is_true_false: checked,
                    options: checked ? ["True", "False", "", ""] : ["", "", "", ""],
                    correct_answer_index: 0,
                  }));
                }}
              />
            </div>
            <div>
              <Label>Question *</Label>
              <Textarea value={qForm.question_text} onChange={(e) => setQForm((f) => ({ ...f, question_text: e.target.value }))} placeholder="Type your question..." />
            </div>
            {qForm.is_true_false ? (
              <div>
                <Label>Correct Answer</Label>
                <RadioGroup value={String(qForm.correct_answer_index)}
                  onValueChange={(v) => setQForm((f) => ({ ...f, correct_answer_index: Number(v) }))}>
                  <div className="flex items-center gap-2"><RadioGroupItem value="0" /> <Label>True</Label></div>
                  <div className="flex items-center gap-2"><RadioGroupItem value="1" /> <Label>False</Label></div>
                </RadioGroup>
              </div>
            ) : (
              <div className="space-y-2">
                <Label>Options (select the correct one)</Label>
                <RadioGroup value={String(qForm.correct_answer_index)}
                  onValueChange={(v) => setQForm((f) => ({ ...f, correct_answer_index: Number(v) }))}>
                  {qForm.options.map((opt, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <RadioGroupItem value={String(i)} />
                      <Input className="flex-1" placeholder={`Option ${i + 1}`} value={opt}
                        onChange={(e) => {
                          const newOpts = [...qForm.options];
                          newOpts[i] = e.target.value;
                          setQForm((f) => ({ ...f, options: newOpts }));
                        }} />
                    </div>
                  ))}
                </RadioGroup>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setQuestionDialogOpen(false)}>Cancel</Button>
              <Button onClick={saveQuestion}><Save className="mr-1 h-4 w-4" /> Save</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default InstructorQuizBuilder;
