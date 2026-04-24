import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { CalendarIcon, CheckCircle2, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import {
  COUNTRIES,
  DemoUserType,
  USER_TYPE_LABEL,
  demoRequestSchema,
  submitDemoRequest,
  type DemoRequestInput,
} from "@/lib/demoRequests";

interface BookDemoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userType: DemoUserType;
  /** Tailwind class for the accent color, e.g. 'bg-blue-600 hover:bg-blue-700' */
  accentClass?: string;
  ctaLabel?: string;
}

const accentByType: Record<DemoUserType, string> = {
  institution: "bg-blue-600 hover:bg-blue-700 text-white",
  ngo: "bg-emerald-600 hover:bg-emerald-700 text-white",
  corporate: "bg-slate-900 hover:bg-slate-800 text-white",
  individual: "bg-purple-600 hover:bg-purple-700 text-white",
};

export default function BookDemoDialog({
  open,
  onOpenChange,
  userType,
  accentClass,
  ctaLabel = "Submit Request",
}: BookDemoDialogProps) {
  const [submitted, setSubmitted] = useState(false);
  const accent = accentClass ?? accentByType[userType];

  const form = useForm<DemoRequestInput>({
    resolver: zodResolver(demoRequestSchema),
    defaultValues: {
      user_type: userType,
      full_name: "",
      email: "",
      phone: "",
      organization_name: "",
      country: "",
      contact_method: "email",
      preferred_demo_date: null,
      message: "",
      extra_details: {},
    },
  });

  // Reset on open & sync userType
  useEffect(() => {
    if (open) {
      setSubmitted(false);
      form.reset({
        user_type: userType,
        full_name: "",
        email: "",
        phone: "",
        organization_name: "",
        country: "",
        contact_method: "email",
        preferred_demo_date: null,
        message: "",
        extra_details: {},
      });
    }
  }, [open, userType, form]);

  const conditionalFields = useMemo(
    () => getConditionalFields(userType),
    [userType],
  );

  const onSubmit = async (values: DemoRequestInput) => {
    try {
      // Pull conditional fields from form state into extra_details
      const extra: Record<string, unknown> = {};
      conditionalFields.forEach((f) => {
        const v = (form.getValues(`extra_details.${f.key}` as never) as unknown) ??
          (values.extra_details as Record<string, unknown>)?.[f.key];
        if (v !== undefined && v !== "") extra[f.key] = v;
      });

      await submitDemoRequest({ ...values, extra_details: extra });
      setSubmitted(true);
      toast.success("Demo request submitted!");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not submit request";
      toast.error(msg);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        {submitted ? (
          <SuccessView onClose={() => onOpenChange(false)} accent={accent} />
        ) : (
          <>
            <DialogHeader>
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "inline-flex h-8 w-8 items-center justify-center rounded-full",
                    accent,
                  )}
                >
                  <Sparkles className="h-4 w-4" />
                </span>
                <DialogTitle className="text-2xl">
                  Book a Demo — {USER_TYPE_LABEL[userType]}
                </DialogTitle>
              </div>
              <DialogDescription>
                Tell us about your needs and we&apos;ll reach out within one business
                day.
              </DialogDescription>
            </DialogHeader>

            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-6 pt-2"
              >
                {/* Section 1: About you */}
                <Section title="About you">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="full_name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full name *</FormLabel>
                          <FormControl>
                            <Input placeholder="Jane Doe" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email *</FormLabel>
                          <FormControl>
                            <Input
                              type="email"
                              placeholder="you@example.com"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone *</FormLabel>
                          <FormControl>
                            <Input placeholder="+254 700 000 000" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="country"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Country *</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            value={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select country" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {COUNTRIES.map((c) => (
                                <SelectItem key={c} value={c}>
                                  {c}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="organization_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>
                          Organization name{" "}
                          {userType === "individual" && (
                            <span className="text-muted-foreground text-xs font-normal">
                              (optional)
                            </span>
                          )}
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder={
                              userType === "individual"
                                ? "Optional"
                                : "Your organization"
                            }
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </Section>

                {/* Section 2: Conditional fields */}
                {conditionalFields.length > 0 && (
                  <Section title={conditionalSectionTitle(userType)}>
                    <div className="grid gap-4 sm:grid-cols-2">
                      {conditionalFields.map((f) => (
                        <FormField
                          key={f.key}
                          control={form.control}
                          name={`extra_details.${f.key}` as never}
                          render={({ field }) => (
                            <FormItem
                              className={cn(
                                f.fullWidth && "sm:col-span-2",
                              )}
                            >
                              <FormLabel>{f.label}</FormLabel>
                              {f.type === "select" ? (
                                <Select
                                  onValueChange={field.onChange as (v: string) => void}
                                  value={(field.value as string) ?? ""}
                                >
                                  <FormControl>
                                    <SelectTrigger>
                                      <SelectValue
                                        placeholder={`Select ${f.label.toLowerCase()}`}
                                      />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {f.options!.map((opt) => (
                                      <SelectItem key={opt} value={opt}>
                                        {opt}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              ) : (
                                <FormControl>
                                  <Input
                                    type={f.type}
                                    placeholder={f.placeholder}
                                    value={(field.value as string | number) ?? ""}
                                    onChange={field.onChange}
                                  />
                                </FormControl>
                              )}
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      ))}
                    </div>
                  </Section>
                )}

                {/* Section 3: Scheduling */}
                <Section title="Scheduling & contact">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="contact_method"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Preferred contact method *</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            value={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="email">Email</SelectItem>
                              <SelectItem value="phone">Phone</SelectItem>
                              <SelectItem value="whatsapp">WhatsApp</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="preferred_demo_date"
                      render={({ field }) => (
                        <FormItem className="flex flex-col">
                          <FormLabel>Preferred demo date</FormLabel>
                          <Popover>
                            <PopoverTrigger asChild>
                              <FormControl>
                                <Button
                                  type="button"
                                  variant="outline"
                                  className={cn(
                                    "h-10 justify-start text-left font-normal",
                                    !field.value && "text-muted-foreground",
                                  )}
                                >
                                  <CalendarIcon className="mr-2 h-4 w-4" />
                                  {field.value
                                    ? format(field.value, "PPP")
                                    : "Pick a date"}
                                </Button>
                              </FormControl>
                            </PopoverTrigger>
                            <PopoverContent
                              className="w-auto p-0"
                              align="start"
                            >
                              <Calendar
                                mode="single"
                                selected={field.value ?? undefined}
                                onSelect={(d) => field.onChange(d ?? null)}
                                disabled={(date) => date < new Date(Date.now() - 86_400_000)}
                                initialFocus
                                className="p-3 pointer-events-auto"
                              />
                            </PopoverContent>
                          </Popover>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="message"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Message / notes</FormLabel>
                        <FormControl>
                          <Textarea
                            rows={4}
                            placeholder="Anything else we should know?"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </Section>

                <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => onOpenChange(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={form.formState.isSubmitting}
                    className={cn("min-w-[160px]", accent)}
                  >
                    {form.formState.isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Submitting…
                      </>
                    ) : (
                      ctaLabel
                    )}
                  </Button>
                </div>
              </form>
            </Form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-4 rounded-xl border border-border/60 bg-card/50 p-5 shadow-sm">
      <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </h3>
      <div className="space-y-4">{children}</div>
    </div>
  );
}

function SuccessView({ onClose, accent }: { onClose: () => void; accent: string }) {
  return (
    <div className="py-8 text-center">
      <div
        className={cn(
          "mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full",
          accent,
        )}
      >
        <CheckCircle2 className="h-8 w-8" />
      </div>
      <h2 className="text-2xl font-semibold">Request received 🎉</h2>
      <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
        Thanks for reaching out. Our team will contact you within one business day
        using your preferred contact method.
      </p>
      <Button onClick={onClose} className={cn("mt-6", accent)}>
        Done
      </Button>
    </div>
  );
}

// ---- Conditional field configuration ----

interface ConditionalField {
  key: string;
  label: string;
  type: "text" | "number" | "select";
  options?: string[];
  placeholder?: string;
  fullWidth?: boolean;
}

function conditionalSectionTitle(userType: DemoUserType) {
  switch (userType) {
    case "institution":
      return "Institution details";
    case "ngo":
      return "Program details";
    case "corporate":
      return "Company details";
    case "individual":
      return "Learning preferences";
  }
}

function getConditionalFields(userType: DemoUserType): ConditionalField[] {
  switch (userType) {
    case "institution":
      return [
        {
          key: "institution_type",
          label: "Type",
          type: "select",
          options: ["University", "TVET", "College"],
        },
        {
          key: "students_count",
          label: "Number of students",
          type: "number",
          placeholder: "e.g. 1500",
        },
        {
          key: "existing_lms",
          label: "Existing LMS?",
          type: "select",
          options: ["Yes", "No"],
          fullWidth: true,
        },
      ];
    case "ngo":
      return [
        {
          key: "focus_area",
          label: "Focus area",
          type: "select",
          options: [
            "Education",
            "Health",
            "Agriculture",
            "Climate",
            "Livelihoods",
            "Other",
          ],
        },
        {
          key: "beneficiaries_count",
          label: "Number of beneficiaries",
          type: "number",
          placeholder: "e.g. 500",
        },
        {
          key: "regions",
          label: "Regions of operation",
          type: "text",
          placeholder: "e.g. Nairobi, Kisumu",
          fullWidth: true,
        },
      ];
    case "corporate":
      return [
        {
          key: "industry",
          label: "Industry",
          type: "text",
          placeholder: "e.g. Fintech",
        },
        {
          key: "company_size",
          label: "Company size",
          type: "select",
          options: ["1–10", "11–50", "51–200", "200+"],
        },
        {
          key: "training_goal",
          label: "Training goal",
          type: "select",
          options: ["Onboarding", "Upskilling", "Compliance"],
          fullWidth: true,
        },
      ];
    case "individual":
      return [
        {
          key: "area_of_interest",
          label: "Area of interest",
          type: "select",
          options: [
            "Data Science",
            "Web Development",
            "AI / Machine Learning",
            "Cybersecurity",
            "Cloud / DevOps",
            "Product / Design",
            "Other",
          ],
        },
        {
          key: "experience_level",
          label: "Experience level",
          type: "select",
          options: ["Beginner", "Intermediate", "Advanced"],
        },
      ];
  }
}
