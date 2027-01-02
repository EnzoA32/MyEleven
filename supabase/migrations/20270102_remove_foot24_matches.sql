-- Remove only matches created by the Foot24 import.
-- Imported match IDs are generated with the "f24_" prefix.
BEGIN;

DELETE FROM public.match_events
WHERE match_id::text IN (
  SELECT id::text
  FROM public.matches
  WHERE id::text LIKE 'f24\_%' ESCAPE '\'
);

DELETE FROM public.lineups
WHERE match_id::text IN (
  SELECT id::text
  FROM public.matches
  WHERE id::text LIKE 'f24\_%' ESCAPE '\'
);

DELETE FROM public.convocations
WHERE match_id::text IN (
  SELECT id::text
  FROM public.matches
  WHERE id::text LIKE 'f24\_%' ESCAPE '\'
);

DELETE FROM public.matches
WHERE id::text LIKE 'f24\_%' ESCAPE '\';

COMMIT;
