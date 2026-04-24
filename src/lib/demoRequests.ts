import { supabase } from "@/integrations/supabase/client";
import { z } from "zod";

export type DemoUserType = "institution" | "ngo" | "corporate" | "individual";
export type DemoContactMethod = "email" | "phone" | "whatsapp";
export type DemoRequestStatus =
  | "pending"
  | "contacted"
  | "scheduled"
  | "completed"
  | "rejected";

export interface DemoRequest {
  id: string;
  user_type: DemoUserType;
  full_name: string;
  email: string;
  phone: string;
  organization_name: string | null;
  country: string;
  contact_method: DemoContactMethod;
  preferred_demo_date: string | null;
  message: string | null;
  extra_details: Record<string, unknown>;
  status: DemoRequestStatus;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
}

export const demoRequestSchema = z.object({
  user_type: z.enum(["institution", "ngo", "corporate", "individual"]),
  full_name: z.string().trim().min(2, "Name is required").max(200),
  email: z.string().trim().email("Enter a valid email").max(320),
  phone: z.string().trim().min(3, "Phone is required").max(40),
  organization_name: z.string().trim().max(200).optional().or(z.literal("")),
  country: z.string().trim().min(2, "Country is required").max(100),
  contact_method: z.enum(["email", "phone", "whatsapp"]),
  preferred_demo_date: z.date().optional().nullable(),
  message: z.string().trim().max(2000).optional().or(z.literal("")),
  extra_details: z.record(z.string(), z.any()).default({}),
});

export type DemoRequestInput = z.infer<typeof demoRequestSchema>;

export async function submitDemoRequest(input: DemoRequestInput) {
  const parsed = demoRequestSchema.parse(input);
  const payload = {
    user_type: parsed.user_type,
    full_name: parsed.full_name,
    email: parsed.email,
    phone: parsed.phone,
    organization_name: parsed.organization_name?.trim() || null,
    country: parsed.country,
    contact_method: parsed.contact_method,
    preferred_demo_date: parsed.preferred_demo_date
      ? parsed.preferred_demo_date.toISOString().slice(0, 10)
      : null,
    message: parsed.message?.trim() || null,
    extra_details: parsed.extra_details ?? {},
  };
  const { error } = await supabase.from("demo_requests").insert(payload);
  if (error) throw error;
}

export async function getAllDemoRequests(): Promise<DemoRequest[]> {
  const { data, error } = await supabase
    .from("demo_requests")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as DemoRequest[];
}

export async function updateRequestStatus(id: string, status: DemoRequestStatus) {
  const { error } = await supabase
    .from("demo_requests")
    .update({ status })
    .eq("id", id);
  if (error) throw error;
}

export async function assignRequestToAdmin(id: string, adminId: string | null) {
  const { error } = await supabase
    .from("demo_requests")
    .update({ assigned_to: adminId })
    .eq("id", id);
  if (error) throw error;
}

export const COUNTRIES = [
  "Kenya", "Uganda", "Tanzania", "Rwanda", "Ethiopia", "Nigeria", "Ghana",
  "South Africa", "Egypt", "Morocco", "United States", "United Kingdom",
  "Canada", "Germany", "France", "India", "United Arab Emirates", "Other",
];

export const USER_TYPE_LABEL: Record<DemoUserType, string> = {
  institution: "Institution",
  ngo: "NGO",
  corporate: "Corporate",
  individual: "Individual Learner",
};

export const STATUS_LABEL: Record<DemoRequestStatus, string> = {
  pending: "Pending",
  contacted: "Contacted",
  scheduled: "Scheduled",
  completed: "Completed",
  rejected: "Rejected",
};
