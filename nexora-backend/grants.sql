-- Run this once in the Supabase SQL Editor if the app says "permission denied for table profiles".
-- It lets the website reach the tables. Row-level security still decides which rows each person can see or change.
grant usage on schema public to anon, authenticated;
grant select on profiles, competitions, competition_players to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on function is_admin() to anon, authenticated;
