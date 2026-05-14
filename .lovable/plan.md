## Section 8 — Tenant Admin Reports

Build the Reports tab for the corporate/tenant admin dashboard. All report generation runs server-side in a Supabase Edge Function; the UI just requests, previews, downloads, shares, and schedules.

### 1. Database (migration)

New tables (all tenant-scoped, RLS via `is_tenant_admin` / `has_role('admin')`):

- `report_runs` — id, tenant_id, type (`completion|compliance|engagement`), filters (jsonb), status (`pending|ready|failed`), summary (jsonb), pdf_url, csv_url, created_by, created_at.
- `report_shares` — id, report_run_id, tenant_id, token (unique), expires_at (default now()+7d), created_by, created_at. Public SELECT allowed only when `expires_at > now()` and joined via token.
- `report_schedules` — id, tenant_id, type, filters (jsonb), frequency (`weekly|monthly`), recipients (text[] max 5), next_run_at, last_run_at, active, created_by.

Storage: reuse `tenant-assets` bucket with `reports/<tenant_id>/<run_id>.{pdf,csv}` prefix. Signed URLs with short expiry for private downloads; share token resolves server-side to a fresh signed URL.

### 2. Edge functions

- `generate-report` (POST, JWT verified) — args: `{ type, filters }`. Validates caller is tenant_admin for tenant, queries cohorts/enrollments/lesson_progress/quiz_attempts, builds CSV and a branded PDF (using tenant logo + brand_color), uploads to storage, inserts `report_runs` row, returns `{ run_id, pdf_url, csv_url, summary }`.
- `share-report` (POST) — creates a `report_shares` row, returns 7-day public URL `/r/<token>`.
- `public-report` (GET, no JWT) — reads token, returns signed URLs + summary if not expired.
- `schedule-report` (POST) — CRUD for `report_schedules`.
- `run-scheduled-reports` (cron-invoked) — picks due schedules, generates reports, emails PDF via existing transactional email infra.

PDF: use `jspdf` via `npm:` specifier (lightweight, works in Deno edge runtime). CSV: hand-rolled.

### 3. Frontend — `src/pages/tenant/TenantAdminReports.tsx`

Replace placeholder. Three tabs (Completion / Compliance / Engagement), each with:
- Filter panel (cohort multi-select, course multi-select, date range, status — varies per report).
- "Generate" button → calls edge function, shows loading, then renders summary cards + table preview.
- Per-run row actions: Download PDF, Download CSV, Share (opens dialog with copy-link), Schedule.
- Recent runs list (last 10) at the bottom.

New components:
- `ReportFilters.tsx` — shared filter UI.
- `ShareReportDialog.tsx` — generates 7-day link, copy to clipboard.
- `ScheduleReportDialog.tsx` — frequency + recipients form.
- Public route `/r/:token` → `PublicReport.tsx` standalone page (no auth, branded).

### 4. Routing

- Add `/r/:token` to `App.tsx` (outside protected routes).
- Tenant admin layout already exposes Reports nav.

### Technical notes
- PDF generation in edge function uses `jspdf` + `jspdf-autotable` from npm. Branded header reads tenant logo+color.
- CSV streams as text/csv with proper escaping.
- All queries scoped by `tenant_id` derived from caller's role (never trust client).
- Schedule cron: pg_cron job hitting `run-scheduled-reports` hourly.
- Lesson dropout = `(enrolled_count - completed_count) / enrolled_count` per lesson.

### Out of scope this turn
- Heavy charting in PDFs (text + tables only for v1).
- Custom report builder.
