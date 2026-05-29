
CREATE TABLE public.announcements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  audience_type TEXT NOT NULL CHECK (audience_type IN ('all','tenant','role')),
  target_tenant_id UUID REFERENCES public.tenants(id) ON DELETE SET NULL,
  target_role public.app_role,
  recipient_count INT NOT NULL DEFAULT 0,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.announcements TO authenticated;
GRANT ALL ON public.announcements TO service_role;

ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Super admins view announcements" ON public.announcements
  FOR SELECT TO authenticated
  USING (public.is_super_admin(auth.uid()));

CREATE POLICY "Super admins delete announcements" ON public.announcements
  FOR DELETE TO authenticated
  USING (public.is_super_admin(auth.uid()));

CREATE INDEX idx_announcements_created ON public.announcements (created_at DESC);

-- RPC to send an announcement and fan-out as notifications
CREATE OR REPLACE FUNCTION public.send_announcement(
  _title TEXT,
  _message TEXT,
  _audience_type TEXT,
  _target_tenant_id UUID DEFAULT NULL,
  _target_role public.app_role DEFAULT NULL
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  new_id UUID;
  inserted INT := 0;
BEGIN
  IF NOT public.is_super_admin(uid) THEN
    RAISE EXCEPTION 'Only super admins can send announcements';
  END IF;

  IF _audience_type NOT IN ('all','tenant','role') THEN
    RAISE EXCEPTION 'Invalid audience_type';
  END IF;

  INSERT INTO public.announcements (title, message, audience_type, target_tenant_id, target_role, created_by)
  VALUES (_title, _message, _audience_type, _target_tenant_id, _target_role, uid)
  RETURNING id INTO new_id;

  IF _audience_type = 'all' THEN
    INSERT INTO public.notifications (user_id, type, title, message, link, metadata)
    SELECT p.user_id, 'general', _title, _message, '/notifications',
           jsonb_build_object('announcement_id', new_id)
    FROM public.profiles p;
  ELSIF _audience_type = 'tenant' THEN
    INSERT INTO public.notifications (user_id, type, title, message, link, metadata)
    SELECT p.user_id, 'general', _title, _message, '/notifications',
           jsonb_build_object('announcement_id', new_id)
    FROM public.profiles p
    WHERE p.tenant_id = _target_tenant_id;
  ELSIF _audience_type = 'role' THEN
    INSERT INTO public.notifications (user_id, type, title, message, link, metadata)
    SELECT DISTINCT ur.user_id, 'general', _title, _message, '/notifications',
           jsonb_build_object('announcement_id', new_id)
    FROM public.user_roles ur
    WHERE ur.role = _target_role;
  END IF;

  GET DIAGNOSTICS inserted = ROW_COUNT;
  UPDATE public.announcements SET recipient_count = inserted WHERE id = new_id;

  RETURN new_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.send_announcement(TEXT, TEXT, TEXT, UUID, public.app_role) TO authenticated;
