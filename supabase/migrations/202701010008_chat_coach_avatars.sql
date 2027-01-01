-- My Eleven — afficher la photo du profil coach dans le chat.
-- Les messages coach conservent author_user_id ; la photo est stockée dans coach_profiles.data.photo.
create or replace function public.my11_chat_get_messages(
  p_team_id text,
  p_room_id text,
  p_access_code text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  result jsonb;
begin
  if not public.my11_chat_access(p_team_id,p_access_code) then
    raise exception 'Accès refusé';
  end if;

  if not exists (
    select 1 from public.chat_rooms
    where id=p_room_id and team_id=p_team_id
  ) then
    raise exception 'Discussion introuvable';
  end if;

  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id',m.id,
      'room_id',m.room_id,
      'author_player_id',m.author_player_id,
      'author_name',m.author_name,
      'author_role',m.author_role,
      'author_photo',coalesce(p.photo,cp.data->>'photo'),
      'body',m.body,
      'pinned',m.pinned,
      'created_at',m.created_at
    ) order by m.created_at asc
  ),'[]'::jsonb)
  into result
  from public.chat_messages m
  left join public.players p
    on p.id=m.author_player_id and p.team_id=m.team_id
  left join public.coach_profiles cp
    on cp.user_id=m.author_user_id
  where m.room_id=p_room_id and m.team_id=p_team_id;

  return result;
end;
$$;

grant execute on function public.my11_chat_get_messages(text,text,text) to anon,authenticated;
notify pgrst, 'reload schema';
