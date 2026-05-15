CREATE TABLE public.course_bookmarks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  course_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, course_id)
);

CREATE INDEX idx_course_bookmarks_user ON public.course_bookmarks(user_id);
CREATE INDEX idx_course_bookmarks_course ON public.course_bookmarks(course_id);

ALTER TABLE public.course_bookmarks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own bookmarks"
  ON public.course_bookmarks FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users insert own bookmarks"
  ON public.course_bookmarks FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users delete own bookmarks"
  ON public.course_bookmarks FOR DELETE
  USING (auth.uid() = user_id);

CREATE POLICY "Admins manage all bookmarks"
  ON public.course_bookmarks FOR ALL
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));