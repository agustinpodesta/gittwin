-- GitTwin schema: AI-classified developer DNA (12 domain scores in pgvector), matches feed, card storage.
create extension if not exists vector with schema extensions;

create table if not exists public.dev_profiles (
  username            text primary key,           -- lowercased GitHub login
  display_name        text,
  avatar_url          text,
  bio                 text,
  location            text,                        -- null = not set on GitHub (don't render)
  company             text,
  followers           int not null default 0,
  github_created_at   timestamptz,
  account_age_years   numeric,
  top_languages       jsonb not null default '[]'::jsonb,  -- [{lang, pct}]
  coding_chronotype   text,                        -- "Nocturnal Owl"
  peak_hour           int check (peak_hour between 0 and 23),
  rhythm_window       text,                        -- "11 PM – 2 AM"
  rhythm_tz           text not null default 'utc', -- 'local' (from commit tz offsets) | 'utc'
  public_repos_count  int,
  total_stars         int,
  -- AI taxonomy (Spotify: top genre + top song + outlier song)
  primary_category    text not null,
  subcategories       jsonb not null default '[]'::jsonb,  -- ["RAG/pgvector", ...]
  core_repo           jsonb not null,                       -- {name, reason, category}
  outlier_repo        jsonb not null,                       -- {name, reason, category}
  outlier_category    text generated always as (outlier_repo->>'category') stored,
  vibe_persona        text,
  roast_line          text,
  classified_by       text not null default 'fallback',     -- 'ai' | 'fallback'
  -- 12 domain scores in fixed taxonomy order:
  -- frontend_ui, backend_api, ai_agents, devtools_cli, systems_infra, data_ml,
  -- mobile_apps, game_dev, creative_coding, security_crypto, open_source_maintainer, hackathon_sprinter
  embedding           extensions.vector(12) not null,
  is_seed             boolean not null default false,
  updated_at          timestamptz not null default now()
);
create index if not exists dev_profiles_seed_idx on public.dev_profiles (is_seed);
create index if not exists dev_profiles_outlier_idx on public.dev_profiles (outlier_category);

create table if not exists public.matches (
  id                uuid primary key default gen_random_uuid(),
  user_a            text not null references public.dev_profiles(username) on delete cascade,
  user_b            text not null references public.dev_profiles(username) on delete cascade,
  similarity_score  int not null check (similarity_score between 0 and 100),
  shared_traits     jsonb not null default '[]'::jsonb,
  card_image_url    text,
  created_at        timestamptz not null default now()
);
create index if not exists matches_created_at_idx on public.matches (created_at desc);

-- pgvector retrieval. Returns the 15 nearest FAMOUS builders (seed pool) and the 15 nearest
-- people in the ROOM (everyone else). The Edge Function re-ranks both lists, rewarding a shared
-- OUTLIER (the rare overlap that makes a match feel personal). Also returns the furthest profile
-- (nemesis) and how rare the target's outlier is.
create or replace function public.find_dev_twins(target_username text)
returns jsonb
language sql
stable
set search_path = public, extensions
as $$
  with t as (
    select embedding, outlier_category from dev_profiles where username = lower(target_username)
  ),
  ranked as (
    select p.*, (p.embedding <=> t.embedding) as dist
    from dev_profiles p, t
    where p.username <> lower(target_username)
  )
  select jsonb_build_object(
    'famous', coalesce((select jsonb_agg(to_jsonb(c) - 'embedding' order by c.dist)
                        from (select * from ranked where is_seed order by dist asc limit 15) c), '[]'::jsonb),
    'room',   coalesce((select jsonb_agg(to_jsonb(c) - 'embedding' order by c.dist)
                        from (select * from ranked where not is_seed order by dist asc limit 15) c), '[]'::jsonb),
    'nemesis',    (select to_jsonb(r) - 'embedding' from ranked r order by dist desc limit 1),
    'pool_size',  (select count(*) from dev_profiles),
    'shared_outlier', (select count(*) from dev_profiles p, t where p.outlier_category = t.outlier_category)
  );
$$;

-- RLS: public read; writes only via the Edge Function (service role bypasses RLS).
alter table public.dev_profiles enable row level security;
alter table public.matches      enable row level security;

drop policy if exists "public read profiles" on public.dev_profiles;
create policy "public read profiles" on public.dev_profiles for select using (true);
drop policy if exists "public read matches" on public.matches;
create policy "public read matches" on public.matches for select using (true);

-- Realtime ticker
do $$ begin
  alter publication supabase_realtime add table public.matches;
exception when duplicate_object then null; end $$;

-- Storage: public bucket for PNG share cards (PNG only, 2 MB max).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('twin-cards', 'twin-cards', true, 2097152, array['image/png'])
on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/png'];

drop policy if exists "twin-cards public read" on storage.objects;
create policy "twin-cards public read" on storage.objects
  for select using (bucket_id = 'twin-cards');

drop policy if exists "twin-cards anon upload" on storage.objects;
create policy "twin-cards anon upload" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'twin-cards');

-- Explicit grants (in case the project doesn't auto-expose new tables).
grant select on public.dev_profiles, public.matches to anon, authenticated;
grant execute on function public.find_dev_twins(text) to anon, authenticated;
