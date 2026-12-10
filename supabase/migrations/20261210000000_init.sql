-- GitTwin schema: profiles + 16-dim pgvector embeddings, matches feed, card storage.
create extension if not exists vector with schema extensions;

create table if not exists public.dev_profiles (
  username            text primary key,           -- lowercased GitHub login
  display_name        text,
  avatar_url          text,
  bio                 text,
  location            text not null default 'Somewhere in the Cloud',
  github_created_at   timestamptz,
  account_age_years   numeric,
  zodiac_sign         text,
  top_languages       jsonb not null default '[]'::jsonb,  -- [{lang, pct}]
  coding_chronotype   text,
  peak_hour           int check (peak_hour between 0 and 23),
  public_repos_count  int,
  total_stars         int,
  vibe_badge          text,
  roast_line          text,
  embedding           extensions.vector(16) not null,
  is_seed             boolean not null default false,
  updated_at          timestamptz not null default now()
);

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

-- Twin = nearest by cosine distance, Nemesis = furthest. Pool is small (hundreds), so exact scan is fine.
create or replace function public.find_dev_twins(target_username text)
returns jsonb
language sql
stable
set search_path = public, extensions
as $$
  with t as (
    select embedding from dev_profiles where username = lower(target_username)
  ),
  ranked as (
    select p.*, (p.embedding <=> t.embedding) as dist
    from dev_profiles p, t
    where p.username <> lower(target_username)
  )
  select jsonb_build_object(
    'twin',    (select to_jsonb(r) - 'embedding' from ranked r order by dist asc  limit 1),
    'nemesis', (select to_jsonb(r) - 'embedding' from ranked r order by dist desc limit 1)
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
