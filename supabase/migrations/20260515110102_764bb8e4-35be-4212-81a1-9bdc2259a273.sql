
-- Live Sessions
CREATE TABLE public.live_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL,
  course_id uuid,
  title text NOT NULL,
  starts_at timestamptz NOT NULL,
  duration_minutes int NOT NULL DEFAULT 60,
  seat_limit int,
  meeting_url text NOT NULL,
  provider text NOT NULL DEFAULT 'zoom' CHECK (provider IN ('zoom','meet','other')),
  recurrence jsonb NOT NULL DEFAULT '{"kind":"none"}'::jsonb,
  series_id uuid,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_live_sessions_tenant ON public.live_sessions(tenant_id);
CREATE INDEX idx_live_sessions_starts_at ON public.live_sessions(starts_at);

ALTER TABLE public.live_sessions ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.live_session_tenant_id(_session_id uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT tenant_id FROM public.live_sessions WHERE id = _session_id;
$$;

CREATE POLICY "Tenant admins manage live_sessions" ON public.live_sessions
FOR ALL TO authenticated
USING (is_tenant_admin(auth.uid(), tenant_id) OR has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (is_tenant_admin(auth.uid(), tenant_id) OR has_role(auth.uid(), 'admin'::app_role));

-- Attendees
CREATE TABLE public.live_session_attendees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL,
  user_id uuid NOT NULL,
  source text NOT NULL DEFAULT 'direct' CHECK (source IN ('direct','cohort')),
  cohort_id uuid,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  attended boolean,
  marked_by uuid,
  marked_at timestamptz,
  UNIQUE(session_id, user_id)
);
CREATE INDEX idx_lsa_session ON public.live_session_attendees(session_id);
CREATE INDEX idx_lsa_user ON public.live_session_attendees(user_id);

ALTER TABLE public.live_session_attendees ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Tenant admins manage attendees" ON public.live_session_attendees
FOR ALL TO authenticated
USING (is_tenant_admin(auth.uid(), live_session_tenant_id(session_id)) OR has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (is_tenant_admin(auth.uid(), live_session_tenant_id(session_id)) OR has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Trainees read own attendance" ON public.live_session_attendees
FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE POLICY "Trainees read assigned sessions" ON public.live_sessions
FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.live_session_attendees a WHERE a.session_id = live_sessions.id AND a.user_id = auth.uid())
);

-- Seat limit trigger
CREATE OR REPLACE FUNCTION public.enforce_live_session_seat_limit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s_limit int; used int;
BEGIN
  SELECT seat_limit INTO s_limit FROM public.live_sessions WHERE id = NEW.session_id;
  IF s_limit IS NULL THEN RETURN NEW; END IF;
  SELECT COUNT(*) INTO used FROM public.live_session_attendees WHERE session_id = NEW.session_id;
  IF used >= s_limit THEN
    RAISE EXCEPTION 'Live session seat limit reached (% of %).', used, s_limit USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END; $$;

CREATE TRIGGER trg_enforce_live_session_seat_limit
BEFORE INSERT ON public.live_session_attendees
FOR EACH ROW EXECUTE FUNCTION public.enforce_live_session_seat_limit();

CREATE TRIGGER trg_live_sessions_updated_at
BEFORE UPDATE ON public.live_sessions
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Default-on the live_classes feature flag for existing tenants
UPDATE public.tenants
SET feature_flags = COALESCE(feature_flags, '{}'::jsonb) || jsonb_build_object('live_classes', true)
WHERE feature_flags IS NULL OR NOT (feature_flags ? 'live_classes');
