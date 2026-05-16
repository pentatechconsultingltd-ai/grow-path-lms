
-- 1) Drop overly broad public SELECT policies on storage.objects for public buckets.
-- Public file reads continue to work via the public CDN URL (which bypasses RLS).
DROP POLICY IF EXISTS "Avatar images are publicly accessible" ON storage.objects;
DROP POLICY IF EXISTS "News images are publicly readable" ON storage.objects;
DROP POLICY IF EXISTS "Resource files are publicly readable" ON storage.objects;
DROP POLICY IF EXISTS "Site assets are publicly readable" ON storage.objects;

-- 2) Set search_path on internal email-queue helpers.
ALTER FUNCTION public.enqueue_email(text, jsonb) SET search_path = public;
ALTER FUNCTION public.read_email_batch(text, integer, integer) SET search_path = public;
ALTER FUNCTION public.delete_email(text, bigint) SET search_path = public;
ALTER FUNCTION public.move_to_dlq(text, text, bigint, jsonb) SET search_path = public;

-- 3) Revoke EXECUTE from anon (and PUBLIC) on internal helpers that should not be
-- callable by unauthenticated clients. Keep RLS-helper functions (has_role,
-- is_super_admin, is_tenant_admin, user_tenant_id, cohort_tenant_id,
-- is_cohort_member, live_session_tenant_id, get_invitation_by_token) intact —
-- they're required by RLS policies for both anon and authenticated.
REVOKE EXECUTE ON FUNCTION public.enqueue_email(text, jsonb) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.read_email_batch(text, integer, integer) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.delete_email(text, bigint) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.move_to_dlq(text, text, bigint, jsonb) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.log_tenant_activity(uuid, text, text, uuid, jsonb) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.generate_inactivity_notifications() FROM PUBLIC, anon;
