-- What people care about, read from their own words (bio, READMEs, repo descriptions, dependencies).
alter table public.dev_profiles
  add column if not exists interests jsonb  not null default '[]'::jsonb,  -- [{key, weight, evidence:[{source, repo, quote, word}]}]
  add column if not exists themes    text[] not null default '{}',         -- interest keys, for the index
  add column if not exists libs      jsonb  not null default '{}'::jsonb,  -- {"Three.js": ["owner/repo"]}
  add column if not exists projects  jsonb  not null default '[]'::jsonb;  -- [{name, url, about, made_with, stars, themes}]
create index if not exists dev_profiles_themes_idx on public.dev_profiles using gin (themes);

-- Candidates now come from two directions: nearest by stack (pgvector) and most shared interests,
-- where a rare shared interest counts more than a common one. The Edge Function makes the final call.
create or replace function public.find_dev_twins(target_username text)
returns jsonb
language sql
stable
set search_path = public, extensions
as $$
  with t as (
    select embedding, outlier_category, themes from dev_profiles where username = lower(target_username)
  ),
  pool as (select count(*)::numeric as n from dev_profiles),
  df as (select k, count(*) as n from dev_profiles, unnest(themes) k group by k),
  overlap as (
    select p.username, sum(ln((pool.n + 8) / (df.n + 4))) as s
    from dev_profiles p, t, pool, unnest(p.themes) k join df using (k)
    where p.themes && t.themes and k = any (t.themes)
    group by p.username
  ),
  ranked as (
    select p.*, (p.embedding <=> t.embedding) as dist, coalesce(o.s, 0) as theme_overlap,
           row_number() over (partition by p.is_seed order by p.embedding <=> t.embedding) as near_rank,
           row_number() over (partition by p.is_seed order by coalesce(o.s, 0) desc, p.embedding <=> t.embedding) as theme_rank
    from dev_profiles p cross join t left join overlap o using (username)
    where p.username <> lower(target_username)
  )
  select jsonb_build_object(
    'famous', coalesce((select jsonb_agg(to_jsonb(c) - 'embedding') from ranked c where is_seed and (near_rank <= 12 or theme_rank <= 30)), '[]'::jsonb),
    'room',   coalesce((select jsonb_agg(to_jsonb(c) - 'embedding') from ranked c where not is_seed and (near_rank <= 12 or theme_rank <= 30)), '[]'::jsonb),
    'nemesis', (select to_jsonb(r) - 'embedding' from ranked r order by dist desc limit 1),
    'far',     (select jsonb_agg(to_jsonb(c) - 'embedding') from (select * from ranked order by dist desc limit 12) c),
    'theme_counts', coalesce((select jsonb_object_agg(k, n) from df), '{}'::jsonb),
    'pool_size',  (select n from pool),
    'shared_outlier', (select count(*) from dev_profiles p, t where p.outlier_category = t.outlier_category)
  );
$$;
