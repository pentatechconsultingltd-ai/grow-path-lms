
CREATE TABLE public.instructor_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  expertise TEXT,
  course_title TEXT NOT NULL,
  course_description TEXT NOT NULL,
  experience TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  review_note TEXT,
  reviewed_by UUID,
  reviewed_at TIMESTAMPTZ,
  created_user_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.instructor_applications ENABLE ROW LEVEL SECURITY;

-- Anyone (anon or authed) can submit an application
CREATE POLICY "Anyone can submit instructor application"
ON public.instructor_applications
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

-- Only admins can read
CREATE POLICY "Admins can view applications"
ON public.instructor_applications
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Only admins can update
CREATE POLICY "Admins can update applications"
ON public.instructor_applications
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Only admins can delete
CREATE POLICY "Admins can delete applications"
ON public.instructor_applications
FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER trg_instructor_applications_updated_at
BEFORE UPDATE ON public.instructor_applications
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_instructor_applications_status ON public.instructor_applications(status);
CREATE INDEX idx_instructor_applications_created_at ON public.instructor_applications(created_at DESC);
