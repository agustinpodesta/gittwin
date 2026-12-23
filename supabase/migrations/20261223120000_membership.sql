-- People choose to be in the pool. Only developers who joined (signed in with GitHub) or the
-- well-known starter set can be shown as someone's twin. Everyone else is a temporary lookup.
alter table public.dev_profiles
  add column if not exists joined_at     timestamptz,
  add column if not exists terms_version text,
  add column if not exists user_id       uuid references auth.users(id) on delete set null;
create unique index if not exists dev_profiles_user_idx on public.dev_profiles (user_id) where user_id is not null;

-- Anyone who removed themselves: never looked up, stored or matched again unless they rejoin.
create table if not exists public.opt_outs (
  username   text primary key,
  created_at timestamptz not null default now()
);
alter table public.opt_outs enable row level security;
revoke all on public.opt_outs from anon, authenticated;

-- Nobody can download the list of profiles. The Edge Function is the only reader.
drop policy if exists "public read profiles" on public.dev_profiles;
revoke all on public.dev_profiles from anon, authenticated;
revoke all on function public.find_dev_twins(text) from public, anon, authenticated;
grant execute on function public.find_dev_twins(text) to service_role;

-- Saved cards stay on the visitor's own device.
drop policy if exists "twin-cards anon upload" on storage.objects;

-- The anonymous feed row outlives the search it came from.
alter table public.feed drop constraint if exists feed_match_id_fkey;

-- 'famous' = the starter set, 'room' = people who joined.
create or replace function public.find_dev_twins(target_username text)
returns jsonb
language sql
stable
set search_path = public, extensions
as $$
  with t as (
    select embedding, outlier_category, themes from dev_profiles where username = lower(target_username)
  ),
  members as (select * from dev_profiles where is_seed or joined_at is not null),
  pool as (select count(*)::numeric as n from members),
  df as (select k, count(*) as n from members, unnest(themes) k group by k),
  overlap as (
    select p.username, sum(ln((pool.n + 8) / (df.n + 4))) as s
    from members p, t, pool, unnest(p.themes) k join df using (k)
    where p.themes && t.themes and k = any (t.themes)
    group by p.username
  ),
  ranked as (
    select p.*, (p.embedding <=> t.embedding) as dist, coalesce(o.s, 0) as theme_overlap,
           row_number() over (partition by p.joined_at is null order by p.embedding <=> t.embedding) as near_rank,
           row_number() over (partition by p.joined_at is null order by coalesce(o.s, 0) desc, p.embedding <=> t.embedding) as theme_rank
    from members p cross join t left join overlap o using (username)
    where p.username <> lower(target_username)
  )
  select jsonb_build_object(
    'famous', coalesce((select jsonb_agg(to_jsonb(c) - 'embedding') from ranked c where joined_at is null and (near_rank <= 12 or theme_rank <= 30)), '[]'::jsonb),
    'room',   coalesce((select jsonb_agg(to_jsonb(c) - 'embedding') from ranked c where joined_at is not null and (near_rank <= 12 or theme_rank <= 30)), '[]'::jsonb),
    'nemesis', (select to_jsonb(r) - 'embedding' from ranked r where is_seed order by dist desc limit 1),
    'far',     (select jsonb_agg(to_jsonb(c) - 'embedding') from (select * from ranked where is_seed order by dist desc limit 12) c),
    'theme_counts', coalesce((select jsonb_object_agg(k, n) from df), '{}'::jsonb),
    'pool_size',  (select n from pool),
    'shared_outlier', (select count(*) from members p, t where p.outlier_category = t.outlier_category)
  );
$$;

-- Both are called by the Edge Function only, after it has checked who is signed in.
create or replace function public.join_pool(p_username text, p_user uuid, p_terms text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update dev_profiles set user_id = null, joined_at = null, terms_version = null
    where user_id = p_user and username <> lower(p_username); -- renamed on GitHub
  update dev_profiles set user_id = p_user, terms_version = p_terms, joined_at = coalesce(joined_at, now())
    where username = lower(p_username);
  if not found then raise exception 'profile missing'; end if;
end $$;

create or replace function public.leave_pool(p_username text, p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare u text := lower(p_username);
begin
  insert into opt_outs (username) values (u) on conflict do nothing;
  update feed set a_name = null where lower(a_name) = u;
  update feed set b_name = null where lower(b_name) = u;
  delete from matches where user_a = u or user_b = u;
  delete from dev_profiles where username = u or user_id = p_user;
  delete from auth.users where id = p_user;
end $$;
revoke all on function public.join_pool(text, uuid, text), public.leave_pool(text, uuid) from public, anon, authenticated;
grant execute on function public.join_pool(text, uuid, text), public.leave_pool(text, uuid) to service_role;
grant all on public.opt_outs to service_role;

-- Looked up but never joined: gone after a day, along with the log of who searched what.
create extension if not exists pg_cron;
create or replace function public.forget_lookups()
returns void language sql security definer set search_path = public as $$
  delete from matches where created_at < now() - interval '1 day' and created_at > '2026-12-23 09:30+00';
  delete from dev_profiles where not is_seed and joined_at is null
    and updated_at < now() - interval '1 day' and updated_at > '2026-12-23 09:30+00';
$$;
revoke all on function public.forget_lookups() from public, anon, authenticated;
select cron.schedule('forget-lookups', '17 * * * *', 'select public.forget_lookups()');
