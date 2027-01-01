-- My Eleven — dossiers modèles partagés pour les documents de l'équipe.
create table if not exists public.team_document_folders (
  id text primary key,
  team_id text not null references public.teams(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 100),
  created_at timestamptz not null default now(),
  created_by uuid
);
create unique index if not exists team_document_folders_team_name_idx
  on public.team_document_folders(team_id, lower(name));
create index if not exists team_document_folders_team_idx
  on public.team_document_folders(team_id, name);
alter table public.team_document_folders enable row level security;
revoke all on public.team_document_folders from anon, authenticated;

alter table public.team_documents
  add column if not exists folder_id text references public.team_document_folders(id) on delete set null;
create index if not exists team_documents_folder_idx
  on public.team_documents(team_id, folder_id, created_at desc);

-- Reprendre les catégories existantes comme dossiers pour ne pas perdre le classement actuel.
insert into public.team_document_folders(id, team_id, name)
select 'legacy-' || md5(team_id || ':' || category), team_id, category
from public.team_documents
where category is not null and length(trim(category)) >= 2
group by team_id, category
on conflict do nothing;

update public.team_documents d
set folder_id = f.id
from public.team_document_folders f
where d.folder_id is null
  and f.team_id = d.team_id
  and lower(f.name) = lower(d.category);

comment on table public.team_document_folders is
'Shared document template folders. Files inside remain available to the team.';
