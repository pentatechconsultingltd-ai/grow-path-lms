/**
 * Test-case catalogue for the in-app QA page (/qa).
 *
 * Source of truth mirrors TEST_PLAN.md / TEST_CASES.csv at the repo root.
 * Each entry is one test case; statuses/notes are tracked per-tester in
 * localStorage by the TestCatalog page (this file stays static).
 */

export type TestType = "UI" | "Validation" | "Functional" | "Security";
export type TestPriority = "Critical" | "High" | "Medium" | "Low";

export interface TestCase {
  id: string;
  module: string;
  type: TestType;
  priority: TestPriority;
  title: string;
  expected: string;
}

// Compact tuple form keeps this readable: [id, module, type, priority, title, expected]
type Row = [string, string, TestType, TestPriority, string, string];

const ROWS: Row[] = [
  // UI checklist (apply per page)
  ["UI-01", "UI Checklist", "UI", "High", "Page loads without console errors", "Page loads; correct title/breadcrumb; no console errors"],
  ["UI-02", "UI Checklist", "UI", "High", "Header/sidebar/footer render", "Layout aligns; no overlap or overflow"],
  ["UI-03", "UI Checklist", "UI", "High", "Responsive layout", "No horizontal scroll/clipping at 375/768/1280px"],
  ["UI-04", "UI Checklist", "UI", "Medium", "Light & dark theme legible", "Adequate contrast; no invisible text/icons in either theme"],
  ["UI-05", "UI Checklist", "UI", "Medium", "Loading state", "Skeleton/spinner shown while fetching; no blank flash"],
  ["UI-06", "UI Checklist", "UI", "Medium", "Empty state", "Friendly message + CTA when no data"],
  ["UI-07", "UI Checklist", "UI", "High", "Error state", "Error message shown on fail; not a white screen"],
  ["UI-08", "UI Checklist", "UI", "High", "Navigation links", "All nav/sidebar links route correctly; active item highlighted"],
  ["UI-09", "UI Checklist", "UI", "Medium", "Button states", "Hover/focus/disabled states; spinner on async"],
  ["UI-10", "UI Checklist", "UI", "Medium", "Toasts", "Success/error toasts appear and auto-dismiss"],
  ["UI-11", "UI Checklist", "UI", "Medium", "Keyboard & focus", "Logical tab order; visible focus; dialogs trap focus and close on Esc"],
  ["UI-12", "UI Checklist", "UI", "Low", "Images/avatars", "Images load or show fallback; alt text present"],
  ["UI-13", "UI Checklist", "UI", "Low", "Long content", "Long text/many items wrap or paginate without breaking layout"],
  ["UI-14", "UI Checklist", "UI", "Medium", "Back/refresh", "Browser back/refresh keeps correct page & state"],

  // Data-entry / validation checklist (apply per form)
  ["DE-01", "Data Entry Checklist", "Validation", "High", "Required fields", "Empty required fields blocked with inline error"],
  ["DE-02", "Data Entry Checklist", "Validation", "High", "No double-submit", "Submit guarded/disabled while saving"],
  ["DE-03", "Data Entry Checklist", "Validation", "High", "Email format", "Invalid email formats rejected"],
  ["DE-04", "Data Entry Checklist", "Validation", "High", "Password rules", "Min length and confirm-match enforced"],
  ["DE-05", "Data Entry Checklist", "Validation", "Medium", "Numeric fields", "Letters/invalid negatives rejected; boundary 0 handled"],
  ["DE-06", "Data Entry Checklist", "Validation", "Medium", "Max length", "Max-length respected (e.g. 200-char short description)"],
  ["DE-07", "Data Entry Checklist", "Validation", "Medium", "Whitespace", "Whitespace-only treated as empty; values trimmed"],
  ["DE-08", "Data Entry Checklist", "Validation", "High", "Duplicates", "Duplicate value handled (existing category/email)"],
  ["DE-09", "Data Entry Checklist", "Security", "High", "XSS/special chars", "Special chars/emoji handled; no broken HTML/XSS in rich text"],
  ["DE-10", "Data Entry Checklist", "Validation", "Medium", "Dropdowns", "Correct default; all options selectable"],
  ["DE-11", "Data Entry Checklist", "Validation", "Medium", "Date pickers", "Invalid/past ranges blocked; start <= end"],
  ["DE-12", "Data Entry Checklist", "Validation", "High", "File upload", "Only allowed types accepted; oversized rejected; preview shows"],
  ["DE-13", "Data Entry Checklist", "Validation", "Medium", "Cancel discards", "Cancel/close discards unsaved changes or warns"],
  ["DE-14", "Data Entry Checklist", "Validation", "High", "Success persistence", "Data persists; list refreshes; form resets/closes"],
  ["DE-15", "Data Entry Checklist", "Validation", "High", "Server error handling", "Friendly error; entered data not lost"],
  ["DE-16", "Data Entry Checklist", "Validation", "Medium", "Edit pre-populate", "Edit form pre-populates existing values correctly"],
  ["DE-17", "Data Entry Checklist", "Validation", "High", "Reload persistence", "Data still correct after reload (true persistence)"],

  // Authentication & onboarding
  ["AUTH-01", "Authentication", "Functional", "High", "Sign up valid", "Account created; lands on student dashboard"],
  ["AUTH-02", "Authentication", "Functional", "High", "Sign up duplicate email", "Clear already-exists error; no duplicate"],
  ["AUTH-03", "Authentication", "Functional", "High", "Sign up weak password", "Blocked with password rule message"],
  ["AUTH-04", "Authentication", "Functional", "High", "Login valid per role", "Routed to correct role dashboard"],
  ["AUTH-05", "Authentication", "Functional", "High", "Login invalid", "Generic auth error; no bypass"],
  ["AUTH-06", "Authentication", "Functional", "High", "Forgot password", "Reset email sent; link opens ResetPassword"],
  ["AUTH-07", "Authentication", "Functional", "High", "Reset password", "New password set; only new password works"],
  ["AUTH-08", "Authentication", "Functional", "High", "First-login password change", "Forced change before dashboard access"],
  ["AUTH-09", "Authentication", "Functional", "High", "Logout", "Session cleared; protected routes redirect to login"],
  ["AUTH-10", "Authentication", "Functional", "High", "Accept invitation valid", "Account provisioned with correct role/tenant"],
  ["AUTH-11", "Authentication", "Functional", "High", "Invitation invalid/expired/reused", "Error page; no account created"],
  ["AUTH-12", "Authentication", "Functional", "High", "Corporate self-join", "User added to correct corporate tenant"],
  ["AUTH-13", "Authentication", "Functional", "Medium", "Unsubscribe link", "Email preferences updated; confirmation shown"],
  ["AUTH-14", "Authentication", "Functional", "High", "Protected route logged out", "Redirect to login; return to intended page after"],
  ["AUTH-15", "Authentication", "Functional", "High", "Session persists on refresh", "Still logged in; role/tenant intact"],

  // Public site & catalogue
  ["PUB-01", "Public Site", "Functional", "High", "Home page renders", "Hero/video/plans/CTAs present; links work"],
  ["PUB-02", "Public Site", "Functional", "High", "Browse/filter/sort courses", "Results match query; counts correct"],
  ["PUB-03", "Public Site", "Functional", "Medium", "Course search", "Relevant results; empty state for no match"],
  ["PUB-04", "Public Site", "Functional", "Medium", "Categories page/navbar", "Catalogue filters correctly by category"],
  ["PUB-05", "Public Site", "Functional", "High", "Course detail", "Title/description/instructor/price/reviews/related render"],
  ["PUB-06", "Public Site", "Functional", "Medium", "Share/bookmark course", "Share link works; bookmark toggles and persists"],
  ["PUB-07", "Public Site", "Functional", "Medium", "Business audience pages", "Correct content; pricing tiers; Book Demo present"],
  ["PUB-08", "Public Site", "Functional", "High", "Book a demo", "Demo request submitted; appears in Admin Demo Requests"],
  ["PUB-09", "Public Site", "Functional", "Medium", "News list & detail", "Articles render; slugs resolve; back nav works"],
  ["PUB-10", "Public Site", "Functional", "Low", "Invalid route", "NotFound page shown"],
  ["PUB-11", "Public Site", "Functional", "High", "Unknown tenant subdomain", "TenantNotFound shown; no fall-through"],
  ["PUB-12", "Public Site", "Functional", "Low", "Status page", "Renders standalone without auth/layout"],

  // Enrolment, checkout & learning
  ["LRN-01", "Learning", "Functional", "High", "Enrol free course", "Enrolment recorded; appears under My Courses"],
  ["LRN-02", "Learning", "Functional", "High", "Checkout paid course", "Correct price; enrolment on completion"],
  ["LRN-03", "Learning", "Functional", "High", "Open course learning", "Curriculum/sidebar loads; first lesson selectable"],
  ["LRN-04", "Learning", "Functional", "High", "Video playback", "Plays/pauses; progress tracked"],
  ["LRN-05", "Learning", "Functional", "High", "Mark lesson complete", "Progress % updates; persists on reload"],
  ["LRN-06", "Learning", "Functional", "Medium", "Lesson resources", "Resources load/downloadable"],
  ["LRN-07", "Learning", "Functional", "Medium", "Lesson discussion", "Comment posts; appears; persists"],
  ["LRN-08", "Learning", "Functional", "High", "Take lesson quiz", "Questions render; submit scores correctly"],
  ["LRN-09", "Learning", "Functional", "High", "Quiz pass/fail", "Pass unlocks next/certificate; fail allows retry"],
  ["LRN-10", "Learning", "Functional", "Medium", "Course review", "Rating+text submitted; shows; affects average"],
  ["LRN-11", "Learning", "Functional", "High", "Certificate generation", "PDF generated with correct name/course/date"],
  ["LRN-12", "Learning", "Functional", "Medium", "Resume course", "Returns to last lesson/position"],
  ["LRN-13", "Learning", "Functional", "High", "Access non-enrolled course", "Blocked or prompted to enrol"],

  // Student dashboard
  ["STU-01", "Student", "Functional", "Medium", "Dashboard renders", "Greeting/stats/tabs/quick actions correct"],
  ["STU-02", "Student", "Functional", "High", "Enrolled courses grid", "Shows enrolled courses with progress"],
  ["STU-03", "Student", "Functional", "Medium", "Achievements/certificates", "Earned items shown; certificate downloadable"],
  ["STU-04", "Student", "Functional", "Low", "News feed/announcements", "Latest items shown"],
  ["STU-05", "Student", "Functional", "Medium", "Notification bell", "Unread count; opening marks read"],
  ["STU-06", "Student", "Functional", "Low", "Appointments", "Scheduled items render"],
  ["STU-07", "Student", "Functional", "High", "Profile edit", "Update name/avatar/details; persists"],
  ["STU-08", "Student", "Functional", "Medium", "Help & support chat", "Help opens; chat sends and responds"],

  // Instructor
  ["INS-01", "Instructor", "Functional", "Medium", "Dashboard stats", "Courses/students/earnings render"],
  ["INS-02", "Instructor", "Functional", "High", "Create course draft", "Title+Category required; saved as draft; routes to curriculum"],
  ["INS-03", "Instructor", "Functional", "High", "Submit for review", "Status under_review; instructor cannot publish"],
  ["INS-04", "Instructor", "Functional", "High", "Thumbnail upload", "image/* only; preview; stored; URL saved"],
  ["INS-05", "Instructor", "Functional", "Medium", "Add new category", "New category added and selected; reusable; duplicate de-dupes"],
  ["INS-06", "Instructor", "Functional", "Medium", "Outcomes/skills repeaters", "Add/remove rows; empties filtered on save"],
  ["INS-07", "Instructor", "Security", "High", "Rich text description", "Formatting saved; no script injection"],
  ["INS-08", "Instructor", "Functional", "High", "Curriculum builder", "Sections/lessons CRUD; drag-drop reorder persists"],
  ["INS-09", "Instructor", "Functional", "High", "Lesson editor", "Video/content/resources saved"],
  ["INS-10", "Instructor", "Functional", "High", "Quiz builder", "Create questions/answers; mark correct; save & reload"],
  ["INS-11", "Instructor", "Functional", "Medium", "Students list", "Enrolled students shown per course"],
  ["INS-12", "Instructor", "Functional", "Medium", "Invitations", "Send/track invitations"],
  ["INS-13", "Instructor", "Functional", "Medium", "Profile/settings", "Update bio/expertise; persists"],
  ["INS-14", "Instructor", "Functional", "Medium", "Instructor application", "Submitted; appears in Admin Instructor Applications"],

  // Super admin
  ["ADM-01", "Super Admin", "Functional", "Medium", "Dashboard metrics", "KPIs/charts render with real data"],
  ["ADM-02", "Super Admin", "Functional", "High", "Course approve/publish", "under_review to published transition works"],
  ["ADM-03", "Super Admin", "Functional", "High", "Users list & detail", "Search/filter; open detail; edit role/status"],
  ["ADM-04", "Super Admin", "Functional", "Medium", "Instructors management", "Manage instructors"],
  ["ADM-05", "Super Admin", "Functional", "High", "Instructor applications", "Approve/reject updates role/state + email"],
  ["ADM-06", "Super Admin", "Functional", "Medium", "Institutions list", "Manage institution members"],
  ["ADM-07", "Super Admin", "Functional", "High", "Create tenant", "Tenant created with org type/slug/admin user"],
  ["ADM-08", "Super Admin", "Functional", "High", "Tenant detail", "Edit tenant; view members; correct org config"],
  ["ADM-09", "Super Admin", "Functional", "Medium", "Plans management", "CRUD plans; reflected on pricing tiers"],
  ["ADM-10", "Super Admin", "Functional", "Medium", "Payments", "Payment records list/filter correctly"],
  ["ADM-11", "Super Admin", "Functional", "Medium", "Homepage CMS", "Edit homepage content; reflects on public Home"],
  ["ADM-12", "Super Admin", "Functional", "Medium", "News admin", "Create/edit/publish article; visible on /news"],
  ["ADM-13", "Super Admin", "Functional", "Medium", "Resources admin", "Upload/manage resources"],
  ["ADM-14", "Super Admin", "Functional", "High", "Reports", "Report generates; schedule saved; share link /r/:token works"],
  ["ADM-15", "Super Admin", "Functional", "Medium", "Audit log", "Actions logged with actor/time/detail"],
  ["ADM-16", "Super Admin", "Functional", "Medium", "Announcements", "Create announcement; reaches targeted audience"],
  ["ADM-17", "Super Admin", "Functional", "Medium", "Course assignment", "Assign courses to users/tenants"],
  ["ADM-18", "Super Admin", "Functional", "Medium", "Invitations + analytics", "Send invites; analytics & inviter breakdown accurate"],
  ["ADM-19", "Super Admin", "Functional", "Medium", "Settings", "Update platform settings; persist"],
  ["ADM-20", "Super Admin", "Functional", "Medium", "Demo requests", "View/manage incoming demo requests"],
  ["ADM-21", "Super Admin", "Security", "High", "Super admin on subdomain", "Bounced to root domain (SubdomainGate)"],

  // Tenant admin (run per org type)
  ["TEN-01", "Tenant Admin", "Functional", "Medium", "Overview", "Org-specific KPIs render"],
  ["TEN-02", "Tenant Admin", "Functional", "High", "Cohorts list + create", "Create cohort; required fields validated"],
  ["TEN-03", "Tenant Admin", "Functional", "High", "Cohort detail", "Members/courses/progress shown; add/remove members"],
  ["TEN-04", "Tenant Admin", "Functional", "High", "Trainees", "List/add trainees; status correct"],
  ["TEN-05", "Tenant Admin", "Functional", "High", "Users", "Manage org users/roles"],
  ["TEN-06", "Tenant Admin", "Functional", "High", "Membership requests", "Approve/reject; user added on approve"],
  ["TEN-07", "Tenant Admin", "Functional", "Medium", "Courses", "Org course catalogue/assignment"],
  ["TEN-08", "Tenant Admin", "Functional", "Medium", "Reports", "Org reports render/export"],
  ["TEN-09", "Tenant Admin", "Functional", "Medium", "Live classes", "Schedule/list live classes"],
  ["TEN-10", "Tenant Admin", "Functional", "Medium", "Settings", "Org settings & branding persist"],
  ["TEN-11", "Tenant Admin", "Functional", "Medium", "Billing (Corporate only)", "Plan/usage/invoices render"],
  ["TEN-12", "Tenant Admin", "Functional", "Low", "Help", "Org help content renders"],
  ["TEN-13", "Tenant Admin", "Security", "High", "Org-type isolation", "Institution admin cannot reach /corporate/* etc."],

  // Email & notifications
  ["EML-01", "Email", "Functional", "High", "Transactional emails", "Correct template renders and sends"],
  ["EML-02", "Email", "Functional", "Medium", "Email queue processing", "Queued emails dispatched; status updates"],
  ["EML-03", "Email", "Functional", "Medium", "Suppression/bounce", "Suppressed addresses not re-sent"],
  ["EML-04", "Email", "Functional", "Medium", "Unsubscribe respected", "Unsubscribed users excluded from marketing emails"],
  ["EML-05", "Email", "Functional", "Low", "Template preview", "Preview matches sent output"],

  // RBAC & tenant isolation (negative)
  ["RBAC-01", "Access Control", "Security", "High", "Student opens /admin", "Redirected/denied"],
  ["RBAC-02", "Access Control", "Security", "High", "Student opens /instructor", "Redirected/denied"],
  ["RBAC-03", "Access Control", "Security", "High", "Instructor opens /admin", "Denied"],
  ["RBAC-04", "Access Control", "Security", "High", "Instructor publish attempt", "Forced to Submit for Review only"],
  ["RBAC-05", "Access Control", "Security", "High", "Tenant admin opens /admin", "Denied"],
  ["RBAC-06", "Access Control", "Security", "Critical", "Cross-tenant data access", "Blocked; no cross-tenant leakage"],
  ["RBAC-07", "Access Control", "Security", "High", "Unauthenticated protected route", "Redirect to login"],
  ["RBAC-08", "Access Control", "Security", "High", "Expired/invalid session", "Treated as logged out"],
  ["RBAC-09", "Access Control", "Security", "Critical", "Direct query for other tenant rows", "Blocked by RLS"],
  ["RBAC-10", "Access Control", "Security", "High", "Manipulated invite/join token", "Rejected"],

  // Cross-cutting
  ["X-01", "Cross-cutting", "Functional", "Low", "Theme toggle persists", "Saved theme preference honoured across pages/reload"],
  ["X-02", "Cross-cutting", "Functional", "Low", "Route progress bar", "Appears/disappears correctly on navigation"],
  ["X-03", "Cross-cutting", "Functional", "Medium", "Lazy route loading", "Suspense fallback graceful; no error flash"],
  ["X-04", "Cross-cutting", "Functional", "Medium", "Deep-link while logged in", "Loads correct page/state"],
  ["X-05", "Cross-cutting", "Functional", "Medium", "Offline/slow network", "Graceful errors; retry possible"],
  ["X-06", "Cross-cutting", "Functional", "Medium", "Concurrent edits", "No silent overwrite; sane conflict handling"],
  ["X-07", "Cross-cutting", "Functional", "Medium", "Pagination/infinite scroll", "Loads next page; no duplicates"],
  ["X-08", "Cross-cutting", "Functional", "Medium", "PDF outputs", "Valid PDF; correct data (certificate/report)"],
  ["X-09", "Cross-cutting", "Functional", "Low", "Date/number/currency format", "Consistent and locale-correct (KES)"],
  ["X-10", "Cross-cutting", "Functional", "Medium", "Browser back/forward", "State remains consistent through a flow"],
];

export const TEST_CASES: TestCase[] = ROWS.map(
  ([id, module, type, priority, title, expected]) => ({ id, module, type, priority, title, expected }),
);

export const MODULES = Array.from(new Set(TEST_CASES.map((t) => t.module)));
export const TYPES: TestType[] = ["UI", "Validation", "Functional", "Security"];
export const PRIORITIES: TestPriority[] = ["Critical", "High", "Medium", "Low"];
