## Section 7 — Live Classes tab (all 4 dashboards)

Build a Live Classes tab that appears in Corporate, Institution, NGO, and Individual dashboards. It is gated by tenant plan: only tenants on the **Live Classes** plan see it. **Subscription Library** tenants do not see the nav item, and any direct URL hit redirects to that dashboard's Overview.

### 1. Database (one migration, shared across all tenant types)

New tables, all tenant-scoped with RLS via `is_tenant_admin` / `has_role('admin')`:

- `live_sessions` — id, tenant_id, course_id (nullable), title, starts_at (timestamptz), duration_minutes (int), seat_limit (int, nullable), meeting_url (text), provider (`zoom|meet|other`), recurrence (jsonb: `{kind:'none'|'weekly'|'count', days?:[0-6], occurrences?:int, until?:date}`), series_id (uuid, groups recurring instances), created_by, created_at.
- `live_session_attendees` — id, session_id, user_id, source (`direct|cohort`), cohort_id (nullable), assigned_at, attended (`null|true|false`), marked_by, marked_at. Unique on (session_id, user_id).
- Trigger to enforce `seat_limit` when assigning attendees (similar pattern to `enforce_cohort_seat_limit`).
- Helper `live_session_tenant_id(_session_id uuid)` security-definer function for clean RLS.

RLS:
- Tenant admins manage everything for their tenant.
- Trainees `SELECT` only their own attendee row + the parent session.

### 2. Plan gating

We don't have a hard "live_classes" feature flag yet. Reuse `tenants.feature_flags` with a new optional key `live_classes: boolean`. Tenants without `feature_flags.live_classes === true` get the tab hidden and the route redirects to Overview. Super admin can flip it from the existing tenant detail page (out of scope this turn — flag default `true` on existing tenants for now so the feature is visible during dev; toggle UI is a follow-up).

### 3. Shared UI module — `src/features/live-classes/`

To keep the four dashboards isolated but avoid 4× duplication of complex calendar/form code, create one **shared feature module** (already approved pattern for shared primitives). Each dashboard imports thin wrappers that pass `tenantId`, `basePath`, and `dashboardName` props.

```
src/features/live-classes/
  LiveClassesPage.tsx         // tabs, calendar/list toggle, create button
  CalendarView.tsx            // weekly grid
  ListView.tsx
  SessionFormDialog.tsx       // create/edit session, recurrence options
  SessionDetailDialog.tsx     // attendees multi-select, attendance toggle
  AssignAttendeesPanel.tsx
  JoinButton.tsx              // -15min logic, ended state
  hooks/useLiveSessions.ts
  lib/recurrence.ts           // expand series into occurrences
  lib/ics.ts                  // build .ics attachment string
  types.ts
```

Each dashboard adds:
- `pages/{Org}LiveClasses.tsx` — 10-line wrapper that calls `<LiveClassesPage tenantId={tenant.id} basePath="/corporate/:slug" />`.
- Layout nav: append "Live Classes" item, conditionally rendered when `tenant.feature_flags?.live_classes`.
- Route in `App.tsx` under each dashboard tree. Guard with a small `<RequireLiveClasses>` component that reads the tenant context and redirects to `…/overview` when disabled.

### 4. Edge functions

- `notify-live-session` (POST, JWT verified, tenant_admin only) — args: `{ session_id, attendee_user_ids[] }`. Looks up attendees, builds ICS, sends:
  - **Email** via existing transactional email infrastructure (new template `live-session-invite`).
  - **WhatsApp** via Africa's Talking API. Requires secrets `AT_USERNAME`, `AT_API_KEY`, `AT_WHATSAPP_FROM`. We will request these via the secrets tool before deploying.
- Triggered automatically when admin clicks "Send invites" in `AssignAttendeesPanel`, and on attendee add for already-notified sessions.

### 5. Join button rules

`JoinButton` reads `starts_at` + `duration_minutes`:
- `now < starts_at - 15min` → disabled with countdown.
- `starts_at - 15min ≤ now ≤ starts_at + duration` → active link (opens `meeting_url` in new tab).
- `now > starts_at + duration` → "Session ended" disabled.

Re-evaluates every 30s via `setInterval`.

### 6. Attendance

In `SessionDetailDialog`, when `now > starts_at + duration`, show per-attendee Present/Absent toggle that updates `live_session_attendees.attended`. These records feed the existing Reports tab (out of scope to wire into report generators this turn — schema is in place).

### 7. Timezone

All times stored UTC. Form defaults to **Africa/Nairobi (EAT)** display via `Intl.DateTimeFormat('en-KE', { timeZone: 'Africa/Nairobi' })`. ICS uses UTC `DTSTART` with `TZID=Africa/Nairobi` parameter.

### 8. Out of scope this turn

- Wiring attendance into Reports PDFs (Section 8 already shipped; we'll extend later).
- Super-admin UI for flipping `feature_flags.live_classes`.
- Recording uploads / past session video archive.

### Technical notes

- Recurrence expansion is computed client-side from a single seed row + `recurrence` jsonb (avoids storing N rows). Series edits update the seed; single-instance overrides become their own row with `series_id` reference and `recurrence: {kind:'none'}`.
- Africa's Talking WhatsApp endpoint: `https://content.africastalking.com/whatsapp/message/send` (sandbox `https://content.sandbox.africastalking.com/...`). Will use sandbox unless a production flag is set.
- ICS file generated inline in the edge function and attached to the email; WhatsApp message contains a short text + a hosted `.ics` link from `tenant-assets` bucket.

If this looks right, I'll proceed: migration first (you'll be asked to approve it), then the shared feature module, four wrapper pages, route guards, and the edge function. I'll ask for the Africa's Talking secrets at the point we deploy the notify function.