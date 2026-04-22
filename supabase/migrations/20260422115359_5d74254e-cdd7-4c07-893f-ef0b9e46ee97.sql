-- Create search_history table to persist user search queries
CREATE TABLE IF NOT EXISTS public.search_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID,
  query TEXT NOT NULL,
  filters JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_search_history_user_created
  ON public.search_history (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_search_history_created
  ON public.search_history (created_at DESC);

ALTER TABLE public.search_history ENABLE ROW LEVEL SECURITY;

-- Users can read their own search history
CREATE POLICY "Users can view own search history"
ON public.search_history
FOR SELECT
USING (auth.uid() = user_id);

-- Authenticated users can insert their own searches
CREATE POLICY "Users can record own searches"
ON public.search_history
FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- Anonymous (unauthenticated) users may also record searches with NULL user_id
CREATE POLICY "Anonymous searches allowed"
ON public.search_history
FOR INSERT
TO anon
WITH CHECK (user_id IS NULL);

-- Users can delete their own searches (e.g. clear history)
CREATE POLICY "Users can delete own search history"
ON public.search_history
FOR DELETE
USING (auth.uid() = user_id);