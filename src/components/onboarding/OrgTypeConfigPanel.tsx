import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, X, Upload } from "@/components/icons";

export type OrgType = "institution" | "corporate" | "ngo" | "individual";

export interface InstitutionCfg {
  semester_start?: string;
  semester_end?: string;
  term_name?: string;
  departments: { name: string; head: string }[];
  student_id_format?: string;
  accreditation_filename?: string | null;
}
export interface CorporateCfg {
  seat_count?: number;
  departments: { name: string }[];
  compliance_deadline?: string;
}
export interface NgoCfg {
  beneficiary_label?: string;
  donor_tags: string[];
  offline_packaging: boolean;
  languages: string[];
}
export interface IndividualCfg {
  learning_goal?: "certification" | "skills" | "career";
  self_paced: boolean;
  plan?: "free" | "pro" | "premium";
}

export type OrgConfig =
  | { type: "institution"; data: InstitutionCfg }
  | { type: "corporate"; data: CorporateCfg }
  | { type: "ngo"; data: NgoCfg }
  | { type: "individual"; data: IndividualCfg };

const defaults: Record<OrgType, any> = {
  institution: { departments: [] } as InstitutionCfg,
  corporate: { departments: [] } as CorporateCfg,
  ngo: { donor_tags: [], offline_packaging: false, languages: ["English"], beneficiary_label: "Beneficiary" } as NgoCfg,
  individual: { self_paced: true, plan: "free" } as IndividualCfg,
};

export function makeDefaultConfig(type: OrgType): any {
  return JSON.parse(JSON.stringify(defaults[type]));
}

export const OrgTypeConfigPanel = ({
  type,
  value,
  onChange,
}: {
  type: OrgType;
  value: any;
  onChange: (v: any) => void;
}) => {
  const set = (patch: any) => onChange({ ...value, ...patch });

  if (type === "institution") {
    const v: InstitutionCfg = value;
    return (
      <div className="rounded-lg border p-4 mt-4 space-y-4 bg-muted/20">
        <p className="text-sm font-semibold">Institution setup</p>
        <div className="grid sm:grid-cols-3 gap-3">
          <div><Label>Semester start</Label><Input type="date" value={v.semester_start ?? ""} onChange={(e) => set({ semester_start: e.target.value })} /></div>
          <div><Label>Semester end</Label><Input type="date" value={v.semester_end ?? ""} onChange={(e) => set({ semester_end: e.target.value })} /></div>
          <div><Label>Term name</Label><Input placeholder="Fall 2026" value={v.term_name ?? ""} onChange={(e) => set({ term_name: e.target.value })} /></div>
        </div>
        <div>
          <Label>Departments / Faculties</Label>
          <DepartmentsEditor
            items={v.departments}
            withHead
            onChange={(items) => set({ departments: items })}
          />
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <div><Label>Student ID format</Label><Input placeholder="STU-YYYY-###" value={v.student_id_format ?? ""} onChange={(e) => set({ student_id_format: e.target.value })} /></div>
          <div>
            <Label>Accreditation document (PDF)</Label>
            <label className="flex h-10 items-center gap-2 rounded-md border border-input bg-background px-3 text-sm cursor-pointer hover:bg-muted">
              <Upload className="h-4 w-4" />
              <span className="truncate">{v.accreditation_filename ?? "Upload PDF"}</span>
              <input type="file" accept="application/pdf" className="hidden" onChange={(e) => set({ accreditation_filename: e.target.files?.[0]?.name ?? null })} />
            </label>
          </div>
        </div>
      </div>
    );
  }

  if (type === "corporate") {
    const v: CorporateCfg = value;
    return (
      <div className="rounded-lg border p-4 mt-4 space-y-4 bg-muted/20">
        <p className="text-sm font-semibold">Corporate setup</p>
        <div className="grid sm:grid-cols-2 gap-3">
          <div><Label>Seat license count</Label><Input type="number" min={1} value={v.seat_count ?? ""} onChange={(e) => set({ seat_count: Number(e.target.value) })} /></div>
          <div><Label>Compliance deadline</Label><Input type="date" value={v.compliance_deadline ?? ""} onChange={(e) => set({ compliance_deadline: e.target.value })} /></div>
        </div>
        <div>
          <Label>Departments</Label>
          <DepartmentsEditor items={v.departments} onChange={(items) => set({ departments: items })} />
        </div>
      </div>
    );
  }

  if (type === "ngo") {
    const v: NgoCfg = value;
    return (
      <div className="rounded-lg border p-4 mt-4 space-y-4 bg-muted/20">
        <p className="text-sm font-semibold">NGO / Org setup</p>
        <div><Label>Beneficiary label</Label><Input placeholder="Beneficiary, Member..." value={v.beneficiary_label ?? ""} onChange={(e) => set({ beneficiary_label: e.target.value })} /></div>
        <div>
          <Label>Donor / grant tags</Label>
          <TagInput tags={v.donor_tags} onChange={(t) => set({ donor_tags: t })} placeholder="Add donor and press Enter" />
        </div>
        <div className="flex items-center justify-between rounded-md border p-3">
          <div><p className="text-sm font-medium">Enable offline course packaging</p><p className="text-xs text-muted-foreground">Allow exporting courses for low-connectivity learners.</p></div>
          <Switch checked={v.offline_packaging} onCheckedChange={(c) => set({ offline_packaging: c })} />
        </div>
        <div>
          <Label>Languages supported</Label>
          <TagInput tags={v.languages} onChange={(t) => set({ languages: t })} placeholder="English, Swahili..." />
        </div>
      </div>
    );
  }

  // individual
  const v: IndividualCfg = value;
  return (
    <div className="rounded-lg border p-4 mt-4 space-y-4 bg-muted/20">
      <p className="text-sm font-semibold">Individual learner setup</p>
      <div>
        <Label>Learning goal</Label>
        <div className="grid grid-cols-3 gap-2 mt-1">
          {(["certification", "skills", "career"] as const).map((g) => (
            <button key={g} type="button" onClick={() => set({ learning_goal: g })}
              className={`p-3 rounded-md border-2 text-sm capitalize ${v.learning_goal === g ? "border-primary bg-primary/5" : "border-border"}`}>
              {g === "career" ? "Career path" : g}
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-between rounded-md border p-3">
        <div><p className="text-sm font-medium">Self-paced learning</p><p className="text-xs text-muted-foreground">No instructor schedule, learn anytime.</p></div>
        <Switch checked={v.self_paced} onCheckedChange={(c) => set({ self_paced: c })} />
      </div>
      <div>
        <Label>Subscription plan</Label>
        <div className="grid grid-cols-3 gap-2 mt-1">
          {(["free", "pro", "premium"] as const).map((p) => (
            <button key={p} type="button" onClick={() => set({ plan: p })}
              className={`p-3 rounded-md border-2 text-sm capitalize ${v.plan === p ? "border-primary bg-primary/5" : "border-border"}`}>
              {p}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

const DepartmentsEditor = ({ items, withHead, onChange }: { items: any[]; withHead?: boolean; onChange: (i: any[]) => void }) => {
  const [name, setName] = useState("");
  const [head, setHead] = useState("");
  const add = () => {
    if (!name.trim()) return;
    onChange([...items, withHead ? { name: name.trim(), head: head.trim() } : { name: name.trim() }]);
    setName(""); setHead("");
  };
  return (
    <div className="space-y-2 mt-1">
      <div className="flex gap-2">
        <Input placeholder="Department name" value={name} onChange={(e) => setName(e.target.value)} />
        {withHead && <Input placeholder="Head email/name" value={head} onChange={(e) => setHead(e.target.value)} />}
        <Button type="button" variant="outline" onClick={add}><Plus className="h-4 w-4" /></Button>
      </div>
      {items.length > 0 && (
        <div className="rounded border divide-y">
          {items.map((d, i) => (
            <div key={i} className="flex items-center justify-between p-2 text-sm">
              <span>{d.name}{withHead && d.head ? ` · ${d.head}` : ""}</span>
              <button type="button" onClick={() => onChange(items.filter((_, j) => j !== i))} className="text-muted-foreground hover:text-destructive">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const TagInput = ({ tags, onChange, placeholder }: { tags: string[]; onChange: (t: string[]) => void; placeholder?: string }) => {
  const [v, setV] = useState("");
  return (
    <div className="space-y-2 mt-1">
      <Input value={v} placeholder={placeholder}
        onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && v.trim()) { e.preventDefault(); onChange([...tags, v.trim()]); setV(""); }
        }} />
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {tags.map((t, i) => (
            <Badge key={i} variant="secondary" className="gap-1">
              {t}<button type="button" onClick={() => onChange(tags.filter((_, j) => j !== i))}><X className="h-3 w-3" /></button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
};
