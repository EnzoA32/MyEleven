-- Ensure the chat authorization helpers exist before the room/message RPCs.
-- This migration is safe to re-run and repairs databases where the initial chat
-- migration was only partially applied.
create or replace function public.my11_chat_is_coach(p_team_id text)
returns boolean
language sql
stable
security definer
set search_path=public
as $$
  select exists (
    select 1 from public.team_members tm
    where tm.team_id=p_team_id and tm.user_id=auth.uid()
  )
  or exists (
    select 1 from public.teams t
    where t.id=p_team_id and t.owner_id=auth.uid()
  );
$$;

create or replace function public.my11_chat_access(
  p_team_id text,
  p_access_code text default null
)
returns boolean
language sql
stable
security definer
set search_path=public
as $$
  select public.my11_chat_is_coach(p_team_id)
  or exists (
    select 1 from public.teams t
    where t.id=p_team_id
      and nullif(t.player_access_code,'') is not null
      and t.player_access_code=upper(coalesce(p_access_code,''))
  );
$$;

grant execute on function public.my11_chat_is_coach(text) to anon,authenticated;
grant execute on function public.my11_chat_access(text,text) to anon,authenticated;

-- Recreate the room-list RPC after its access dependency is guaranteed.
create or replace function public.my11_chat_list_rooms(
  p_team_id text,
  p_access_code text default null
)
returns jsonb
language plpgsql
security definer
set search_path=public
as $$
declare result jsonb;
begin
  if not public.my11_chat_access(p_team_id,p_access_code) then
    raise exception 'Accès refusé';
  end if;

  update public.chat_rooms
     set archived_at=coalesce(archived_at,now())
   where team_id=p_team_id
     and room_type='event'
     and event_date is not null
     and event_date < current_date;

  select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb)
    into result
    from (
      select r.id,r.title,r.room_type,r.event_date,r.event_type,r.archived_at,r.created_at,
        (select m.body from public.chat_messages m
          where m.room_id=r.id and m.team_id=r.team_id
          order by m.created_at desc limit 1) as last_message,
        (select m.created_at from public.chat_messages m
          where m.room_id=r.id and m.team_id=r.team_id
          order by m.created_at desc limit 1) as last_message_at
      from public.chat_rooms r
      where r.team_id=p_team_id
    ) x;

  return result;
end;
$$;

grant execute on function public.my11_chat_list_rooms(text,text) to anon,authenticated;
notify pgrst,'reload schema';
