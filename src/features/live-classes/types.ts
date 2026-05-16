export type LiveProvider = "zoom" | "meet" | "other";

export interface LiveSessionRecurrence {
  kind: "none" | "weekly" | "count";
  days?: number[];        // 0-6 (Sun..Sat) for weekly
  occurrences?: number;   // total instances for count
  until?: string;         // ISO date for weekly end
}

export interface LiveSession {
  id: string;
  tenant_id: string;
  course_id: string | null;
  title: string;
  starts_at: string;          // ISO timestamptz
  duration_minutes: number;
  seat_limit: number | null;
  meeting_url: string;
  provider: LiveProvider;
  recurrence: LiveSessionRecurrence;
  series_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface LiveAttendee {
  id: string;
  session_id: string;
  user_id: string;
  source: "direct" | "cohort";
  cohort_id: string | null;
  assigned_at: string;
  attended: boolean | null;
  marked_by: string | null;
  marked_at: string | null;
}

export interface LiveClassesScope {
  tenantId: string;
  basePath: string;     // e.g. "/corporate"
  dashboardLabel: string; // e.g. "Corporate"
  /** Optional inline explainer card shown when no sessions exist at all. */
  emptyHelp?: import("react").ReactNode;
}
