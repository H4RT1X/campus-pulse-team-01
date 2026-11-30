-- CAMPUS PULSE: исходная схема базы данных
create extension if not exists pgcrypto;

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 5 and 80),
  description text not null check (char_length(trim(description)) between 15 and 600),
  category text not null check (category in ('Образование','Культура','Спорт','Наука','Развлечения','Волонтёрство')),
  starts_at timestamptz not null,
  location text not null check (char_length(trim(location)) > 0),
  cover_style text not null default 'violet' check (cover_style in ('violet','orange','green','blue')),
  created_at timestamptz not null default now()
);

create table if not exists public.event_members (
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

create index if not exists events_starts_at_idx on public.events(starts_at);
create index if not exists events_creator_id_idx on public.events(creator_id);
create index if not exists event_members_user_id_idx on public.event_members(user_id);

-- RLS включается здесь; политики статуса будут дополнены после миграции.
alter table public.events enable row level security;
alter table public.event_members enable row level security;

grant select, insert, update, delete on public.events to authenticated;
grant select on public.events to anon;
grant select, insert, delete on public.event_members to authenticated;

-- До миграции статусов доступно чтение событий; миграция заменит эту
-- политику на чтение только published для гостей и собственных событий автора.
create policy "Events can be read before status migration"
on public.events for select to anon, authenticated
using (true);

create policy "Users can create own events"
on public.events for insert to authenticated
with check (creator_id = auth.uid());

create policy "Creators can update own events"
on public.events for update to authenticated
using (creator_id = auth.uid())
with check (creator_id = auth.uid());

create policy "Creators can delete own events"
on public.events for delete to authenticated
using (creator_id = auth.uid());

create policy "Users can read own registrations"
on public.event_members for select to authenticated
using (user_id = auth.uid() or exists (
  select 1 from public.events e where e.id = event_id and e.creator_id = auth.uid()
));

create policy "Users can join as themselves"
on public.event_members for insert to authenticated
with check (user_id = auth.uid());

create policy "Users can cancel own registrations"
on public.event_members for delete to authenticated
using (user_id = auth.uid());

-- Запись разрешена только на опубликованное будущее мероприятие.
create or replace function public.check_event_registration()
returns trigger language plpgsql security definer
set search_path = public
as $$
declare event_row public.events%rowtype;
begin
  select * into event_row from public.events where id = new.event_id;
  if not found then raise exception 'Мероприятие не найдено'; end if;
  if event_row.status <> 'published' then raise exception 'Запись доступна только на опубликованные мероприятия'; end if;
  if event_row.starts_at <= now() then raise exception 'Нельзя записаться на прошедшее мероприятие'; end if;
  return new;
end;
$$;

drop trigger if exists trg_check_event_registration on public.event_members;
create trigger trg_check_event_registration
before insert on public.event_members
for each row execute function public.check_event_registration();

-- Не раскрываем персональные данные участников: клиенту доступен только count через безопасный RPC.
create or replace function public.get_event_member_count(p_event_id uuid)
returns bigint language sql stable security definer
set search_path = public
as $$
  select count(*) from public.event_members em
  where em.event_id = p_event_id
  and exists (
    select 1 from public.events e
    where e.id = em.event_id
      and (e.creator_id = auth.uid() or auth.uid() is not null)
  );
$$;
grant execute on function public.get_event_member_count(uuid) to anon, authenticated;
