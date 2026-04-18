-- Add suspension flag to profiles
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS is_suspended boolean NOT NULL DEFAULT false;

-- Allow admins to view all roles already covered by "Roles viewable by everyone".
-- Add an explicit policy permitting admins to fully manage profiles.is_suspended via existing UPDATE policy "Admins can update any profile" (already present).
-- No further policy changes needed.