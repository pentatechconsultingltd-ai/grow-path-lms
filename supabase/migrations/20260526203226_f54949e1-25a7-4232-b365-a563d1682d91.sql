
ALTER TABLE public.lessons ADD COLUMN IF NOT EXISTS discussion_enabled boolean NOT NULL DEFAULT true;

ALTER TABLE public.quiz_questions ADD COLUMN IF NOT EXISTS question_type text NOT NULL DEFAULT 'multiple_choice';
ALTER TABLE public.quiz_questions ADD COLUMN IF NOT EXISTS explanation text;
ALTER TABLE public.quiz_questions DROP CONSTRAINT IF EXISTS quiz_questions_type_check;
ALTER TABLE public.quiz_questions ADD CONSTRAINT quiz_questions_type_check CHECK (question_type IN ('multiple_choice','true_false'));

CREATE TABLE IF NOT EXISTS public.lesson_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  title text NOT NULL,
  file_url text,
  external_url text,
  kind text NOT NULL DEFAULT 'file',
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_lesson_resources_lesson ON public.lesson_resources(lesson_id);

GRANT SELECT ON public.lesson_resources TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lesson_resources TO authenticated;
GRANT ALL ON public.lesson_resources TO service_role;

ALTER TABLE public.lesson_resources ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view lesson resources"
  ON public.lesson_resources FOR SELECT
  USING (true);

CREATE POLICY "Instructors manage own lesson resources"
  ON public.lesson_resources FOR ALL TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.lessons l
    JOIN public.modules m ON m.id = l.module_id
    JOIN public.courses c ON c.id = m.course_id
    WHERE l.id = lesson_resources.lesson_id
      AND (c.instructor_id = auth.uid() OR c.created_by = auth.uid())
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.lessons l
    JOIN public.modules m ON m.id = l.module_id
    JOIN public.courses c ON c.id = m.course_id
    WHERE l.id = lesson_resources.lesson_id
      AND (c.instructor_id = auth.uid() OR c.created_by = auth.uid())
  ));

CREATE POLICY "Tenant admins manage lesson resources"
  ON public.lesson_resources FOR ALL TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.lessons l
    JOIN public.modules m ON m.id = l.module_id
    JOIN public.courses c ON c.id = m.course_id
    WHERE l.id = lesson_resources.lesson_id
      AND c.tenant_id IS NOT NULL
      AND public.is_tenant_admin(auth.uid(), c.tenant_id)
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.lessons l
    JOIN public.modules m ON m.id = l.module_id
    JOIN public.courses c ON c.id = m.course_id
    WHERE l.id = lesson_resources.lesson_id
      AND c.tenant_id IS NOT NULL
      AND public.is_tenant_admin(auth.uid(), c.tenant_id)
  ));

CREATE POLICY "Super admins manage lesson resources"
  ON public.lesson_resources FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE TRIGGER update_lesson_resources_updated_at
  BEFORE UPDATE ON public.lesson_resources
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
