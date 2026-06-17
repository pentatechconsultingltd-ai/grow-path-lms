
-- Industrial attachment applications table
CREATE TABLE public.attachment_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  -- Bio-data
  full_name TEXT,
  email TEXT,
  phone TEXT,
  emergency_contact_name TEXT,
  emergency_contact_relation TEXT,
  -- Academic
  university_name TEXT,
  faculty TEXT,
  degree_course TEXT,
  current_year TEXT,
  gpa TEXT,
  -- Preferences
  preferred_start_date DATE,
  duration TEXT,
  field_of_interest TEXT,
  -- Documents (storage paths in attachment-documents bucket)
  attachment_letter_path TEXT,
  cv_path TEXT,
  -- Status
  status TEXT NOT NULL DEFAULT 'draft',
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT attachment_status_chk CHECK (status IN ('draft','submitted','under_review','approved','rejected'))
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.attachment_applications TO authenticated;
GRANT ALL ON public.attachment_applications TO service_role;

ALTER TABLE public.attachment_applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own attachment application"
  ON public.attachment_applications
  FOR ALL
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins view all attachment applications"
  ON public.attachment_applications
  FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'super_admin'));

CREATE INDEX attachment_applications_user_idx ON public.attachment_applications(user_id);

CREATE TRIGGER update_attachment_applications_updated_at
  BEFORE UPDATE ON public.attachment_applications
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Storage policies for attachment-documents bucket (created via tool separately)
CREATE POLICY "Users upload their attachment docs"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'attachment-documents' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users read their attachment docs"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'attachment-documents' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users update their attachment docs"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'attachment-documents' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Users delete their attachment docs"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'attachment-documents' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Admins read all attachment docs"
  ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'attachment-documents' AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'super_admin')));
