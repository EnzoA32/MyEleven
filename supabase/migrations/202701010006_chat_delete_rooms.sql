-- Allow staff to delete chat rooms, but never the main team lobby.
create or replace function public.my11_chat_delete_room(
  p_team_id text,
  p_room_id text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.my11_chat_is_coach(p_team_id) then
    raise exception 'Action réservée au staff';
  end if;

  if not exists (
    select 1
    from public.chat_rooms
    where id = p_room_id and team_id = p_team_id
  ) then
    raise exception 'Discussion introuvable';
  end if;

  if exists (
    select 1
    from public.chat_rooms
    where id = p_room_id and team_id = p_team_id
      and room_type = 'lobby'
  ) then
    raise exception 'Le Vestiaire principal ne peut pas être supprimé';
  end if;

  delete from public.chat_rooms
  where id = p_room_id and team_id = p_team_id;
end;
$$;

grant execute on function public.my11_chat_delete_room(text,text) to authenticated;
notify pgrst, 'reload schema';
