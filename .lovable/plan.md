# Plan: LMS Feature Expansion (Onboarding + Overview + Trainees)

This is a large, multi-domain request touching the onboarding wizard, every tenant overview dashboard, and every tenant trainees page. To keep scope manageable and reviewable I'll ship in **3 phases**, each independently merge-able. All existing features stay untouched.

---

## Phase 1 — Database foundation (one migration)

New tables (all RLS-gated by `is_tenant_admin` / `has_role`):

- `tenant_onboarding_config` — `tenant_id` PK, `org_type`, `config` jsonb (holds academic calendar, departments, student-id format, seat-license, compliance deadline, beneficiary labels, donor tags, languages, learning goals, subscription pick — schema varies per org type).
- `tenant_departments` — `id`, `tenant_id`, `name`, `head_user_id`. Used by Institution + Corporate.
- `trainee_notes` — `id`, `tenant_id`, `trainee_user_id`, `author_id`, `body`, timestamps. Admin-only RLS.
- `trainee_mentors` — `tenant_id`, `trainee_user_id` (PK), `mentor_user_id`, `assigned_at`.
- `trainee_flags` — view (not table) computing `at_risk` from `lesson_progress.created_at`.

New columns:
- `profiles.department_id` (nullable FK to `tenant_departments`)
- `profiles.last_active_at` (nullable timestamptz, updated by lesson_progress trigger)
- `corporate_invitations.auto_reminder` (bool default true), already has `expires_at`
- `tenants.beneficiary_label` text default 'Trainee'

Storage: reuse `tenant-assets` bucket for accreditation PDFs under `accreditation/{tenant_id}/...`.

---

## Phase 2 — Onboarding wizard org-type panels (items 1–4)

Locate the existing 5-step wizard (Step 1 = Org type). Add a new sub-component `OrgTypeConfigPanel` that renders inline below the org-type cards once a type is picked. Four variants:

- `InstitutionConfigPanel` — calendar dates, department list builder (name + head email), student-ID pattern, accreditation PDF dropzone.
- `CorporateConfigPanel` — seat count number, departments (manual rows or CSV paste), compliance deadline date.
- `NgoConfigPanel` — beneficiary label input, donor tag chips, offline-packaging switch, language multi-select.
- `IndividualConfigPanel` — learning goal radio group, self-paced switch, plan picker (Free/Pro/Premium).

All values persisted to `tenant_onboarding_config.config` on wizard completion. Departments fan out into `tenant_departments`. Beneficiary label fans out to `tenants.beneficiary_label`.

---

## Phase 3 — Overview dashboard widgets (items 5–10)

Build one shared module `src/features/overview/` with role-aware widgets, then mount in each of the 4 dashboards (`CorporateOverview`, `InstitutionOverview`, `NgoOverview`, `IndividualOverview`) below the existing stats row.

| # | Widget | Visible to |
|---|---|---|
| 5 | `CompletionTrendChart` (recharts LineChart, 8-week, per-cohort lines) | All |
| 6 | `DepartmentProgressChart` (BarChart) | Corporate, Institution |
| 7 | `ComplianceCountdown` (color-coded cards) | Corporate |
| 8 | `Leaderboard` (top 5 by completion %) | All |
| 9 | `QuickActionsPanel` (assign / nudge / download PDF) | All — replaces empty Pending Actions |
| 10 | `LearningStreakStat` (count + click-through list) | All |

All use Skeleton loaders, semantic tokens, responsive grid (`md:grid-cols-2 xl:grid-cols-3`).

Quick-action wiring:
- "Assign course to cohort" → opens existing cohort-assign dialog.
- "Send reminder" → inserts `notifications` rows for trainees with `<100%`.
- "Download PDF" → calls existing `generate-report` edge function.

---

## Phase 4 — Trainees page enhancements (items 11–18)

Build shared module `src/features/trainees/` and apply to each `{Org}Trainees.tsx` (and `TenantAdminTrainees.tsx`).

- `TraineeProfileDrawer` (Sheet) — cohort history, enrollments, completion %, certificates, last active, **Mentor dropdown** (item 17), **Notes section** (item 18).
- `TraineeBulkActionsBar` — checkbox column + dropdown (resend/move/revoke/export).
- `TraineeFilters` — last-active select, completion slider, department select, status (incl. "At Risk").
- `exportTraineesCsv()` util.
- `PendingInvitationsTable` upgrades — Days remaining, Resend, Revoke, acceptance rate header, auto-reminder toggle.
- `AtRiskBadge` — derived from `last_active_at < now()-14d`. "Nudge all at-risk" button.

---

## Out of scope this turn

- Background cron for auto-invite reminders (item 15 toggle stores preference; sender wired in later).
- Real-time mentor notifications.
- Subscription billing for Individual plan picker (just stores the choice).

---

## Approval

Reply **"approve"** and I'll execute Phase 1 (migration) first, then proceed through Phases 2–4 in subsequent messages so you can review each batch.
