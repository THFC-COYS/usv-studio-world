-- The Studio World: production schema (Supabase, project usv-studio-world)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text, display_name text not null default 'Student',
  role text not null default 'Student', created_at timestamptz default now());
create table if not exists public.offices (
  id uuid primary key default gen_random_uuid(),
  owner uuid references public.profiles(id) on delete cascade,
  name text not null, title text default 'Faculty, University of Silicon Valley',
  course text default '', hours text default 'Set in your profile',
  blurb text default '', is_open boolean default true, created_at timestamptz default now());
create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  owner uuid references public.profiles(id) on delete cascade,
  office_name text, type text default 'Notes', title text not null,
  note text default '', file_url text, created_at timestamptz default now());
create table if not exists public.studios (
  id text primary key, name text not null, crew text, focus text default '',
  updated_at timestamptz default now());
insert into public.studios (id,name,crew,focus) values
 ('tasman','Tasman Studio','Crew Atlas','Venture builds and board prep for ENT 595.'),
 ('diablo','Diablo Studio','Wholly','Prototype sprints and safety-flow testing.'),
 ('palm','Palm Studio','Pixelforge','Playtests and level reviews.'),
 ('mission','Mission Studio',null,'Unassigned and ready.')
 on conflict (id) do nothing;
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  studio_id text references public.studios(id), author uuid references public.profiles(id),
  author_name text, text text not null, created_at timestamptz default now());
create table if not exists public.meeting_requests (
  id uuid primary key default gen_random_uuid(),
  office_owner uuid references public.profiles(id), office_name text not null,
  requester uuid references public.profiles(id), requester_name text,
  topic text, slot text, status text default 'open', created_at timestamptz default now());
alter table public.profiles enable row level security;
alter table public.offices enable row level security;
alter table public.resources enable row level security;
alter table public.studios enable row level security;
alter table public.notes enable row level security;
alter table public.meeting_requests enable row level security;
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select to authenticated using (true);
drop policy if exists profiles_write on public.profiles;
create policy profiles_write on public.profiles for all to authenticated using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists offices_read on public.offices;
create policy offices_read on public.offices for select to authenticated using (true);
drop policy if exists offices_write on public.offices;
create policy offices_write on public.offices for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
drop policy if exists resources_read on public.resources;
create policy resources_read on public.resources for select to authenticated using (true);
drop policy if exists resources_write on public.resources;
create policy resources_write on public.resources for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
drop policy if exists studios_read on public.studios;
create policy studios_read on public.studios for select to anon, authenticated using (true);
drop policy if exists studios_update on public.studios;
create policy studios_update on public.studios for update to authenticated using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'Faculty')) with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'Faculty'));
drop policy if exists notes_read on public.notes;
create policy notes_read on public.notes for select to authenticated using (true);
drop policy if exists notes_insert on public.notes;
create policy notes_insert on public.notes for insert to authenticated with check (author = auth.uid());
drop policy if exists notes_delete on public.notes;
create policy notes_delete on public.notes for delete to authenticated using (author = auth.uid());
drop policy if exists meet_insert on public.meeting_requests;
create policy meet_insert on public.meeting_requests for insert to authenticated with check (requester = auth.uid());
drop policy if exists meet_read on public.meeting_requests;
create policy meet_read on public.meeting_requests for select to authenticated using (requester = auth.uid() or office_owner = auth.uid());
drop policy if exists meet_update on public.meeting_requests;
create policy meet_update on public.meeting_requests for update to authenticated using (office_owner = auth.uid()) with check (office_owner = auth.uid());
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, display_name, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'display_name','Student'), coalesce(new.raw_user_meta_data->>'role','Student'));
  if coalesce(new.raw_user_meta_data->>'role','Student') = 'Faculty' then
    insert into public.offices (owner, name) values (new.id, coalesce(new.raw_user_meta_data->>'display_name','Faculty'));
  end if;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();
insert into storage.buckets (id, name, public) values ('shelf-files','shelf-files', true)
on conflict (id) do nothing;
drop policy if exists shelf_public_read on storage.objects;
create policy shelf_public_read on storage.objects for select to anon, authenticated using (bucket_id = 'shelf-files');
drop policy if exists shelf_auth_insert on storage.objects;
create policy shelf_auth_insert on storage.objects for insert to authenticated with check (bucket_id = 'shelf-files');
drop policy if exists shelf_own_delete on storage.objects;
create policy shelf_own_delete on storage.objects for delete to authenticated using (bucket_id = 'shelf-files' and owner = auth.uid());
alter publication supabase_realtime add table public.notes;
alter publication supabase_realtime add table public.studios;
alter publication supabase_realtime add table public.meeting_requests;

-- Part 2 (2026-11-28): office boards (Trello-style) and notebooks (OneNote-style)
create table if not exists public.board_cards (
  id uuid primary key default gen_random_uuid(),
  office_owner uuid references public.profiles(id) on delete cascade,
  column_key text not null default 'plan', title text not null, body text default '',
  file_url text, file_name text, position int default 0, created_at timestamptz default now());
create table if not exists public.notebook_pages (
  id uuid primary key default gen_random_uuid(),
  office_owner uuid references public.profiles(id) on delete cascade,
  section text not null default 'Notes', title text not null, body text default '',
  created_at timestamptz default now(), updated_at timestamptz default now());
alter table public.board_cards enable row level security;
alter table public.notebook_pages enable row level security;
drop policy if exists board_read on public.board_cards;
create policy board_read on public.board_cards for select to authenticated using (true);
drop policy if exists board_write on public.board_cards;
create policy board_write on public.board_cards for all to authenticated using (office_owner = auth.uid()) with check (office_owner = auth.uid());
drop policy if exists nb_read on public.notebook_pages;
create policy nb_read on public.notebook_pages for select to authenticated using (true);
drop policy if exists nb_write on public.notebook_pages;
create policy nb_write on public.notebook_pages for all to authenticated using (office_owner = auth.uid()) with check (office_owner = auth.uid());

-- Part 3 (2026-11-28): gamification (activity streaks, Sparks points, badges)
create table if not exists public.user_activity (
  user_id uuid references public.profiles(id) on delete cascade,
  day date not null, primary key (user_id, day));
create table if not exists public.points_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  action text not null, points int not null, day date not null,
  created_at timestamptz default now());
create unique index if not exists points_checkin_once on public.points_events (user_id, day) where action = 'checkin';
create table if not exists public.achievements (
  user_id uuid references public.profiles(id) on delete cascade,
  key text not null, earned_at timestamptz default now(), primary key (user_id, key));
alter table public.user_activity enable row level security;
alter table public.points_events enable row level security;
alter table public.achievements enable row level security;
drop policy if exists activity_read on public.user_activity;
create policy activity_read on public.user_activity for select to authenticated using (true);
drop policy if exists activity_write on public.user_activity;
create policy activity_write on public.user_activity for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists points_read on public.points_events;
create policy points_read on public.points_events for select to authenticated using (true);
drop policy if exists points_insert on public.points_events;
create policy points_insert on public.points_events for insert to authenticated with check (user_id = auth.uid());
drop policy if exists ach_read on public.achievements;
create policy ach_read on public.achievements for select to authenticated using (true);
drop policy if exists ach_insert on public.achievements;
create policy ach_insert on public.achievements for insert to authenticated with check (user_id = auth.uid());

-- Part 4 (2026-11-28): twin inbox (questions routed past the twin to the human layer)
create table if not exists public.twin_questions (
  id uuid primary key default gen_random_uuid(),
  office_owner uuid references public.profiles(id) on delete set null,
  office_name text not null,
  asker uuid references public.profiles(id) on delete set null,
  asker_name text not null,
  question text not null,
  answer text,
  status text not null default 'open',
  created_at timestamptz default now());
alter table public.twin_questions enable row level security;
drop policy if exists twin_q_read on public.twin_questions;
create policy twin_q_read on public.twin_questions for select to authenticated using (asker = auth.uid() or office_owner = auth.uid() or status = 'answered');
drop policy if exists twin_q_insert on public.twin_questions;
create policy twin_q_insert on public.twin_questions for insert to authenticated with check (asker = auth.uid());
drop policy if exists twin_q_update on public.twin_questions;
create policy twin_q_update on public.twin_questions for update to authenticated using (office_owner = auth.uid()) with check (office_owner = auth.uid());

-- Part 5 (2026-11-28): classroom screen state (seats ride on realtime presence)
create table if not exists public.classroom_state (
  classroom_id text primary key,
  screen_title text, screen_url text,
  set_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz default now());
insert into public.classroom_state (classroom_id, screen_title) values
  ('mission', 'Mission Control: no class video yet'),
  ('arcade', 'Pixel Arcade: no class video yet')
  on conflict (classroom_id) do nothing;
alter table public.classroom_state enable row level security;
drop policy if exists class_read on public.classroom_state;
create policy class_read on public.classroom_state for select to authenticated using (true);
drop policy if exists class_write on public.classroom_state;
create policy class_write on public.classroom_state for update to authenticated
  using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'Faculty'))
  with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'Faculty'));
alter publication supabase_realtime add table public.classroom_state;

-- Part 6: photo avatars (profiles.avatar_url holds the public storage URL)
alter table public.profiles add column if not exists avatar_url text;
