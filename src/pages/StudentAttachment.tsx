import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import StudentSidebar from "@/components/student/StudentSidebar";
import ProfileMenu from "@/components/student/ProfileMenu";
import NotificationBell from "@/components/student/NotificationBell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import {
  User as UserIcon, GraduationCap, Briefcase, FileText, Upload as UploadCloud, CheckCircle2, AlertCircle,
} from "@/components/icons";
import { PageLoading } from "@/components/ui/skeletons";

type Step = "bio" | "academic" | "preferences" | "documents";

const STEPS: { id: Step; label: string; icon: typeof UserIcon }[] = [
  { id: "bio", label: "Bio-Data", icon: UserIcon },
  { id: "academic", label: "Academic", icon: GraduationCap },
  { id: "preferences", label: "Preferences", icon: Briefcase },
  { id: "documents", label: "Documents", icon: FileText },
];

interface FormState {
  full_name: string;
  email: string;
  phone: string;
  emergency_contact_name: string;
  emergency_contact_relation: string;
  university_name: string;
  faculty: string;
  degree_course: string;
  current_year: string;
  gpa: string;
  preferred_start_date: string;
  duration: string;
  field_of_interest: string;
  attachment_letter_path: string | null;
  cv_path: string | null;
}

const EMPTY: FormState = {
  full_name: "", email: "", phone: "",
  emergency_contact_name: "", emergency_contact_relation: "",
  university_name: "", faculty: "", degree_course: "", current_year: "Year 1", gpa: "",
  preferred_start_date: "", duration: "3 Months", field_of_interest: "",
  attachment_letter_path: null, cv_path: null,
};

const StudentAttachment = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState<Step>("bio");
  const [appId, setAppId] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("draft");
  const [form, setForm] = useState<FormState>(EMPTY);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: profile } = await supabase
        .from("profiles").select("full_name").eq("user_id", user.id).maybeSingle();
      const { data: existing } = await supabase
        .from("attachment_applications")
        .select("*").eq("user_id", user.id)
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (existing) {
        setAppId(existing.id);
        setStatus(existing.status);
        setForm({
          full_name: existing.full_name ?? profile?.full_name ?? "",
          email: existing.email ?? user.email ?? "",
          phone: existing.phone ?? "",
          emergency_contact_name: existing.emergency_contact_name ?? "",
          emergency_contact_relation: existing.emergency_contact_relation ?? "",
          university_name: existing.university_name ?? "",
          faculty: existing.faculty ?? "",
          degree_course: existing.degree_course ?? "",
          current_year: existing.current_year ?? "Year 1",
          gpa: existing.gpa ?? "",
          preferred_start_date: existing.preferred_start_date ?? "",
          duration: existing.duration ?? "3 Months",
          field_of_interest: existing.field_of_interest ?? "",
          attachment_letter_path: existing.attachment_letter_path,
          cv_path: existing.cv_path,
        });
      } else {
        setForm((f) => ({
          ...f,
          full_name: profile?.full_name ?? "",
          email: user.email ?? "",
        }));
      }
      setLoading(false);
    })();
  }, [user]);

  const update = (k: keyof FormState, v: string | null) => setForm((f) => ({ ...f, [k]: v }));

  const persist = async (overrides: Partial<FormState> = {}, newStatus?: string) => {
    if (!user) return null;
    const payload = {
      user_id: user.id,
      ...form,
      ...overrides,
      status: newStatus ?? status,
      preferred_start_date: (overrides.preferred_start_date ?? form.preferred_start_date) || null,
      ...(newStatus === "submitted" ? { submitted_at: new Date().toISOString() } : {}),
    };
    if (appId) {
      const { error } = await supabase
        .from("attachment_applications").update(payload).eq("id", appId);
      if (error) throw error;
      return appId;
    } else {
      const { data, error } = await supabase
        .from("attachment_applications").insert(payload).select("id").single();
      if (error) throw error;
      setAppId(data.id);
      return data.id;
    }
  };

  const saveDraft = async () => {
    setSaving(true);
    try {
      await persist({}, "draft");
      toast({ title: "Draft saved" });
    } catch (e: any) {
      toast({ title: "Couldn't save", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const submit = async () => {
    if (!form.attachment_letter_path) {
      toast({ title: "Attachment letter required", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      await persist({}, "submitted");
      setStatus("submitted");
      toast({ title: "Application submitted", description: "We'll be in touch soon." });
    } catch (e: any) {
      toast({ title: "Submission failed", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const uploadFile = async (
    file: File, kind: "letter" | "cv",
  ): Promise<string | null> => {
    if (!user) return null;
    const ext = file.name.split(".").pop() || "bin";
    const path = `${user.id}/${kind}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage
      .from("attachment-documents").upload(path, file, { upsert: true });
    if (error) {
      toast({ title: "Upload failed", description: error.message, variant: "destructive" });
      return null;
    }
    return path;
  };

  const stepIndex = STEPS.findIndex((s) => s.id === step);
  const progress = Math.round(
    ((Object.values(form).filter((v) => v !== "" && v !== null).length) / Object.keys(form).length) * 100
  );

  const goNext = () => {
    const next = STEPS[stepIndex + 1];
    if (next) setStep(next.id);
  };
  const goPrev = () => {
    const prev = STEPS[stepIndex - 1];
    if (prev) setStep(prev.id);
  };

  if (loading) return <PageLoading />;

  const readOnly = status === "submitted" || status === "approved" || status === "under_review";

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <StudentSidebar />
      <div className="flex-1 overflow-y-auto">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 bg-background/80 backdrop-blur-md border-b border-border px-6 py-4 lg:px-8">
          <div className="hidden md:flex flex-col">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Application</span>
            <span className="text-sm font-semibold text-foreground">Industrial Attachment</span>
          </div>
          <div className="flex items-center gap-3 ml-auto">
            <NotificationBell />
            <ProfileMenu />
          </div>
        </header>

        <div className="px-6 py-6 lg:px-8 lg:py-8 max-w-[1200px] mx-auto">
          <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
            {/* Stepper sidebar */}
            <aside className="space-y-4">
              <div>
                <h2 className="text-base font-bold text-foreground">Application</h2>
                <p className="text-xs text-muted-foreground">Industrial Attachment</p>
              </div>
              <nav className="flex flex-col gap-1 rounded-lg border border-border bg-card p-2">
                {STEPS.map((s, i) => {
                  const active = s.id === step;
                  const done = i < stepIndex;
                  return (
                    <button
                      key={s.id}
                      onClick={() => setStep(s.id)}
                      className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm text-left transition-all ${
                        active
                          ? "bg-primary text-primary-foreground font-semibold"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      <s.icon className="h-4 w-4" />
                      <span className="flex-1">{s.label}</span>
                      {done && <CheckCircle2 className="h-4 w-4 text-primary" />}
                    </button>
                  );
                })}
              </nav>
              <div className="rounded-lg border border-border bg-card p-4 space-y-2">
                <p className="text-xs text-muted-foreground">Completion Progress</p>
                <Progress value={progress} className="h-2" />
                <p className="text-xs font-medium text-foreground">{progress}%</p>
                {status !== "draft" && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium uppercase text-primary">
                    {status.replace("_", " ")}
                  </span>
                )}
              </div>
            </aside>

            {/* Form card */}
            <main className="rounded-xl border border-border bg-card p-6 lg:p-8 shadow-sm">
              <h1 className="text-xl lg:text-2xl font-bold text-foreground">Industrial Attachment Application</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Please fill out the following information accurately to process your application for the upcoming placement cycle.
              </p>

              <div className="mt-6 border-t border-border pt-6 space-y-6">
                {step === "bio" && (
                  <BioStep form={form} update={update} readOnly={readOnly} />
                )}
                {step === "academic" && (
                  <AcademicStep form={form} update={update} readOnly={readOnly} />
                )}
                {step === "preferences" && (
                  <PreferencesStep form={form} update={update} readOnly={readOnly} />
                )}
                {step === "documents" && (
                  <DocumentsStep
                    form={form}
                    onUploaded={(kind, path) =>
                      update(kind === "letter" ? "attachment_letter_path" : "cv_path", path)
                    }
                    uploadFile={uploadFile}
                    readOnly={readOnly}
                  />
                )}
              </div>

              <div className="mt-8 flex items-center justify-between border-t border-border pt-6">
                <Button variant="outline" onClick={goPrev} disabled={stepIndex === 0 || saving}>
                  Previous
                </Button>
                <div className="flex gap-2">
                  {!readOnly && (
                    <Button variant="outline" onClick={saveDraft} disabled={saving}>
                      Save Draft
                    </Button>
                  )}
                  {step !== "documents" ? (
                    <Button onClick={goNext} disabled={saving}>Next Step</Button>
                  ) : (
                    !readOnly && (
                      <Button onClick={submit} disabled={saving}>Submit Application</Button>
                    )
                  )}
                </div>
              </div>
            </main>
          </div>
        </div>
      </div>
    </div>
  );
};

// ---------- step components ----------

interface StepProps {
  form: FormState;
  update: (k: keyof FormState, v: string | null) => void;
  readOnly: boolean;
}

const BioStep = ({ form, update, readOnly }: StepProps) => (
  <>
    <SectionHeader icon={UserIcon} title="Bio-Data" />
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Full Name">
        <Input value={form.full_name} disabled={readOnly}
          onChange={(e) => update("full_name", e.target.value)} placeholder="John Doe" />
      </Field>
      <Field label="Email Address">
        <Input type="email" value={form.email} disabled={readOnly}
          onChange={(e) => update("email", e.target.value)} placeholder="john.doe@university.edu" />
      </Field>
      <Field label="Phone Number">
        <Input value={form.phone} disabled={readOnly}
          onChange={(e) => update("phone", e.target.value)} placeholder="+1 (555) 000-0000" />
      </Field>
    </div>
    <div className="rounded-lg border border-border bg-muted/40 p-4">
      <p className="text-sm font-medium text-foreground mb-3">Emergency Contact</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Contact Name">
          <Input value={form.emergency_contact_name} disabled={readOnly}
            onChange={(e) => update("emergency_contact_name", e.target.value)} />
        </Field>
        <Field label="Relation">
          <Input value={form.emergency_contact_relation} disabled={readOnly}
            onChange={(e) => update("emergency_contact_relation", e.target.value)}
            placeholder="e.g. Parent, Guardian" />
        </Field>
      </div>
    </div>
  </>
);

const AcademicStep = ({ form, update, readOnly }: StepProps) => (
  <>
    <SectionHeader icon={GraduationCap} title="Academic Information" />
    <Field label="University Name">
      <Input value={form.university_name} disabled={readOnly}
        onChange={(e) => update("university_name", e.target.value)} />
    </Field>
    <Field label="Degree Course">
      <Input value={form.degree_course} disabled={readOnly}
        onChange={(e) => update("degree_course", e.target.value)}
        placeholder="e.g. BSc Computer Science" />
    </Field>
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Faculty / Department">
        <Input value={form.faculty} disabled={readOnly}
          onChange={(e) => update("faculty", e.target.value)} />
      </Field>
      <Field label="Current Year / Level">
        <Select value={form.current_year} onValueChange={(v) => update("current_year", v)} disabled={readOnly}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {["Year 1", "Year 2", "Year 3", "Year 4", "Year 5", "Postgraduate"].map((y) => (
              <SelectItem key={y} value={y}>{y}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    </div>
    <Field label="GPA / Current Grade">
      <Input value={form.gpa} disabled={readOnly}
        onChange={(e) => update("gpa", e.target.value)} placeholder="e.g. 3.8 / 4.0" />
    </Field>
  </>
);

const PreferencesStep = ({ form, update, readOnly }: StepProps) => (
  <>
    <SectionHeader icon={Briefcase} title="Attachment Preferences" />
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Preferred Start Date">
        <Input type="date" value={form.preferred_start_date} disabled={readOnly}
          onChange={(e) => update("preferred_start_date", e.target.value)} />
      </Field>
      <Field label="Duration">
        <Select value={form.duration} onValueChange={(v) => update("duration", v)} disabled={readOnly}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {["1 Month", "2 Months", "3 Months", "4 Months", "6 Months", "12 Months"].map((d) => (
              <SelectItem key={d} value={d}>{d}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    </div>
    <Field label="Field of Interest">
      <Input value={form.field_of_interest} disabled={readOnly}
        onChange={(e) => update("field_of_interest", e.target.value)}
        placeholder="Select your specialization" />
    </Field>
  </>
);

interface DocumentsProps {
  form: FormState;
  onUploaded: (kind: "letter" | "cv", path: string) => void;
  uploadFile: (file: File, kind: "letter" | "cv") => Promise<string | null>;
  readOnly: boolean;
}

const DocumentsStep = ({ form, onUploaded, uploadFile, readOnly }: DocumentsProps) => {
  const [busy, setBusy] = useState<"letter" | "cv" | null>(null);

  const handle = async (file: File | undefined, kind: "letter" | "cv") => {
    if (!file) return;
    setBusy(kind);
    const path = await uploadFile(file, kind);
    if (path) onUploaded(kind, path);
    setBusy(null);
  };

  return (
    <>
      <SectionHeader icon={FileText} title="Document Upload" />

      <DropZone
        label="Attachment Letter"
        hint="Drag and drop your PDF/Doc here"
        accept=".pdf,.doc,.docx"
        currentPath={form.attachment_letter_path}
        busy={busy === "letter"}
        readOnly={readOnly}
        onFile={(f) => handle(f, "letter")}
      />
      <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
        <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
        <span>Note: Ensure your university seal is clearly visible on the attachment letter before uploading.</span>
      </div>

      <DropZone
        label="Curriculum Vitae (CV)"
        hint="Drag and drop your CV (PDF/Doc) here"
        accept=".pdf,.doc,.docx"
        currentPath={form.cv_path}
        busy={busy === "cv"}
        readOnly={readOnly}
        onFile={(f) => handle(f, "cv")}
      />
    </>
  );
};

const DropZone = ({
  label, hint, accept, currentPath, busy, readOnly, onFile,
}: {
  label: string; hint: string; accept: string;
  currentPath: string | null; busy: boolean; readOnly: boolean;
  onFile: (f: File | undefined) => void;
}) => {
  const fileName = currentPath?.split("/").pop();
  return (
    <div>
      <Label className="text-sm font-medium text-foreground">{label}</Label>
      <label
        className={`mt-2 flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-muted/30 px-6 py-8 text-center transition-colors ${
          readOnly ? "opacity-60" : "cursor-pointer hover:bg-muted/50 hover:border-primary/50"
        }`}
      >
        <UploadCloud className="h-8 w-8 text-muted-foreground" />
        <p className="text-sm text-foreground">
          {busy ? "Uploading…" : currentPath ? <>Replace file · <span className="text-muted-foreground">{fileName}</span></> : <>{hint}</>}
        </p>
        <p className="text-xs text-muted-foreground">Maximum file size: 10MB</p>
        <span className="mt-2 inline-flex items-center rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium">
          Browse Files
        </span>
        <input
          type="file" accept={accept} className="hidden" disabled={readOnly || busy}
          onChange={(e) => onFile(e.target.files?.[0])}
        />
      </label>
    </div>
  );
};

const SectionHeader = ({ icon: Icon, title }: { icon: typeof UserIcon; title: string }) => (
  <div className="flex items-center gap-2 pb-2 border-b border-border">
    <Icon className="h-5 w-5 text-primary" />
    <h2 className="text-base font-semibold text-foreground">{title}</h2>
  </div>
);

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="space-y-1.5">
    <Label className="text-xs font-medium text-muted-foreground">{label}</Label>
    {children}
  </div>
);

export default StudentAttachment;
