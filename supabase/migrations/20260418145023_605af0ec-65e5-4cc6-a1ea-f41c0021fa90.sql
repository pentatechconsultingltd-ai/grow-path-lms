
-- Seed invitation expiry hours (48h default) and resend toggle
INSERT INTO public.platform_settings (key, value)
VALUES ('invitation_expiry_hours', '48'::jsonb)
ON CONFLICT (key) DO NOTHING;

INSERT INTO public.platform_settings (key, value)
VALUES ('invitation_resend_enabled', 'true'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- Ensure platform_settings.key is unique (safety)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE indexname = 'platform_settings_key_key'
  ) THEN
    BEGIN
      ALTER TABLE public.platform_settings ADD CONSTRAINT platform_settings_key_key UNIQUE (key);
    EXCEPTION WHEN duplicate_table THEN NULL;
    END;
  END IF;
END $$;

-- Prevent duplicate pending invitations for the same email (case-insensitive)
CREATE UNIQUE INDEX IF NOT EXISTS student_invitations_unique_pending_email
  ON public.student_invitations (LOWER(email))
  WHERE status = 'pending';
