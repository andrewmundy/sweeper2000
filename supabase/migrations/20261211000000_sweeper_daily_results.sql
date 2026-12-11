-- Daily puzzle results: one row per player per puzzle day.
-- Same pattern as record_win(): players can read their own rows, and only the
-- security-definer function record_daily() writes them.
-- Puzzle days roll over at midnight America/Los_Angeles (see lib/daily.ts).

create table if not exists public.sweeper_daily_results (
  user_id uuid not null references public.sweeper_users(id) on delete cascade,
  puzzle_date date not null,
  time int not null check (time between 0 and 999),
  mines_hit int not null default 0 check (mines_hit between 0 and 10),
  created_at timestamptz not null default now(),
  primary key (user_id, puzzle_date)
);

alter table public.sweeper_daily_results enable row level security;

revoke all on public.sweeper_daily_results from anon, authenticated;
grant select on public.sweeper_daily_results to authenticated;

drop policy if exists "players read own daily results" on public.sweeper_daily_results;
create policy "players read own daily results" on public.sweeper_daily_results
  for select to authenticated
  using (user_id in (select id from public.sweeper_users where auth_user_id = (select auth.uid())));

-- Save today's daily result (first finish only) and award coins once.
-- Accepts today or yesterday (Pacific), so a game started before midnight still counts.
-- Returns the player's coin total.
create or replace function public.record_daily(p_date date, p_time int, p_mines_hit int, p_coins int)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_today date := (now() at time zone 'America/Los_Angeles')::date;
  v_total int;
  v_rows int;
begin
  select id into v_user from public.sweeper_users where auth_user_id = (select auth.uid());
  if v_user is null then
    raise exception 'no player for this account' using errcode = '42501';
  end if;
  if p_date is null or p_date not in (v_today, v_today - 1) then
    raise exception 'not a current daily puzzle' using errcode = '22023';
  end if;

  insert into public.sweeper_daily_results (user_id, puzzle_date, time, mines_hit)
  values (v_user, p_date, least(greatest(coalesce(p_time, 999), 0), 999), least(greatest(coalesce(p_mines_hit, 0), 0), 10))
  on conflict (user_id, puzzle_date) do nothing;
  get diagnostics v_rows = row_count;

  if v_rows = 0 then
    select coin_count into v_total from public.sweeper_users where id = v_user;
    return v_total;
  end if;

  update public.sweeper_users
     set coin_count = coin_count + least(greatest(coalesce(p_coins, 0), 0), 20)
   where id = v_user
  returning coin_count into v_total;
  return v_total;
end;
$$;

revoke all on function public.record_daily(date, int, int, int) from public, anon;
grant execute on function public.record_daily(date, int, int, int) to authenticated;
