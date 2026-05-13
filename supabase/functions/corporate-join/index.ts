import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';

interface JoinPayload { token: string; email: string; full_name?: string; password: string; }

const errResp = (status: number, code: string, message: string) =>
  new Response(JSON.stringify({ error: code, message }), {
    status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return errResp(405, 'method_not_allowed', 'POST required');

  const url = Deno.env.get('SUPABASE_URL')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const admin = createClient(url, serviceKey);

  let body: JoinPayload;
  try { body = await req.json(); } catch { return errResp(400, 'bad_json', 'Invalid JSON'); }

  const { token, email, full_name, password } = body ?? {};
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!token || typeof token !== 'string') return errResp(400, 'missing_token', 'Join token is required');
  if (!email || !EMAIL_RE.test(email)) return errResp(400, 'invalid_email', 'A valid email is required');
  if (!password || password.length < 8) return errResp(400, 'weak_password', 'Password must be at least 8 characters');

  // 1. Look up join link
  const { data: link, error: linkErr } = await admin
    .from('cohort_join_links')
    .select('id, cohort_id, tenant_id, expires_at, max_uses, uses_count')
    .eq('token', token)
    .maybeSingle();
  if (linkErr || !link) return errResp(404, 'link_not_found', 'This join link is invalid or has been revoked.');

  if (link.expires_at && new Date(link.expires_at) < new Date()) {
    return errResp(410, 'link_expired', 'This join link has expired. Ask your admin for a new one.');
  }
  if (link.max_uses != null && link.uses_count >= link.max_uses) {
    return errResp(409, 'link_max_uses', 'This join link has reached its maximum number of uses.');
  }

  // 2. Tenant + cohort + seat checks
  const { data: tenant } = await admin.from('tenants').select('id, name, seat_limit, slug').eq('id', link.tenant_id).maybeSingle();
  if (!tenant) return errResp(404, 'tenant_not_found', 'Tenant no longer exists.');

  const { data: cohort } = await admin.from('cohorts').select('id, name, seat_limit, end_date, archived_at').eq('id', link.cohort_id).maybeSingle();
  if (!cohort) return errResp(404, 'cohort_not_found', 'Cohort no longer exists.');
  if (cohort.archived_at) return errResp(409, 'cohort_archived', 'This cohort has been archived.');
  const today = new Date().toISOString().slice(0, 10);
  if (cohort.end_date < today) return errResp(409, 'cohort_ended', 'This cohort has already ended.');

  // 3. Per-cohort seat check
  const { count: cohortCount } = await admin
    .from('cohort_members').select('id', { count: 'exact', head: true }).eq('cohort_id', cohort.id);
  if (cohort.seat_limit != null && (cohortCount ?? 0) >= cohort.seat_limit) {
    return errResp(409, 'cohort_full', `Cohort "${cohort.name}" is at capacity.`);
  }

  // 4. Per-tenant seat check (distinct trainees across cohorts)
  if (tenant.seat_limit != null) {
    const { data: tenantCohorts } = await admin.from('cohorts').select('id').eq('tenant_id', tenant.id);
    const ids = (tenantCohorts ?? []).map((c: any) => c.id);
    if (ids.length) {
      const { data: existingMembers } = await admin
        .from('cohort_members').select('user_id').in('cohort_id', ids);
      const distinct = new Set((existingMembers ?? []).map((m: any) => m.user_id));
      if (distinct.size >= tenant.seat_limit) {
        return errResp(409, 'tenant_seat_limit', 'Your organisation has reached its seat limit. Contact your admin.');
      }
    }
  }

  // 5. Already a trainee in this tenant?
  const lowerEmail = email.toLowerCase();
  const { data: existingUser } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
  const existing = existingUser?.users?.find((u) => (u.email ?? '').toLowerCase() === lowerEmail);

  let userId: string;
  if (existing) {
    userId = existing.id;
    // Check if already a trainee in this tenant
    const { data: roleRow } = await admin
      .from('user_roles').select('id').eq('user_id', userId).eq('tenant_id', tenant.id).eq('role', 'student').maybeSingle();
    if (roleRow) {
      // Already a trainee — verify cohort membership and short-circuit
      const { data: memRow } = await admin
        .from('cohort_members').select('id').eq('user_id', userId).eq('cohort_id', cohort.id).maybeSingle();
      if (memRow) return errResp(409, 'already_trainee', 'You are already enrolled in this cohort.');
    }
  } else {
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email: lowerEmail, password, email_confirm: true,
      user_metadata: { full_name: full_name || null, role: 'student' },
    });
    if (createErr || !created.user) return errResp(500, 'signup_failed', createErr?.message ?? 'Could not create account');
    userId = created.user.id;
  }

  // 6. Assign role + tenant + cohort membership (server-side; bypasses any client trust)
  await admin.from('profiles').upsert({ user_id: userId, tenant_id: tenant.id, full_name: full_name || null, password_changed: true }, { onConflict: 'user_id' });
  await admin.from('user_roles').upsert({ user_id: userId, tenant_id: tenant.id, role: 'student' as any }, { onConflict: 'user_id,role' });

  const { error: memErr } = await admin.from('cohort_members').insert({ cohort_id: cohort.id, user_id: userId });
  if (memErr && !memErr.message.includes('duplicate')) {
    return errResp(500, 'enroll_failed', memErr.message);
  }

  // 7. Increment link usage
  await admin.from('cohort_join_links').update({ uses_count: (link.uses_count ?? 0) + 1 }).eq('id', link.id);

  return new Response(JSON.stringify({
    ok: true, tenant: { name: tenant.name, slug: tenant.slug },
    cohort: { name: cohort.name }, user_id: userId,
  }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
});
