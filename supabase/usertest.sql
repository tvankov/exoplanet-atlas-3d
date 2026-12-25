-- The user test behind ?test=1 (web/usertest.js). Run it once in the SQL editor of the Supabase project; it can be run again.
-- One row per finished step. No name, no account, no IP address. Visitors may only add rows: nobody can read, change or delete them
-- through the web. The results are read in the dashboard of the project.
create table if not exists public.usertest (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  run uuid not null,
  step text not null check (step in ('start', 'look', 'mars', 'home', 'sky', 'lang', 'button', 'last')),
  result text not null check (result in ('start', 'done', 'gave_up', 'answer')),
  seconds integer check (seconds between 0 and 36000),
  answer text check (char_length(answer) <= 1000),
  device text check (char_length(device) <= 40),
  lang text check (char_length(lang) <= 5)
);

alter table public.usertest enable row level security;
revoke all on public.usertest from anon, authenticated;
grant insert on public.usertest to anon, authenticated;
drop policy if exists usertest_add on public.usertest;
create policy usertest_add on public.usertest for insert to anon, authenticated with check (true);

-- The privacy page promises to delete the rows within a year; by hand:
--   delete from public.usertest where created_at < now() - interval '11 months';
--
-- Results, to paste into the SQL editor:
--
-- How each task went:
--   select step, count(*) filter (where result = 'done') as geschafft, count(*) filter (where result = 'gave_up') as aufgegeben,
--          percentile_cont(0.5) within group (order by seconds) filter (where result = 'done') as sekunden_mitte
--   from public.usertest where step in ('mars', 'home', 'sky', 'lang') group by step;
--
-- What people wrote:
--   select created_at, step, answer, device from public.usertest where answer is not null order by created_at;
