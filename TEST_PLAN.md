# Grow-Path LMS — Test Plan (UI, Data Entry & Functional)

**Project:** Grow-Path LMS (multi-tenant Learning Management System)
**Document version:** 1.0
**Date:** 2026-06-05
**Prepared for:** Manual / exploratory QA before release

---

## 1. Introduction

This test plan covers **UI**, **data-entry / validation**, and **functional** testing of the Grow-Path LMS. The system is a multi-tenant LMS where a public marketing site and a course catalogue sit in front of role-based dashboards for four organisation types.

### 1.1 System under test — quick technical summary

| Area | Detail |
|------|--------|
| Frontend | React 18 + TypeScript, Vite, React Router v6 (lazy/code-split routes) |
| UI library | shadcn/ui (Radix primitives) + Tailwind CSS, dark/light theme |
| Forms | react-hook-form + Zod, TipTap rich-text editor |
| Data / state | Supabase JS client, TanStack React Query |
| Backend | Supabase: Postgres (+RLS), Auth, Storage, Edge Functions, email queue |
| Tenancy | Subdomain-based (`slug.cloudproject.click`); root domain = super admin |
| Charts / docs | Recharts, jsPDF (certificates & reports) |

### 1.2 Roles

| Role | Lands on | Notes |
|------|----------|-------|
| `super_admin` | `/admin/*` | Platform owner; runs on the root domain only |
| `tenant_admin` | `/institution`, `/corporate`, `/ngo`, `/individual` `/*` | Org admin; dashboard differs per org type |
| `instructor` | `/instructor/*` | Creates/manages courses; cannot self-publish |
| `student` / trainee | `/dashboard`, `/trainee/dashboard` | Learner |

---

## 2. Scope

### 2.1 In scope
- All public pages, auth flows, and the four role dashboards
- UI rendering, responsiveness, theming, navigation, empty/loading/error states
- Data entry: every create/edit form, validation rules, file uploads
- Core functionality: enrolment, learning, quizzes, certificates, invitations, cohorts, reports, announcements, email flows
- Role-based access control (RBAC) and tenant isolation
- Cross-browser & responsive behaviour

### 2.2 Out of scope
- Load / performance / stress testing (note separately if needed)
- Penetration / formal security audit (basic RBAC checks are in scope)
- Third-party infrastructure (Supabase uptime, email-provider deliverability internals)

---

## 3. Test environment & data

### 3.1 Environments
| Env | URL pattern | Purpose |
|-----|-------------|---------|
| Local | `localhost:8080` (`npm run dev`) | Dev smoke checks |
| Staging | root + `<tenant>.<staging-domain>` | Full test pass |

### 3.2 Browsers / devices
- Chrome, Edge, Firefox, Safari (latest)
- Responsive breakpoints: mobile (375px), tablet (768px), desktop (1280px+)
- Light **and** dark theme on every screen

### 3.3 Required test accounts & data
- 1 × super_admin (root domain)
- 1 × tenant_admin per org type: Institution, Corporate, NGO, Individual
- 1 × instructor, 2 × students (one enrolled, one fresh)
- At least one tenant of each org type with a known subdomain slug
- ≥3 courses: draft, under_review, published; ≥1 with a quiz, video lessons, resources
- A pending invitation token and a corporate-join token
- A demo request and an instructor application record

---

## 4. Test approach

1. **Smoke pass** — app loads, login works for each role, dashboards render.
2. **UI pass** — per screen: layout, responsiveness, theme, navigation, states (loading / empty / error), accessibility basics.
3. **Data-entry pass** — every form: required fields, formats, boundaries, invalid input, persistence.
4. **Functional pass** — end-to-end workflows per role.
5. **RBAC & tenant-isolation pass** — negative access checks.
6. **Regression** — re-run failed/blocked cases after fixes.

### 4.1 Defect severity
| Sev | Meaning |
|-----|---------|
| S1 Critical | Blocks core flow / data loss / security breach (e.g. cross-tenant data leak) |
| S2 High | Major feature broken, no workaround |
| S3 Medium | Feature works with workaround / wrong validation |
| S4 Low | Cosmetic / copy / minor UI |

### 4.2 Test-case status legend
`Pass` · `Fail` · `Blocked` · `Not Run` · `N/A`

---

## 5. UI test cases (apply to every screen)

Use this as a **checklist per page** (record once per page in the matrix at §11).

| ID | Check |
|----|-------|
| UI-01 | Page loads without console errors; correct page title / breadcrumb |
| UI-02 | Header, sidebar, footer render and align; no overlap/overflow |
| UI-03 | Responsive: no horizontal scroll or clipping at 375 / 768 / 1280 px |
| UI-04 | Light & dark theme both legible (contrast, no invisible text/icons) |
| UI-05 | Loading state shown while data fetches (skeleton/spinner), not a blank flash |
| UI-06 | Empty state shows friendly message + CTA when no data |
| UI-07 | Error state (network/permission fail) shows a message, not a white screen |
| UI-08 | All nav links / sidebar items route to the correct page; active item highlighted |
| UI-09 | Buttons/icons have hover, focus, and disabled states; spinner on async actions |
| UI-10 | Toasts appear for success/error and auto-dismiss |
| UI-11 | Keyboard: tab order logical, focus visible, dialogs trap focus & close on Esc |
| UI-12 | Images/avatars/thumbnails load or show a fallback; alt text present |
| UI-13 | Long text / many items wrap or paginate gracefully (no layout break) |
| UI-14 | Back button / browser refresh keeps you on the right page & state |

---

## 6. Data-entry & validation test cases (apply to every form)

Use as a **checklist per form**.

| ID | Check |
|----|-------|
| DE-01 | Required fields blocked when empty; clear inline error message |
| DE-02 | Submit disabled / guarded while saving (no double-submit) |
| DE-03 | Email fields reject invalid formats (`a@`, `a@b`, spaces) |
| DE-04 | Password rules enforced (min length, confirm-match where present) |
| DE-05 | Numeric fields (e.g. price) reject letters, negatives where invalid; boundary 0 |
| DE-06 | Max-length respected (e.g. short description 200 chars) — counter/trim works |
| DE-07 | Whitespace-only input treated as empty; values trimmed before save |
| DE-08 | Duplicate values handled (e.g. existing category / email already registered) |
| DE-09 | Special chars & emoji accepted/escaped; **no broken HTML / XSS** in rich text |
| DE-10 | Dropdowns/selects: default value correct, all options selectable |
| DE-11 | Date pickers: invalid/past ranges blocked where required (start ≤ end) |
| DE-12 | File upload: only allowed types (image/* for thumbnails); oversized rejected; preview shows |
| DE-13 | Cancel / close discards unsaved changes (or warns) — no accidental save |
| DE-14 | On success: data persists, list refreshes, form resets/closes |
| DE-15 | On server error: friendly message shown, entered data not lost |
| DE-16 | Edit form pre-populates with existing values correctly |
| DE-17 | Reload after save: data still correct (true persistence, not optimistic only) |

---

## 7. Functional test cases by module

> Columns to fill in the execution sheet: **Steps · Test data · Expected result · Actual · Status · Sev**. Expected results are written below; record actuals during execution.

### 7.1 Authentication & onboarding

| ID | Scenario | Expected result |
|----|----------|-----------------|
| AUTH-01 | Sign up (AuthDialog, signup tab) with valid data | Account created, confirmation/redirect; lands on student dashboard |
| AUTH-02 | Sign up with already-registered email | Clear "already exists" error; no duplicate |
| AUTH-03 | Sign up with weak/short password | Blocked with rule message |
| AUTH-04 | Login valid credentials per role | Routed to the correct role dashboard |
| AUTH-05 | Login wrong password / unknown email | Generic auth error; no lockout bypass |
| AUTH-06 | Forgot password → email → reset link | Reset email sent; link opens ResetPassword |
| AUTH-07 | Reset password sets new password | Can log in with new password only |
| AUTH-08 | First-login password change (tenant user) | Forced change before reaching dashboard |
| AUTH-09 | Logout | Session cleared; protected routes redirect to login |
| AUTH-10 | Accept invitation `/invite/:token` (valid) | Account provisioned with correct role/tenant |
| AUTH-11 | Invitation token invalid / expired / reused | Error page; no account created |
| AUTH-12 | Corporate self-join `/join/:token` | User added to correct corporate tenant |
| AUTH-13 | Unsubscribe link `/unsubscribe` | Email preferences updated; confirmation shown |
| AUTH-14 | Protected route while logged out | Redirect to login, return to intended page after |
| AUTH-15 | Session persists across refresh | Still logged in; role/tenant intact |

### 7.2 Public site & course catalogue

| ID | Scenario | Expected result |
|----|----------|-----------------|
| PUB-01 | Home page loads; hero, video, plans, CTAs render | All sections present, links work |
| PUB-02 | Browse Courses; filter/search/sort | Results match query; counts correct |
| PUB-03 | Course search (`useCourseSearch`) | Relevant results; empty state for no match |
| PUB-04 | Categories page & category navbar | Filters catalogue correctly |
| PUB-05 | Course detail page | Title, description, instructor, price, reviews, related courses render |
| PUB-06 | Share course / bookmark (when logged in) | Share link works; bookmark toggles & persists |
| PUB-07 | Business audience pages (Institutions/NGOs/Corporates/Individuals) | Correct content; pricing tiers; Book Demo |
| PUB-08 | Book a demo (BookDemoDialog) | Demo request submitted; appears in Admin → Demo Requests |
| PUB-09 | News list & news detail | Articles render; slugs resolve; back nav works |
| PUB-10 | Invalid route | NotFound page shown |
| PUB-11 | Unknown tenant subdomain | TenantNotFound page (no fall-through) |
| PUB-12 | `/status` page | Renders standalone without auth/layout |

### 7.3 Enrolment, checkout & learning

| ID | Scenario | Expected result |
|----|----------|-----------------|
| LRN-01 | Enrol in a free course | Enrolment recorded; appears under My Courses |
| LRN-02 | Checkout a paid course `/checkout/:courseId` | Price shown correctly; enrolment on completion |
| LRN-03 | Open Course Learning `/course/:courseId/learn` | Curriculum/sidebar loads; first lesson selectable |
| LRN-04 | Video player playback | Plays/pauses; progress tracked |
| LRN-05 | Mark lesson complete | Progress % updates; persists on reload |
| LRN-06 | Lesson resources | Downloadable/visible resources load |
| LRN-07 | Lesson discussion | Post comment; appears; persists |
| LRN-08 | Take lesson quiz (LessonQuiz) | Questions render; submit scores correctly |
| LRN-09 | Quiz pass/fail handling | Pass unlocks next/ certificate; fail allows retry per rules |
| LRN-10 | Course review | Submit rating + text; shows in reviews; affects average |
| LRN-11 | Certificate generation on completion | Certificate (jsPDF) generated with correct name/course/date |
| LRN-12 | Resume course | Returns to last lesson/position |
| LRN-13 | Access a course not enrolled in | Blocked / prompted to enrol |

### 7.4 Student dashboard

| ID | Scenario | Expected result |
|----|----------|-----------------|
| STU-01 | Dashboard hero, tabs, quick actions render | Correct greeting & stats |
| STU-02 | Enrolled courses grid | Shows enrolled courses with progress |
| STU-03 | Achievements / certificates list | Earned items shown; certificate downloadable |
| STU-04 | News feed / announcements | Latest items shown |
| STU-05 | Notification bell | Unread count; opening marks read |
| STU-06 | Appointments | Scheduled items render |
| STU-07 | Profile edit (StudentProfile) | Update name/avatar/details; persists (see §6) |
| STU-08 | Help & Support / Support chat | Help content opens; chat sends & responds |

### 7.5 Instructor

| ID | Scenario | Expected result |
|----|----------|-----------------|
| INS-01 | Instructor dashboard stats | Courses/students/earnings render |
| INS-02 | Create course (draft) | Title+Category required; saves as **draft**; routes to curriculum |
| INS-03 | Create course → "Submit for Review" | Status = **under_review** (instructors cannot publish) |
| INS-04 | Thumbnail upload | image/* only; preview; stored; URL saved |
| INS-05 | Add new category via dialog | New category added & selected; reusable later; duplicate de-dupes |
| INS-06 | Learning outcomes / skills repeaters | Add/remove rows; empties filtered out on save |
| INS-07 | Rich text description | Formatting saved; no script injection (DE-09) |
| INS-08 | Curriculum builder (sections/lessons, drag-drop) | Reorder persists; lessons CRUD works |
| INS-09 | Lesson editor dialog | Video/content/resources saved |
| INS-10 | Quiz builder | Create questions/answers; mark correct; save & reload |
| INS-11 | Instructor students list | Enrolled students shown per course |
| INS-12 | Instructor invitations | Send/track invitations |
| INS-13 | Instructor profile/settings | Update bio/expertise; persists |
| INS-14 | Instructor application (apply to be instructor) | Submitted; appears in Admin → Instructor Applications |

### 7.6 Super-admin

| ID | Scenario | Expected result |
|----|----------|-----------------|
| ADM-01 | Admin dashboard metrics | KPIs/charts render with real data |
| ADM-02 | Courses management (approve/publish/unpublish) | under_review → published transition works |
| ADM-03 | Users list + user detail | Search/filter; open detail; edit role/status |
| ADM-04 | Instructors list | Manage instructors (admin-instructor-manage) |
| ADM-05 | Instructor applications (approve/reject) | Decision updates applicant role/state + email |
| ADM-06 | Institutions list | Manage institution members |
| ADM-07 | Tenants: create new tenant (`/admin/tenants/new`) | Tenant created with org type, slug, admin user |
| ADM-08 | Tenant detail | Edit tenant; view members; correct org config |
| ADM-09 | Plans management | CRUD plans; reflected on pricing tiers |
| ADM-10 | Payments | Payment records list/filter correctly |
| ADM-11 | Homepage CMS | Edit homepage content; reflects on public Home |
| ADM-12 | News admin | Create/edit/publish article; visible on /news |
| ADM-13 | Resources admin | Upload/manage resources |
| ADM-14 | Reports (generate/schedule/share/public) | Report generates; schedule saved; share link `/r/:token` works |
| ADM-15 | Audit log | Actions logged with actor/time/detail |
| ADM-16 | Announcements | Create announcement; reaches targeted audience |
| ADM-17 | Course assignment | Assign course(s) to users/tenants |
| ADM-18 | Invitations + analytics | Send invites; analytics & inviter breakdown accurate |
| ADM-19 | Settings | Update platform settings; persist |
| ADM-20 | Demo requests | View/manage incoming demo requests |
| ADM-21 | Super_admin on a tenant subdomain | Bounced to root domain (SubdomainGate) |

### 7.7 Tenant-admin dashboards (run for **each** org type: Institution, Corporate, NGO, Individual)

| ID | Scenario | Expected result |
|----|----------|-----------------|
| TEN-01 | Overview | Org-specific KPIs render |
| TEN-02 | Cohorts list + create | Create cohort; required fields validated |
| TEN-03 | Cohort detail | Members, courses, progress shown; add/remove members |
| TEN-04 | Trainees | List/add trainees; status correct |
| TEN-05 | Users | Manage org users/roles |
| TEN-06 | Membership requests | Approve/reject requests; user added on approve |
| TEN-07 | Courses | Org course catalogue / assignment |
| TEN-08 | Reports | Org reports render/export |
| TEN-09 | Live classes | Schedule/list live classes |
| TEN-10 | Settings | Org settings & branding persist |
| TEN-11 | Billing (**Corporate only**) | Plan/usage/invoices render |
| TEN-12 | Help | Org help content renders |
| TEN-13 | Org-type isolation | Institution admin cannot reach `/corporate/*` etc. |

### 7.8 Email & notifications

| ID | Scenario | Expected result |
|----|----------|-----------------|
| EML-01 | Transactional emails (invite, reset, welcome) | Correct template renders & sends |
| EML-02 | Email queue processing | Queued emails dispatched; status updates |
| EML-03 | Suppression / bounce handling | Suppressed addresses not re-sent |
| EML-04 | Unsubscribe respected | Unsubscribed users excluded from marketing emails |
| EML-05 | Email template preview (admin) | Preview matches sent output |

---

## 8. Role-based access control & tenant isolation (negative tests)

| ID | Scenario | Expected result |
|----|----------|-----------------|
| RBAC-01 | Student opens `/admin/*` URL directly | Redirected/denied |
| RBAC-02 | Student opens `/instructor/*` | Redirected/denied |
| RBAC-03 | Instructor opens `/admin/*` | Denied |
| RBAC-04 | Instructor attempts to publish a course | Forced to "Submit for Review" only |
| RBAC-05 | Tenant_admin opens `/admin/*` (super) | Denied |
| RBAC-06 | Tenant_admin of org A accesses org B's data | Blocked (no cross-tenant leakage) — **S1 if leaks** |
| RBAC-07 | Unauthenticated access to any protected route | Redirect to login |
| RBAC-08 | Expired/invalid session | Treated as logged out |
| RBAC-09 | Direct API/Supabase query for other tenant's rows | Blocked by RLS — **S1 if leaks** |
| RBAC-10 | Manipulated invitation/join token | Rejected |

---

## 9. Cross-cutting checks

| ID | Scenario | Expected result |
|----|----------|-----------------|
| X-01 | Theme toggle persists across pages & reload | Saved preference honoured |
| X-02 | Route progress bar shows on navigation | Appears/disappears correctly |
| X-03 | Lazy-loaded routes load without flashing errors | Suspense fallback graceful |
| X-04 | Deep-link to any route while logged in | Loads correct page/state |
| X-05 | Network offline / slow | Graceful errors, retry possible |
| X-06 | Concurrent edits (two tabs) | No silent overwrite / sane conflict handling |
| X-07 | Pagination / infinite scroll on long lists | Loads next page; no duplicates |
| X-08 | PDF outputs (certificate, report) open & are correct | Valid PDF, correct data |
| X-09 | Date/number/currency (KES) formatting | Consistent & locale-correct |
| X-10 | Browser back/forward through a flow | State remains consistent |

---

## 10. Entry / exit criteria

**Entry:** test build deployed to staging; test accounts & seed data ready; this plan reviewed.
**Exit:** all S1/S2 defects fixed & retested; ≥95% planned cases executed; no open S1; known S3/S4 documented and accepted.

---

## 11. Execution & traceability matrix (template)

| Test ID | Module | Title | Steps | Test data | Expected | Actual | Status | Sev | Tester | Date | Notes |
|---------|--------|-------|-------|-----------|----------|--------|--------|-----|--------|------|-------|
| AUTH-01 | Auth | Sign up valid | … | … | … | | Not Run | | | | |
| … | | | | | | | | | | | |

> Tip: copy this matrix into a spreadsheet, one row per test ID from §5–§9, and track status there during execution.

---

## 12. Sign-off

| Role | Name | Decision (Approve / Reject) | Date |
|------|------|-----------------------------|------|
| QA Lead | | | |
| Product Owner | | | |
| Dev Lead | | | |
