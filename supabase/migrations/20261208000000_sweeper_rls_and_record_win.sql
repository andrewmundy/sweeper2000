-- Lock down the sweeper tables and give signed-in players exactly the access the game needs.
-- Before this, RLS was on with no policies, so every read and write from the site was refused.
-- Coins stay server-authoritative: players can't write coin_count; only record_win() changes it.

-- Guests never touch the database.
revoke all on public.sweeper_users from anon;
revoke all on public.game_history from anon;

-- Signed-in players: read own row, create own row, rename self. No coin writes, no deletes.
revoke insert, update, delete, truncate, references, trigger on public.sweeper_users from authenticated;
grant select on public.sweeper_users to authenticated;
grant insert (username, emoji, auth_user_id, device_id) on public.sweeper_users to authenticated;
grant update (username, emoji) on public.sweeper_users to authenticated;

drop policy if exists "players read own row" on public.sweeper_users;
create policy "players read own row" on public.sweeper_users
  for select to authenticated using ((select auth.uid()) = auth_user_id);

drop policy if exists "players create own row" on public.sweeper_users;
create policy "players create own row" on public.sweeper_users
  for insert to authenticated with check ((select auth.uid()) = auth_user_id);

drop policy if exists "players rename self" on public.sweeper_users;
create policy "players rename self" on public.sweeper_users
  for update to authenticated
  using ((select auth.uid()) = auth_user_id)
  with check ((select auth.uid()) = auth_user_id);

-- Game history: read own games only; rows are written by record_win().
revoke insert, update, delete, truncate, references, trigger on public.game_history from authenticated;
grant select on public.game_history to authenticated;

drop policy if exists "players read own games" on public.game_history;
create policy "players read own games" on public.game_history
  for select to authenticated
  using (user_id in (select id from public.sweeper_users where auth_user_id = (select auth.uid())));

create index if not exists game_history_user_seed_idx on public.game_history (user_id, seed);

-- Record a free-play win and award coins once per board. Returns the new coin total.
create or replace function public.record_win(p_seed text, p_time int, p_coins int)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid;
  v_total int;
begin
  select id into v_user from public.sweeper_users where auth_user_id = (select auth.uid());
  if v_user is null then
    raise exception 'no player for this account' using errcode = '42501';
  end if;
  if p_seed !~ '^99A[0-9A-Za-z]{20}$' or p_time is null or p_time < 0 or p_time > 999 then
    raise exception 'invalid win' using errcode = '22023';
  end if;

  -- Only the first win on a given board pays out.
  if exists (select 1 from public.game_history where user_id = v_user and seed = p_seed and completed) then
    select coin_count into v_total from public.sweeper_users where id = v_user;
    return v_total;
  end if;

  insert into public.game_history (user_id, seed, time, game_mode, completed)
  values (v_user, p_seed, p_time, 'free-play', true);

  update public.sweeper_users
     set coin_count = coin_count + least(greatest(coalesce(p_coins, 0), 0), 20)
   where id = v_user
  returning coin_count into v_total;
  return v_total;
end;
$$;

-- Adopt an old guest row (keeps its name and coins) on first sign-in, if this account has no row yet.
create or replace function public.claim_guest(p_guest_id uuid)
returns setof public.sweeper_users
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'sign in first' using errcode = '42501';
  end if;
  if exists (select 1 from public.sweeper_users where auth_user_id = (select auth.uid())) then
    return;
  end if;
  return query
    update public.sweeper_users
       set auth_user_id = (select auth.uid())
     where id = p_guest_id and auth_user_id is null
    returning *;
end;
$$;

revoke all on function public.record_win(text, int, int) from public, anon;
revoke all on function public.claim_guest(uuid) from public, anon;
grant execute on function public.record_win(text, int, int) to authenticated;
grant execute on function public.claim_guest(uuid) to authenticated;
