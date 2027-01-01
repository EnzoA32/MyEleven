-- My Eleven — espaces de discussion (vestiaire + salons événementiels)
create table if not exists public.chat_rooms (
  id text primary key,
  team_id text not null references public.teams(id) on delete cascade,
  title text not null,
  room_type text not null default 'event' check (room_type in ('lobby','event','topic')),
  event_date date,
  event_type text check (event_type is null or event_type in ('training','match','other')),
  archived_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now()
);
create table if not exists public.chat_messages (
  id text primary key,
  room_id text not null references public.chat_rooms(id) on delete cascade,
  team_id text not null references public.teams(id) on delete cascade,
  author_user_id uuid,
  author_player_id text,
  author_name text not null,
  author_role text not null check (author_role in ('coach','player')),
  body text not null check (char_length(body) between 1 and 3000),
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists chat_rooms_team_created_idx on public.chat_rooms(team_id, created_at desc);
create index if not exists chat_messages_room_created_idx on public.chat_messages(room_id, created_at asc);
alter table public.chat_rooms enable row level security;
alter table public.chat_messages enable row level security;
revoke all on public.chat_rooms, public.chat_messages from anon, authenticated;

create or replace function public.my11_chat_is_coach(p_team_id text)
returns boolean language sql stable security definer set search_path=public
as $$
  select exists(select 1 from public.team_members tm where tm.team_id=p_team_id and tm.user_id=auth.uid())
  or exists(select 1 from public.teams t where t.id=p_team_id and t.owner_id=auth.uid());
$$;

create or replace function public.my11_chat_access(p_team_id text,p_access_code text default null)
returns boolean language sql stable security definer set search_path=public
as $$
  select public.my11_chat_is_coach(p_team_id)
  or exists(select 1 from public.teams t where t.id=p_team_id and nullif(t.player_access_code,'') is not null and t.player_access_code=upper(coalesce(p_access_code,'')));
$$;

create or replace function public.my11_chat_list_rooms(p_team_id text,p_access_code text default null)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare result jsonb;
begin
  if not public.my11_chat_access(p_team_id,p_access_code) then raise exception 'Accès refusé'; end if;
  update public.chat_rooms set archived_at=coalesce(archived_at,now())
   where team_id=p_team_id and room_type='event' and event_date is not null and event_date < current_date;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) into result
  from (select r.id,r.title,r.room_type,r.event_date,r.event_type,r.archived_at,r.created_at,
    (select m.body from public.chat_messages m where m.room_id=r.id order by m.created_at desc limit 1) as last_message,
    (select m.created_at from public.chat_messages m where m.room_id=r.id order by m.created_at desc limit 1) as last_message_at
    from public.chat_rooms r where r.team_id=p_team_id) x;
  return result;
end; $$;

create or replace function public.my11_chat_get_messages(p_team_id text,p_room_id text,p_access_code text default null)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare result jsonb;
begin
  if not public.my11_chat_access(p_team_id,p_access_code) then raise exception 'Accès refusé'; end if;
  if not exists(select 1 from public.chat_rooms where id=p_room_id and team_id=p_team_id) then raise exception 'Discussion introuvable'; end if;
  select coalesce(jsonb_agg(to_jsonb(m) order by m.created_at asc),'[]'::jsonb) into result
  from (select id,room_id,author_player_id,author_name,author_role,body,pinned,created_at from public.chat_messages where room_id=p_room_id) m;
  return result;
end; $$;

drop function if exists public.my11_chat_send_message(text,text,text,text,text,text);
create or replace function public.my11_chat_send_message(p_team_id text,p_room_id text,p_body text,p_author_name text,p_player_id text default null,p_player_pin text default null,p_access_code text default null)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare is_coach boolean; player_name text; new_id text;
begin
  is_coach:=public.my11_chat_is_coach(p_team_id);
  if not public.my11_chat_access(p_team_id,p_access_code) then raise exception 'Accès refusé'; end if;
  if not exists(select 1 from public.chat_rooms where id=p_room_id and team_id=p_team_id and archived_at is null) then raise exception 'Cette discussion est archivée'; end if;
  if not is_coach then
    select concat_ws(' ',first_name,last_name) into player_name from public.players where id=p_player_id and team_id=p_team_id and pin=coalesce(p_player_pin,'');
    if player_name is null then raise exception 'Profil joueuse introuvable'; end if;
  end if;
  new_id:='msg_'||replace(gen_random_uuid()::text,'-','');
  insert into public.chat_messages(id,room_id,team_id,author_user_id,author_player_id,author_name,author_role,body)
  values(new_id,p_room_id,p_team_id,case when is_coach then auth.uid() else null end,case when is_coach then null else p_player_id end,
    case when is_coach then coalesce(nullif(trim(p_author_name),''),'Staff') else player_name end,
    case when is_coach then 'coach' else 'player' end,trim(p_body));
  return (select to_jsonb(m) from public.chat_messages m where m.id=new_id);
end; $$;

create or replace function public.my11_chat_create_room(p_team_id text,p_title text,p_room_type text default 'event',p_event_date date default null,p_event_type text default null)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare new_id text;
begin
  if not public.my11_chat_is_coach(p_team_id) then raise exception 'Seuls les coachs peuvent créer une discussion'; end if;
  if p_room_type not in ('event','topic') then raise exception 'Type de discussion invalide'; end if;
  if length(trim(coalesce(p_title,'')))<3 then raise exception 'Le titre est trop court'; end if;
  new_id:='room_'||replace(gen_random_uuid()::text,'-','');
  insert into public.chat_rooms(id,team_id,title,room_type,event_date,event_type,created_by,archived_at)
  values(new_id,p_team_id,trim(p_title),p_room_type,p_event_date,p_event_type,auth.uid(),
    case when p_event_date is not null and p_event_date<current_date then now() else null end);
  return (select to_jsonb(r) from public.chat_rooms r where r.id=new_id);
end; $$;

create or replace function public.my11_chat_pin_message(p_team_id text,p_message_id text,p_pinned boolean)
returns void language plpgsql security definer set search_path=public
as $$
begin
  if not public.my11_chat_is_coach(p_team_id) then raise exception 'Action réservée au staff'; end if;
  update public.chat_messages set pinned=p_pinned where id=p_message_id and team_id=p_team_id;
end; $$;

do $$
declare t record;
begin
  for t in select id from public.teams loop
    insert into public.chat_rooms(id,team_id,title,room_type)
    values('lobby_'||t.id,t.id,'Le Vestiaire','lobby') on conflict(id) do nothing;
  end loop;
end $$;

create or replace function public.my11_chat_ensure_lobby()
returns trigger language plpgsql security definer set search_path=public
as $$
begin
  insert into public.chat_rooms(id,team_id,title,room_type)
  values('lobby_'||new.id,new.id,'Le Vestiaire','lobby') on conflict(id) do nothing;
  return new;
end; $$;
drop trigger if exists my11_chat_team_lobby on public.teams;
create trigger my11_chat_team_lobby after insert on public.teams for each row execute function public.my11_chat_ensure_lobby();

grant execute on function public.my11_chat_is_coach(text) to anon,authenticated;
grant execute on function public.my11_chat_access(text,text) to anon,authenticated;
grant execute on function public.my11_chat_list_rooms(text,text) to anon,authenticated;
grant execute on function public.my11_chat_get_messages(text,text,text) to anon,authenticated;
grant execute on function public.my11_chat_send_message(text,text,text,text,text,text,text) to anon,authenticated;
grant execute on function public.my11_chat_create_room(text,text,text,date,text) to authenticated;
grant execute on function public.my11_chat_pin_message(text,text,boolean) to authenticated;

-- Disponibilités joueuses pour chaque match
create table if not exists public.match_availability (
  id bigint generated by default as identity primary key,
  team_id text not null references public.teams(id) on delete cascade,
  match_id text not null references public.matches(id) on delete cascade,
  player_id text not null references public.players(id) on delete cascade,
  status text not null check(status in ('available','unavailable','maybe')),
  reason text,
  updated_at timestamptz not null default now(),
  unique(match_id,player_id)
);
create index if not exists match_availability_team_match_idx on public.match_availability(team_id,match_id);
alter table public.match_availability enable row level security;
revoke all on public.match_availability from anon,authenticated;

create or replace function public.my11_match_availability_list(p_team_id text,p_match_id text,p_access_code text default null)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare result jsonb;
begin
  if not public.my11_chat_access(p_team_id,p_access_code) then raise exception 'Accès refusé'; end if;
  if not exists(select 1 from public.matches where id=p_match_id and team_id=p_team_id) then raise exception 'Match introuvable'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('player_id',a.player_id,'status',a.status,'reason',a.reason,'updated_at',a.updated_at,'first_name',p.first_name,'last_name',p.last_name) order by p.last_name,p.first_name),'[]'::jsonb)
  into result from public.match_availability a join public.players p on p.id=a.player_id
  where a.team_id=p_team_id and a.match_id=p_match_id;
  return result;
end; $$;

drop function if exists public.my11_match_availability_set(text,text,text,text,text,text);
create or replace function public.my11_match_availability_set(p_team_id text,p_match_id text,p_player_id text,p_status text,p_reason text default null,p_player_pin text default null,p_access_code text default null)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare result jsonb;
begin
  if not public.my11_chat_access(p_team_id,p_access_code) then raise exception 'Accès refusé'; end if;
  if p_status not in ('available','unavailable','maybe') then raise exception 'Statut invalide'; end if;
  if not exists(select 1 from public.matches where id=p_match_id and team_id=p_team_id and date>=current_date) then raise exception 'Ce match ne peut plus recevoir de réponse'; end if;
  if not exists(select 1 from public.players where id=p_player_id and team_id=p_team_id and pin=coalesce(p_player_pin,'')) then raise exception 'Profil joueuse ou PIN invalide'; end if;
  insert into public.match_availability(team_id,match_id,player_id,status,reason,updated_at)
  values(p_team_id,p_match_id,p_player_id,p_status,nullif(trim(coalesce(p_reason,'')),''),now())
  on conflict(match_id,player_id) do update set status=excluded.status,reason=excluded.reason,updated_at=now();
  select jsonb_build_object('player_id',a.player_id,'status',a.status,'reason',a.reason,'updated_at',a.updated_at,'first_name',p.first_name,'last_name',p.last_name)
  into result from public.match_availability a join public.players p on p.id=a.player_id where a.match_id=p_match_id and a.player_id=p_player_id;
  return result;
end; $$;
grant execute on function public.my11_match_availability_list(text,text,text) to anon,authenticated;
grant execute on function public.my11_match_availability_set(text,text,text,text,text,text,text) to anon,authenticated;
