create table public.buslog_diaries (
 user_id uuid primary key references auth.users(id) on delete cascade,
 revision integer not null default 1,
 diary jsonb not null check(jsonb_typeof(diary)='object')
);
alter table public.buslog_diaries enable row level security;
revoke all on public.buslog_diaries from public, anon, authenticated;
grant select, insert, update on public.buslog_diaries to authenticated;
create policy buslog_own_diary on public.buslog_diaries for all to authenticated
using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
