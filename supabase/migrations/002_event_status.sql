-- Миграция 002: добавление статусов без удаления существующих событий.
alter table public.events
  add column if not exists status text not null default 'published';

alter table public.events
  drop constraint if exists events_status_check;

alter table public.events
  add constraint events_status_check
  check (status in ('draft', 'published', 'cancelled'));

-- Пересоздаём политики, учитывающие статус публикации.
drop policy if exists "Events can be read before status migration" on public.events;
drop policy if exists "Public can read published events" on public.events;
drop policy if exists "Creators can read own events" on public.events;

create policy "Public can read published events"
on public.events for select to anon, authenticated
using (status = 'published');

create policy "Creators can read own events"
on public.events for select to authenticated
using (creator_id = auth.uid());

-- Проверка запрета записи на неопубликованные, отменённые и прошедшие события.
create or replace function public.check_event_registration()
returns trigger language plpgsql security definer
set search_path = public
as $$
declare event_row public.events%rowtype;
begin
  select * into event_row from public.events where id = new.event_id;
  if not found then raise exception 'Мероприятие не найдено'; end if;
  if event_row.status <> 'published' then raise exception 'Мероприятие не опубликовано или отменено'; end if;
  if event_row.starts_at <= now() then raise exception 'Мероприятие уже началось или завершилось'; end if;
  return new;
end;
$$;

drop trigger if exists trg_check_event_registration on public.event_members;
create trigger trg_check_event_registration
before insert on public.event_members
for each row execute function public.check_event_registration();


-- Обновляем безопасный счётчик после появления поля status.
create or replace function public.get_event_member_count(p_event_id uuid)
returns bigint language sql stable security definer
set search_path = public
as $$
  select count(*) from public.event_members em
  where em.event_id = p_event_id
    and exists (
      select 1 from public.events e
      where e.id = em.event_id
        and (e.status = 'published' or e.creator_id = auth.uid())
    );
$$;
grant execute on function public.get_event_member_count(uuid) to anon, authenticated;
