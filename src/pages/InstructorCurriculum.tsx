import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { mapSupabaseError } from "@/lib/authz";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import LessonEditorDialog, { LessonEditorLesson } from "@/components/instructor/LessonEditorDialog";
import {
  ArrowLeft, Plus, GripVertical, ChevronDown, ChevronRight,
  Trash2, Edit2, Video, FileText, Headphones, BookOpen, Save, Layers
} from "@/components/icons";
import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { PageLoading } from "@/components/ui/skeletons";

interface Module {
  id: string;
  title: string;
  description: string | null;
  position: number;
  lessons: Lesson[];
}

interface Lesson {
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

const lessonTypeIcons: Record<string, React.ElementType> = {
  video: Video,
  text: FileText,
  pdf: FileText,
  audio: Headphones,
};

const InstructorCurriculum = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const basePath = location.pathname.startsWith("/admin") ? "/admin" : "/instructor";
  const [courseTitle, setCourseTitle] = useState("");
  const [modules, setModules] = useState<Module[]>([]);
  const [openModules, setOpenModules] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  // Module dialog
  const [moduleDialogOpen, setModuleDialogOpen] = useState(false);
  const [editingModule, setEditingModule] = useState<Module | null>(null);
  const [moduleForm, setModuleForm] = useState({ title: "", description: "" });

  // Lesson dialog
  const [lessonDialogOpen, setLessonDialogOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [lessonModuleId, setLessonModuleId] = useState("");
  const [lessonForm, setLessonForm] = useState({
    title: "", lesson_type: "video", content: "", video_url: "", duration_minutes: 0,
  });
  const [lessonFile, setLessonFile] = useState<File | null>(null);

  const fetchData = useCallback(async () => {
    if (!courseId) return;
    const { data: course } = await supabase.from("courses").select("title").eq("id", courseId).single();
    if (course) setCourseTitle(course.title);

    const { data: mods } = await supabase
      .from("modules")
      .select("*")
      .eq("course_id", courseId)
      .order("position");

    const { data: lessons } = await supabase
      .from("lessons")
      .select("*")
      .in("module_id", (mods || []).map((m) => m.id))
      .order("position");

    const modulesWithLessons: Module[] = (mods || []).map((m) => ({
      ...m,
      lessons: (lessons || []).filter((l) => l.module_id === m.id),
    }));

    setModules(modulesWithLessons);
    if (modulesWithLessons.length > 0) {
      setOpenModules(new Set(modulesWithLessons.map((m) => m.id)));
    }
    setLoading(false);
  }, [courseId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const toggleModule = (id: string) => {
    setOpenModules((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  // Module CRUD
  const openModuleDialog = (mod?: Module) => {
    if (mod) {
      setEditingModule(mod);
      setModuleForm({ title: mod.title, description: mod.description || "" });
    } else {
      setEditingModule(null);
      setModuleForm({ title: "", description: "" });
    }
    setModuleDialogOpen(true);
  };

  const saveModule = async () => {
    if (!courseId || !moduleForm.title) return;
    try {
      const { error } = editingModule
        ? await supabase.from("modules").update({
            title: moduleForm.title,
            description: moduleForm.description || null,
          }).eq("id", editingModule.id)
        : await supabase.from("modules").insert({
            course_id: courseId,
            title: moduleForm.title,
            description: moduleForm.description || null,
            position: modules.length,
          });
      if (error) throw error;
      toast({ title: editingModule ? "Module Updated" : "Module Created" });
      setModuleDialogOpen(false);
      fetchData();
    } catch (err) {
      toast({ title: "Error", description: mapSupabaseError(err, "save module"), variant: "destructive" });
    }
  };

  const deleteModule = async (id: string) => {
    if (!confirm("Delete this module and all its lessons?")) return;
    try {
      const { error: e1 } = await supabase.from("lessons").delete().eq("module_id", id);
      if (e1) throw e1;
      const { error: e2 } = await supabase.from("modules").delete().eq("id", id);
      if (e2) throw e2;
      toast({ title: "Module Deleted" });
      fetchData();
    } catch (err) {
      toast({ title: "Delete failed", description: mapSupabaseError(err, "delete module"), variant: "destructive" });
    }
  };
  const openLessonDialog = (moduleId: string, lesson?: Lesson) => {
    setLessonModuleId(moduleId);
    if (lesson) {
      setEditingLesson(lesson);
      setLessonForm({
        title: lesson.title,
        lesson_type: lesson.lesson_type,
        content: lesson.content || "",
        video_url: lesson.video_url || "",
        duration_minutes: lesson.duration_minutes || 0,
      });
    } else {
      setEditingLesson(null);
      setLessonForm({ title: "", lesson_type: "video", content: "", video_url: "", duration_minutes: 0 });
    }
    setLessonFile(null);
    setLessonDialogOpen(true);
  };

  const saveLesson = async () => {
    if (!lessonForm.title) return;
    try {
      let fileUrl: string | null = null;
      if (lessonFile && user) {
        const ext = lessonFile.name.split(".").pop();
        const path = `lessons/${user.id}/${Date.now()}.${ext}`;
        await supabase.storage.from("course-content").upload(path, lessonFile);
        const { data } = supabase.storage.from("course-content").getPublicUrl(path);
        fileUrl = data.publicUrl;
      }

      const mod = modules.find((m) => m.id === lessonModuleId);
      const payload = {
        module_id: lessonModuleId,
        title: lessonForm.title,
        lesson_type: lessonForm.lesson_type,
        content: lessonForm.content || null,
        video_url: lessonForm.video_url || null,
        file_url: fileUrl || (editingLesson?.file_url ?? null),
        duration_minutes: lessonForm.duration_minutes || null,
        position: editingLesson ? editingLesson.position : (mod?.lessons.length ?? 0),
      };

      const { error } = editingLesson
        ? await supabase.from("lessons").update(payload).eq("id", editingLesson.id)
        : await supabase.from("lessons").insert(payload);
      if (error) throw error;

      toast({ title: editingLesson ? "Lesson Updated" : "Lesson Created" });
      setLessonDialogOpen(false);
      fetchData();
    } catch (err) {
      toast({ title: "Error", description: mapSupabaseError(err, "save lesson"), variant: "destructive" });
    }
  };

  const deleteLesson = async (id: string) => {
    if (!confirm("Delete this lesson?")) return;
    const { error } = await supabase.from("lessons").delete().eq("id", id);
    if (error) {
      toast({ title: "Delete failed", description: mapSupabaseError(error, "delete lesson"), variant: "destructive" });
      return;
    }
    toast({ title: "Lesson Deleted" });
    fetchData();
  };

  // Drag and drop
  const onDragEnd = async (result: DropResult) => {
    if (!result.destination) return;
    const { source, destination, type } = result;

    if (type === "MODULE") {
      const reordered = Array.from(modules);
      const [moved] = reordered.splice(source.index, 1);
      reordered.splice(destination.index, 0, moved);
      setModules(reordered);
      // Persist positions
      await Promise.all(reordered.map((m, i) =>
        supabase.from("modules").update({ position: i }).eq("id", m.id)
      ));
    }

    if (type === "LESSON") {
      const sourceModId = source.droppableId;
      const destModId = destination.droppableId;
      const newModules = [...modules];
      const srcMod = newModules.find((m) => m.id === sourceModId)!;
      const destMod = newModules.find((m) => m.id === destModId)!;

      const [movedLesson] = srcMod.lessons.splice(source.index, 1);
      movedLesson.module_id = destModId;
      destMod.lessons.splice(destination.index, 0, movedLesson);
      setModules(newModules);

      // Persist
      await supabase.from("lessons").update({ module_id: destModId, position: destination.index }).eq("id", movedLesson.id);
      await Promise.all(destMod.lessons.map((l, i) =>
        supabase.from("lessons").update({ position: i }).eq("id", l.id)
      ));
      if (sourceModId !== destModId) {
        await Promise.all(srcMod.lessons.map((l, i) =>
          supabase.from("lessons").update({ position: i }).eq("id", l.id)
        ));
      }
    }
  };

  if (loading) {
    return (
      <PageLoading />
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(`${basePath}/dashboard`)}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">Course Curriculum</h1>
          <p className="text-sm text-muted-foreground">{courseTitle}</p>
        </div>
        <Button onClick={() => navigate(`${basePath}/course/${courseId}/quiz`)}>
          <BookOpen className="mr-1 h-4 w-4" /> Quiz Builder
        </Button>
        <Button variant="outline" onClick={() => openModuleDialog()}>
          <Plus className="mr-1 h-4 w-4" /> Add Module
        </Button>
      </div>

      {modules.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <Layers className="mx-auto h-10 w-10 text-muted-foreground mb-3" />
            <p className="font-medium">No modules yet</p>
            <p className="text-sm text-muted-foreground mt-1">Add your first module to start building the curriculum</p>
            <Button className="mt-4" onClick={() => openModuleDialog()}>
              <Plus className="mr-1 h-4 w-4" /> Add Module
            </Button>
          </CardContent>
        </Card>
      ) : (
        <DragDropContext onDragEnd={onDragEnd}>
          <Droppable droppableId="modules" type="MODULE">
            {(provided) => (
              <div ref={provided.innerRef} {...provided.droppableProps} className="space-y-3">
                {modules.map((mod, modIdx) => (
                  <Draggable key={mod.id} draggableId={mod.id} index={modIdx}>
                    {(dragProvided) => (
                      <div ref={dragProvided.innerRef} {...dragProvided.draggableProps}>
                        <Card>
                          <Collapsible open={openModules.has(mod.id)} onOpenChange={() => toggleModule(mod.id)}>
                            <CardHeader className="p-4">
                              <div className="flex items-center gap-2">
                                <div {...dragProvided.dragHandleProps} className="cursor-grab">
                                  <GripVertical className="h-4 w-4 text-muted-foreground" />
                                </div>
                                <CollapsibleTrigger className="flex items-center gap-2 flex-1 text-left">
                                  {openModules.has(mod.id) ? (
                                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                  ) : (
                                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                  )}
                                  <div className="flex-1">
                                    <div className="font-medium text-sm">
                                      Module {modIdx + 1}: {mod.title}
                                    </div>
                                    {mod.description && (
                                      <p className="text-xs text-muted-foreground mt-0.5">{mod.description}</p>
                                    )}
                                  </div>
                                </CollapsibleTrigger>
                                <Badge variant="secondary" className="text-xs">{mod.lessons.length} lessons</Badge>
                                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openModuleDialog(mod)}>
                                  <Edit2 className="h-3 w-3" />
                                </Button>
                                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => deleteModule(mod.id)}>
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </CardHeader>
                            <CollapsibleContent>
                              <CardContent className="pt-0 pb-3 px-4">
                                <Droppable droppableId={mod.id} type="LESSON">
                                  {(lessonProvided) => (
                                    <div ref={lessonProvided.innerRef} {...lessonProvided.droppableProps} className="space-y-2 ml-6">
                                      {mod.lessons.map((lesson, lesIdx) => {
                                        const Icon = lessonTypeIcons[lesson.lesson_type] || FileText;
                                        return (
                                          <Draggable key={lesson.id} draggableId={lesson.id} index={lesIdx}>
                                            {(lesDragProv) => (
                                              <div
                                                ref={lesDragProv.innerRef}
                                                {...lesDragProv.draggableProps}
                                                className="flex items-center gap-2 rounded-md border border-border/50 bg-muted/30 px-3 py-2"
                                              >
                                                <div {...lesDragProv.dragHandleProps} className="cursor-grab">
                                                  <GripVertical className="h-3 w-3 text-muted-foreground" />
                                                </div>
                                                <Icon className="h-4 w-4 text-primary shrink-0" />
                                                <span className="flex-1 text-sm">{lesson.title}</span>
                                                <Badge variant="outline" className="text-[10px]">{lesson.lesson_type}</Badge>
                                                {lesson.duration_minutes ? (
                                                  <span className="text-xs text-muted-foreground">{lesson.duration_minutes} min</span>
                                                ) : null}
                                                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => openLessonDialog(mod.id, lesson)}>
                                                  <Edit2 className="h-3 w-3" />
                                                </Button>
                                                <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => deleteLesson(lesson.id)}>
                                                  <Trash2 className="h-3 w-3" />
                                                </Button>
                                              </div>
                                            )}
                                          </Draggable>
                                        );
                                      })}
                                      {lessonProvided.placeholder}
                                    </div>
                                  )}
                                </Droppable>
                                <Button variant="ghost" size="sm" className="mt-2 ml-6 text-primary" onClick={() => openLessonDialog(mod.id)}>
                                  <Plus className="mr-1 h-3 w-3" /> Add Lesson
                                </Button>
                              </CardContent>
                            </CollapsibleContent>
                          </Collapsible>
                        </Card>
                      </div>
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      )}

      {/* Module Dialog */}
      <Dialog open={moduleDialogOpen} onOpenChange={setModuleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingModule ? "Edit Module" : "Add Module"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Module Title *</Label>
              <Input value={moduleForm.title} onChange={(e) => setModuleForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Introduction to React" />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea value={moduleForm.description} onChange={(e) => setModuleForm((f) => ({ ...f, description: e.target.value }))} placeholder="Brief module description" />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setModuleDialogOpen(false)}>Cancel</Button>
              <Button onClick={saveModule}><Save className="mr-1 h-4 w-4" /> Save</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Lesson Dialog */}
      <Dialog open={lessonDialogOpen} onOpenChange={setLessonDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingLesson ? "Edit Lesson" : "Add Lesson"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Lesson Title *</Label>
                <Input value={lessonForm.title} onChange={(e) => setLessonForm((f) => ({ ...f, title: e.target.value }))} placeholder="e.g. Setting up your environment" />
              </div>
              <div>
                <Label>Type</Label>
                <Select value={lessonForm.lesson_type} onValueChange={(v) => setLessonForm((f) => ({ ...f, lesson_type: v }))}>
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
            {lessonForm.lesson_type === "video" && (
              <div>
                <Label>Video URL</Label>
                <Input value={lessonForm.video_url} onChange={(e) => setLessonForm((f) => ({ ...f, video_url: e.target.value }))} placeholder="https://youtube.com/watch?v=..." />
              </div>
            )}
            <div>
              <Label>Content</Label>
              <RichTextEditor content={lessonForm.content} onChange={(html) => setLessonForm((f) => ({ ...f, content: html }))} placeholder="Write lesson content..." />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>File Attachment</Label>
                <Input type="file" onChange={(e) => setLessonFile(e.target.files?.[0] || null)} />
                <p className="text-xs text-muted-foreground mt-1">PDF, slides, or other resources</p>
              </div>
              <div>
                <Label>Duration (minutes)</Label>
                <Input type="number" min={0} value={lessonForm.duration_minutes}
                  onChange={(e) => setLessonForm((f) => ({ ...f, duration_minutes: Number(e.target.value) }))} />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setLessonDialogOpen(false)}>Cancel</Button>
              <Button onClick={saveLesson}><Save className="mr-1 h-4 w-4" /> Save</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default InstructorCurriculum;
