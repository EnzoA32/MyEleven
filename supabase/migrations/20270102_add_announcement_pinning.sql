-- Run this once in the Supabase SQL Editor for the My Eleven project.
ALTER TABLE public.announcements
ADD COLUMN IF NOT EXISTS is_pinned boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS announcements_team_pinned_date_idx
ON public.announcements (team_id, is_pinned DESC, date ASC);
