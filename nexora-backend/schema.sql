-- NEXORA backend schema for Supabase (PostgreSQL). NOT yet connected to the site and NOT tested.
-- Run in Supabase: SQL Editor > New query > paste > Run.
create type app_role as enum ('student','teacher','admin');

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 24),
  role app_role not null default 'student',
  xp integer not null default 0 check (xp >= 0),
  streak integer not null default 0,
  last_active date,
  show_on_leaderboard boolean not null default false,  -- privacy: opt-in
  created_at timestamptz not null default now()
);
create table classes (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references profiles(id) on delete cascade,
  name text not null, join_code text unique not null default substr(md5(random()::text),1,6)
);
create table enrollments (
  class_id uuid references classes(id) on delete cascade,
  student_id uuid references profiles(id) on delete cascade,
  primary key (class_id, student_id)
);
create table quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  subject text not null, level smallint not null, correct smallint not null, total smallint not null,
  created_at timestamptz not null default now()
);
create table xp_transactions (
  id bigserial primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  amount integer not null, reason text not null, created_at timestamptz not null default now()
);
create table competitions (
  id uuid primary key default gen_random_uuid(),
  title text not null, status text not null default 'open' check (status in ('open','live','done')),
  created_by uuid references profiles(id), starts_at timestamptz
);
create table competition_players (
  competition_id uuid references competitions(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  score integer not null default 0,
  primary key (competition_id, user_id)
);
create table reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references profiles(id), target text not null, reason text not null,
  resolved boolean not null default false, created_at timestamptz not null default now()
);
create index on xp_transactions(user_id, created_at desc);
create index on quiz_attempts(user_id, created_at desc);
create index on competition_players(competition_id, score desc);

alter table profiles enable row level security;
alter table classes enable row level security;
alter table enrollments enable row level security;
alter table quiz_attempts enable row level security;
alter table xp_transactions enable row level security;
alter table competitions enable row level security;
alter table competition_players enable row level security;
alter table reports enable row level security;

create or replace function is_admin() returns boolean language sql stable security definer as
$$ select exists(select 1 from profiles where id = auth.uid() and role = 'admin') $$;

create policy "own profile read" on profiles for select using (id = auth.uid() or is_admin() or show_on_leaderboard);
create policy "own profile update" on profiles for update using (id = auth.uid()) with check (id = auth.uid() and role = (select role from profiles where id = auth.uid()));
create policy "own profile insert" on profiles for insert with check (id = auth.uid() and role = 'student');
create policy "own attempts" on quiz_attempts for all using (user_id = auth.uid() or is_admin()) with check (user_id = auth.uid());
create policy "own xp read" on xp_transactions for select using (user_id = auth.uid() or is_admin());
create policy "teacher classes" on classes for all using (teacher_id = auth.uid() or is_admin()) with check (teacher_id = auth.uid());
create policy "own enrollment" on enrollments for select using (student_id = auth.uid() or is_admin() or exists(select 1 from classes c where c.id = class_id and c.teacher_id = auth.uid()));
create policy "read competitions" on competitions for select using (true);
create policy "admin manages competitions" on competitions for all using (is_admin()) with check (is_admin());
create policy "read players" on competition_players for select using (true);
create policy "join competition" on competition_players for insert with check (user_id = auth.uid());
create policy "report content" on reports for insert with check (reporter_id = auth.uid());
create policy "admin reads reports" on reports for select using (is_admin());
-- NOTE: XP and competition scores must only be written by a server-side function (Edge Function) that validates answers,
-- never directly by the browser. That is the anti-cheat step.
-- Run this once in the Supabase SQL Editor if the app says "permission denied for table profiles".
-- It lets the website reach the tables. Row-level security still decides which rows each person can see or change.
grant usage on schema public to anon, authenticated;
grant select on profiles, competitions, competition_players to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function is_admin() to anon, authenticated;
