-- Notifications table
CREATE TYPE public.notification_type AS ENUM ('course_completed', 'course_inactive', 'general');

CREATE TABLE public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  type public.notification_type NOT NULL DEFAULT 'general',
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  link TEXT,
  course_id UUID,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  read_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user_created ON public.notifications(user_id, created_at DESC);
CREATE INDEX idx_notifications_user_unread ON public.notifications(user_id) WHERE read_at IS NULL;
CREATE UNIQUE INDEX idx_notifications_unique_completion ON public.notifications(user_id, course_id, type) WHERE type = 'course_completed';

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own notifications"
  ON public.notifications FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users insert own notifications"
  ON public.notifications FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users update own notifications"
  ON public.notifications FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users delete own notifications"
  ON public.notifications FOR DELETE
  USING (auth.uid() = user_id);

-- Auto-create notification on course completion (when enrollment.completed_at is set)
CREATE OR REPLACE FUNCTION public.notify_course_completion()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE course_title TEXT;
BEGIN
  IF NEW.completed_at IS NOT NULL AND (OLD.completed_at IS NULL OR OLD.completed_at IS DISTINCT FROM NEW.completed_at) THEN
    SELECT title INTO course_title FROM public.courses WHERE id = NEW.course_id;
    INSERT INTO public.notifications (user_id, type, title, message, link, course_id)
    VALUES (
      NEW.user_id,
      'course_completed',
      'Congrats on completing your Course!',
      'You completed "' || COALESCE(course_title, 'a course') || '". Tip: Sharing your achievements can motivate you and your network. Go download your certification now!',
      '/dashboard?tab=certificates',
      NEW.course_id
    )
    ON CONFLICT (user_id, course_id, type) WHERE type = 'course_completed' DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_notify_course_completion
AFTER INSERT OR UPDATE OF completed_at ON public.enrollments
FOR EACH ROW EXECUTE FUNCTION public.notify_course_completion();

-- RPC to generate stale-course reminders for the calling user (idempotent within 7 days)
CREATE OR REPLACE FUNCTION public.generate_inactivity_notifications()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  inserted INTEGER := 0;
  rec RECORD;
  last_activity TIMESTAMPTZ;
BEGIN
  IF uid IS NULL THEN RETURN 0; END IF;

  FOR rec IN
    SELECT e.id AS enrollment_id, e.course_id, c.title
    FROM public.enrollments e
    JOIN public.courses c ON c.id = e.course_id
    WHERE e.user_id = uid AND e.completed_at IS NULL
  LOOP
    SELECT MAX(GREATEST(COALESCE(lp.completed_at, lp.created_at), lp.created_at))
      INTO last_activity
      FROM public.lesson_progress lp
      WHERE lp.user_id = uid AND lp.enrollment_id = rec.enrollment_id;

    IF last_activity IS NULL OR last_activity < now() - INTERVAL '7 days' THEN
      -- Skip if recent reminder already exists
      IF NOT EXISTS (
        SELECT 1 FROM public.notifications
        WHERE user_id = uid AND course_id = rec.course_id
          AND type = 'course_inactive'
          AND created_at > now() - INTERVAL '7 days'
      ) THEN
        INSERT INTO public.notifications (user_id, type, title, message, link, course_id)
        VALUES (
          uid,
          'course_inactive',
          'Catch up on your course',
          'You haven''t made progress on "' || rec.title || '" in a while. Pick up where you left off!',
          '/course/' || rec.course_id || '/learn',
          rec.course_id
        );
        inserted := inserted + 1;
      END IF;
    END IF;
  END LOOP;

  RETURN inserted;
END;
$$;

-- Backfill: create completion notifications for already-completed enrollments
INSERT INTO public.notifications (user_id, type, title, message, link, course_id, created_at)
SELECT
  e.user_id,
  'course_completed',
  'Congrats on completing your Course!',
  'You completed "' || COALESCE(c.title, 'a course') || '". Tip: Sharing your achievements can motivate you and your network. Go download your certification now!',
  '/dashboard?tab=certificates',
  e.course_id,
  e.completed_at
FROM public.enrollments e
JOIN public.courses c ON c.id = e.course_id
WHERE e.completed_at IS NOT NULL
ON CONFLICT (user_id, course_id, type) WHERE type = 'course_completed' DO NOTHING;

ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;