-- My Eleven — corrige le type des identifiants staff dans les notifications.
-- team_members.user_id peut être exposé comme texte ; la table notifications attend un UUID.
create or replace function public.my11_notify_chat_message()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  if new.author_role='coach' then
    insert into public.my11_notifications(team_id,recipient_role,recipient_player_id,kind,title,body,target_page,dedupe_key)
    select new.team_id,'player',p.id,'message','Nouveau message dans le Vestiaire',
      left(new.author_name||' : '||new.body,240),'chat','chat_'||new.id
    from public.players p where p.team_id=new.team_id
    on conflict do nothing;
  else
    insert into public.my11_notifications(team_id,recipient_role,recipient_user_id,kind,title,body,target_page,dedupe_key)
    select new.team_id,'coach',staff.user_id,'message','Nouveau message dans le Vestiaire',
      left(new.author_name||' : '||new.body,240),'chat','chat_'||new.id
    from (
      select tm.user_id::uuid as user_id from public.team_members tm where tm.team_id=new.team_id
      union
      select t.owner_id::uuid as user_id from public.teams t where t.id=new.team_id and t.owner_id is not null
    ) staff
    where staff.user_id is not null
    on conflict do nothing;
  end if;
  return new;
end; $$;

create or replace function public.my11_process_training_reminders()
returns void language plpgsql security definer set search_path=public as $$
declare tr record; v_start timestamptz; v_present integer; v_missing integer; v_total integer;
begin
  for tr in
    select t.id,t.team_id,t.date,t.time
    from public.trainings t
    where t.date between current_date and current_date+2
      and nullif(trim(coalesce(t.time::text,'')),'') is not null
  loop
    begin
      v_start := (tr.date + tr.time::time) at time zone 'Europe/Brussels';
    exception when others then
      continue;
    end;

    if now() >= v_start - interval '24 hours' and now() < v_start - interval '24 hours' + interval '5 minutes' then
      insert into public.my11_notifications(team_id,recipient_role,recipient_player_id,kind,title,body,target_page,dedupe_key)
      select tr.team_id,'player',p.id,'attendance_reminder','Pense à confirmer ta présence',
        'La séance approche dans 24 heures. Indique si tu seras présente, absente ou excusée.',
        'calendar','attendance_24h_'||tr.id||'_'||p.id
      from public.players p
      left join public.attendance a on a.training_id=tr.id and a.player_id=p.id
      where p.team_id=tr.team_id and a.player_id is null
      on conflict do nothing;
    end if;

    if now() >= v_start - interval '2 hours' and now() < v_start - interval '2 hours' + interval '5 minutes' then
      select count(*) filter(where a.status='present'),count(*) filter(where a.player_id is null),count(*)
        into v_present,v_missing,v_total
      from public.players p
      left join public.attendance a on a.training_id=tr.id and a.player_id=p.id
      where p.team_id=tr.team_id;
      insert into public.my11_notifications(team_id,recipient_role,recipient_user_id,kind,title,body,target_page,dedupe_key)
      select tr.team_id,'coach',staff.user_id,'attendance_summary',
        'Bilan de la séance dans 2 heures',
        'Tu as '||coalesce(v_present,0)||' joueuses présentes aujourd''hui. '||
        case when coalesce(v_missing,0)>0 then 'Il manque '||v_missing||' réponses.' else 'Tout le monde a répondu.' end||
        ' Bonne séance !',
        'attendance','attendance_2h_'||tr.id
      from (
        select tm.user_id::uuid as user_id from public.team_members tm where tm.team_id=tr.team_id
        union
        select t.owner_id::uuid as user_id from public.teams t where t.id=tr.team_id and t.owner_id is not null
      ) staff
      where staff.user_id is not null
      on conflict do nothing;
    end if;
  end loop;
end; $$;

notify pgrst,'reload schema';
