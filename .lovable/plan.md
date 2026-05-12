
# Multi-tenant white-label LMS

You asked for everything end-to-end. Honestly that's 5–10 large iterations of work — I'll build it in clean phases so each one is verifiable before the next. **This message ships Phase 1 (Foundation).** I'll continue with the rest in follow-up messages so we don't ship a broken half-system.

## Phase 1 — Foundation (THIS message)

**Database**
- New enum `tenant_type`: `institution | corporate | ngo | individual`
- New enum `tenant_plan`: `freemium | growth | enterprise | custom`
- New enum `tenant_status`: `active | suspended | trial`
- New `tenants` table: name, type, slug (subdomain), custom_domain, plan, status, brand_color, logo_url, seat_limit, instructor_limit, storage_limit_gb, feature_flags (jsonb: certificates, analytics, white_label, consulting), billing_cycle, mrr, next_renewal, created_by, admin_email
- Extend `app_role` enum with `tenant_admin` and `consultant`
- Add `tenant_id` (nullable) to: `profiles`, `courses`, `user_roles` — non-breaking, existing rows stay null = "platform-level"
- New `tenant_admins` table (user ↔ tenant) so one user can admin multiple tenants
- RLS: super-admin can manage all; tenant_admin can read/update own tenant; everyone can read public tenant branding by slug

**Super-admin portal** (existing `/admin/*` routes)
- New page `/admin/tenants` — overview cards (active tenants, learners, MRR, courses, certs) + recent tenants table
- New page `/admin/tenants/new` — 5-step wizard (Org type → Identity → Subdomain → Plan & features → Review)
- New page `/admin/tenants/:id` — tabs: Overview / Branding & domain / Plan & billing / Users / Features / Activity log + Quick actions + Danger zone (suspend, force reset, delete)
- Sidebar entry "Tenants"

**Subdomain routing & theming**
- `TenantProvider` context — resolves tenant from `window.location.hostname` (e.g. `strathmore.cloudproject.click`) or query `?tenant=slug` fallback for previews
- Applies brand color as `--primary` HSL token + swaps logo
- Hides Lovable/platform branding when `white_label` flag on
- Root domain (cloudproject.click, www, lovable preview) = no tenant = current platform experience

**Tenant admin dashboard** (`tenant_admin` role)
- New route group `/tenant/*` — Dashboard, Users, Courses, Branding, Billing
- Auto-redirect on login if user has `tenant_admin` role and accessed via tenant subdomain

**Wildcard DNS instructions**
- After Phase 1 ships I'll print exactly what to add: `CNAME *.cloudproject.click → cloudproject.click` and confirm in Lovable Project Settings → Domains.

## Phase 2 — Tenant scoping & seat enforcement (next message)

- Scope every existing query (courses, enrollments, lessons, certificates, etc.) by `tenant_id` when a tenant context is active
- Enforce seat_limit on enrollment, instructor_limit on role assignment, storage_limit on uploads
- Tenant-scoped course library (tenant sees only its own courses + opt-in shared platform courses)
- Activity log table + viewer

## Phase 3 — Billing & custom domains

- Plan/seat upgrade flow (Paddle or Stripe, your choice — I'll recommend later)
- M-Pesa Paybill record-keeping
- Custom domain config UI + verification flow (CNAME instructions per tenant)
- MRR auto-calc trigger

## Phase 4 — Polish

- Email "Login as admin" impersonation token
- Tenant data CSV export
- Send-message-to-admin
- Consulting module (consultant role + project workflows)

---

## Technical notes

- `tenants.slug` is unique, lowercase, validated against reserved words (`www`, `admin`, `app`, `api`, `auth`)
- Wildcard subdomain works because Lovable hosting + Cloudflare honors `*.cloudproject.click`
- Theming uses CSS variables already in `index.css` — no Tailwind config rewrite needed
- All existing `instructor_id`-based RLS keeps working because `tenant_id` defaults to NULL for legacy rows
- I'll use Lovable AI for any future tenant-specific AI features (no extra keys needed)

Approve this plan and I'll start with Phase 1 — schema migration first, then UI.
