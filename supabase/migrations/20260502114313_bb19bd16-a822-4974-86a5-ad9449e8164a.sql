
-- Add admin override RLS policies on tables that lack them.
-- Admins must be able to fully manage curriculum, assessments, and oversight tables.

-- modules
CREATE POLICY "Admins can manage all modules"
ON public.modules FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- lessons
CREATE POLICY "Admins can manage all lessons"
ON public.lessons FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- quizzes
CREATE POLICY "Admins can manage all quizzes"
ON public.quizzes FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- quiz_questions
CREATE POLICY "Admins can manage all quiz questions"
ON public.quiz_questions FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- certificates: admins can insert/update/delete (SELECT already exists)
CREATE POLICY "Admins can insert certificates"
ON public.certificates FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update certificates"
ON public.certificates FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete certificates"
ON public.certificates FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- lesson_progress: admin oversight (read + delete for cleanup)
CREATE POLICY "Admins can view all lesson progress"
ON public.lesson_progress FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete lesson progress"
ON public.lesson_progress FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- quiz_attempts: admin oversight
CREATE POLICY "Admins can view all quiz attempts"
ON public.quiz_attempts FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete quiz attempts"
ON public.quiz_attempts FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));

-- discussions: admin moderation
CREATE POLICY "Admins can manage all discussions"
ON public.discussions FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- course_reviews: admin moderation
CREATE POLICY "Admins can manage all reviews"
ON public.course_reviews FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- purchases: admin update/delete for refunds and corrections (SELECT already exists)
CREATE POLICY "Admins can update purchases"
ON public.purchases FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- institution_courses / institution_members: admins can update too (currently only INSERT/DELETE)
CREATE POLICY "Admins can update institution courses"
ON public.institution_courses FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update institution members"
ON public.institution_members FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
