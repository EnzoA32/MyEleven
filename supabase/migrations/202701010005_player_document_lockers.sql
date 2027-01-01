-- My Eleven — casiers documentaires privés
-- Toutes les lectures/écritures passent par l'Edge Function my11-documents.
create table if not exists public.player_document_cases (
  id text primary key,
  team_id text not null references public.teams(id) on delete cascade,
  player_id text not null references public.players(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 160),
  category text not null default 'Administratif',
  status text not null default 'to_complete'
    check (status in ('to_complete','club_processing','finalized')),
  template_path text,
  player_path text,
  final_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  player_uploaded_at timestamptz,
  finalized_at timestamptz,
  created_by uuid
);
create index if not exists player_document_cases_team_status_idx
  on public.player_document_cases(team_id,status,updated_at desc);
create index if not exists player_document_cases_player_idx
  on public.player_document_cases(team_id,player_id,updated_at desc);
alter table public.player_document_cases enable row level security;
revoke all on public.player_document_cases from anon, authenticated;

create table if not exists public.team_documents (
  id text primary key,
  team_id text not null references public.teams(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 160),
  category text not null default 'Autres',
  file_path text not null,
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  created_by uuid
);
create index if not exists team_documents_team_idx on public.team_documents(team_id,pinned desc,created_at desc);
alter table public.team_documents enable row level security;
revoke all on public.team_documents from anon, authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('my11-private-documents','my11-private-documents',false,15728640,array['application/pdf'])
on conflict(id) do update set public=false,file_size_limit=15728640,allowed_mime_types=array['application/pdf'];

drop policy if exists "my11 private documents no direct access" on storage.objects;
create policy "my11 private documents no direct access"
on storage.objects as restrictive for all to anon,authenticated
using (bucket_id <> 'my11-private-documents')
with check (bucket_id <> 'my11-private-documents');

comment on table public.player_document_cases is
'Private player document workflow. Access only through my11-documents Edge Function.';
comment on table public.team_documents is
'Private team document library. Access only through my11-documents Edge Function.';

-- Secret individuel du casier : le code n'est jamais stocké en clair.
create table if not exists public.player_document_access (
  team_id text not null references public.teams(id) on delete cascade,
  player_id text not null references public.players(id) on delete cascade,
  access_key_hash text not null,
  updated_at timestamptz not null default now(),
  primary key(team_id,player_id)
);
alter table public.player_document_access enable row level security;
revoke all on public.player_document_access from anon, authenticated;
