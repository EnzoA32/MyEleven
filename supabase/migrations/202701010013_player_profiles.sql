-- My Eleven — additional player profile fields
alter table public.players
  add column if not exists birth_date date,
  add column if not exists bio text;

-- Keep the existing birth_year field for older screens and reports.
update public.players
set birth_year = extract(year from birth_date)::integer
where birth_date is not null
  and birth_year is distinct from extract(year from birth_date)::integer;

notify pgrst, 'reload schema';
