import { useState } from "react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { z } from "zod";

const schema = z.object({
  full_name: z.string().trim().min(2, "Full name is required").max(120),
  email: z.string().trim().email("Invalid email").max(200),
  phone: z.string().trim().max(40).optional(),
  expertise: z.string().trim().max(200).optional(),
  course_title: z.string().trim().min(3, "Course title is required").max(200),
  course_description: z.string().trim().min(20, "Tell us more about your course (min 20 chars)").max(2000),
  experience: z.string().trim().max(2000).optional(),
});

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}

const InstructorApplicationDialog = ({ open, onOpenChange }: Props) => {
  const [form, setForm] = useState({
    full_name: "", email: "", phone: "", expertise: "",
    course_title: "", course_description: "", experience: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const reset = () =>
    setForm({ full_name: "", email: "", phone: "", expertise: "", course_title: "", course_description: "", experience: "" });

  const handleSubmit = async () => {
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      toast({ title: "Please check your entries", description: parsed.error.errors[0]?.message, variant: "destructive" });
      return;
    }
    setSubmitting(true);
    const d = parsed.data;
    const { error } = await supabase.from("instructor_applications").insert({
      full_name: d.full_name,
      email: d.email.toLowerCase(),
      phone: d.phone || null,
      expertise: d.expertise || null,
      course_title: d.course_title,
      course_description: d.course_description,
      experience: d.experience || null,
    });
    setSubmitting(false);
    if (error) {
      toast({ title: "Submission failed", description: error.message, variant: "destructive" });
      return;
    }
    toast({
      title: "Application received",
      description: "Our team will review your proposal and email you sign-in credentials once approved.",
    });
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) reset(); }}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Apply to become an instructor</DialogTitle>
          <DialogDescription>
            Tell us about you and the course you'd like to teach. If approved, our admin team will email you sign-in credentials.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>Full name *</Label>
              <Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Jane Doe" />
            </div>
            <div>
              <Label>Email *</Label>
              <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="jane@example.com" />
            </div>
            <div>
              <Label>Phone</Label>
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+254 ..." />
            </div>
            <div>
              <Label>Area of expertise</Label>
              <Input value={form.expertise} onChange={(e) => setForm({ ...form, expertise: e.target.value })} placeholder="e.g. Data Science" />
            </div>
          </div>

          <div>
            <Label>Proposed course title *</Label>
            <Input value={form.course_title} onChange={(e) => setForm({ ...form, course_title: e.target.value })} placeholder="Intro to Machine Learning" />
          </div>

          <div>
            <Label>Course description *</Label>
            <Textarea
              rows={5}
              value={form.course_description}
              onChange={(e) => setForm({ ...form, course_description: e.target.value })}
              placeholder="Who is this course for? What will students learn? Outline modules / topics."
            />
          </div>

          <div>
            <Label>Teaching / professional experience</Label>
            <Textarea
              rows={3}
              value={form.experience}
              onChange={(e) => setForm({ ...form, experience: e.target.value })}
              placeholder="Briefly describe your relevant background."
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? "Submitting..." : "Submit application"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default InstructorApplicationDialog;
