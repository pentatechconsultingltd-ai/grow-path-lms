-- Add new columns to courses
ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS created_by uuid,
  ADD COLUMN IF NOT EXISTS subtitle text,
  ADD COLUMN IF NOT EXISTS short_description text,
  ADD COLUMN IF NOT EXISTS language text NOT NULL DEFAULT 'English',
  ADD COLUMN IF NOT EXISTS promo_video_url text,
  ADD COLUMN IF NOT EXISTS requirements text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS learning_outcomes text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS target_audience text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS tags text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'draft';

-- Backfill created_by from instructor_id for existing rows
UPDATE public.courses
SET created_by = instructor_id
WHERE created_by IS NULL;

-- Keep status in sync with existing is_published flag for existing rows
UPDATE public.courses
SET status = CASE WHEN is_published THEN 'published' ELSE 'draft' END
WHERE status = 'draft';

-- Helpful index for "courses I created" lookups
CREATE INDEX IF NOT EXISTS idx_courses_created_by ON public.courses(created_by);

-- Allow status values we support
ALTER TABLE public.courses
  DROP CONSTRAINT IF EXISTS courses_status_check;
ALTER TABLE public.courses
  ADD CONSTRAINT courses_status_check
  CHECK (status IN ('draft','published','archived'));

-- Update RLS so admins inserting courses can stamp created_by = themselves
-- while instructor_id may point to any chosen instructor.
-- (Existing admin ALL policy already allows this; no change needed there.)

-- Refresh updated_at trigger if not already attached
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'update_courses_updated_at'
  ) THEN
    CREATE TRIGGER update_courses_updated_at
    BEFORE UPDATE ON public.courses
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;