## Goal

1. Add a new **"Choose your path"** section on the homepage with two clear cards/CTAs: **Student** and **Instructor**.
2. Make the existing **"Choose your path" plans tabs** (Institutions / NGOs / Corporates / Individuals) **fully admin-editable** — admins can create, edit, delete, and reorder plan tiers per audience. The homepage reads from the database instead of hardcoded `businessPlans.ts`.

---

## Part 1 — Student / Instructor path section (homepage)

New section placed on `src/pages/Index.tsx`, just **above** the existing `<HomePlansSection />`.

Two large cards side by side:

- **I'm a Student** — "Browse courses, enroll, track progress, earn certificates." Buttons: `Browse courses` → `/courses`, `Sign up free` → opens auth modal in signup mode.
- **I'm an Instructor** — "Create courses, manage learners, get paid." Buttons: `Become an instructor` → `/signup?role=instructor`, `Login` → opens auth modal.

Visual: matches the existing teal/coral/brand palette, semantic tokens only, responsive `md:grid-cols-2`.

---

## Part 2 — Admin CRUD for business plans

### 2a. Database (one migration)

New table `business_plans`:

| column | type | notes |
|---|---|---|
| `id` | uuid PK | |
| `audience` | text | one of `institutions`, `ngos`, `corporates`, `individuals` |
| `name` | text | e.g. "Freemium", "Growth", "Enterprise" |
| `price_label` | text | e.g. "KES 0", "KES 8,500", "Custom" |
| `price_suffix` | text nullable | e.g. "/mo" |
| `cta_label` | text | e.g. "Get started free" |
| `cta_to` | text | route or "#" |
| `features` | text[] | bullet list |
| `is_recommended` | bool default false | shows the "RECOMMENDED" ribbon |
| `sort_order` | int default 0 | |
| `is_active` | bool default true | |
| `created_at` / `updated_at` | timestamptz | |

RLS:
- **Public SELECT** where `is_active = true` (homepage needs unauthenticated reads).
- **INSERT / UPDATE / DELETE** restricted to `is_super_admin(auth.uid())`.

Seed: insert all current rows from `src/data/businessPlans.ts` so the homepage looks identical on first load.

### 2b. Admin UI

New page `src/pages/AdminPlans.tsx`, route `/admin/plans`, linked from `AdminDashboard` sidebar:

- Tabs per audience (Institutions / NGOs / Corporates / Individuals).
- Table per tab: Name, Price, Recommended, Active, Order, Actions.
- "Add plan" button → dialog with form (name, price label, suffix, CTA label, CTA target, features as multi-line, recommended checkbox, sort order).
- Edit / Delete row actions with confirm.
- Drag-free reorder via `sort_order` number input (keep simple).

### 2c. Wire homepage to DB

- New hook `useBusinessPlans()` in `src/hooks/useBusinessPlans.ts` — fetches active plans grouped by audience, falls back to static data while loading.
- Update `src/components/business/HomePlansSection.tsx` and `src/components/business/BusinessAudiencePage.tsx` to source `tiers` from the hook instead of `audienceList[].tiers`. Keep the audience metadata (icon, label, theme) static — only the **plans** become dynamic.

---

## Out of scope this turn

- Drag-and-drop reordering UI (using number input instead).
- Per-tenant plan overrides.
- Currency switching (label is free text).
- Connecting plans to actual checkout / payments.

---

## Order of execution

1. Migration for `business_plans` table + seed.
2. Hook + refactor `HomePlansSection` and `BusinessAudiencePage` to read from DB.
3. Admin CRUD page + sidebar link.
4. New "Student / Instructor" section on homepage.

Reply **"approve"** to proceed, or tell me what to adjust.