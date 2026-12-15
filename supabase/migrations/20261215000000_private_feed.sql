-- Private-by-default live feed.
-- `matches` keeps the full log but is no longer readable by the public.
-- `feed` is what the live feed shows: a searcher's name appears only after they share
-- (copy link, save story, invite a friend); the other side is named only if it is a famous seed.

create table if not exists public.feed (
  id uuid primary key default gen_random_uuid(),
  match_id uuid unique not null references public.matches(id) on delete cascade,
  kind text not null default 'room',          -- room | famous | compare
  score int not null,
  a_name text,                                -- null until the searcher shares
  b_name text,                                -- only for famous seeds
  created_at timestamptz not null default now()
);
create index if not exists feed_created_at_idx on public.feed (created_at desc);

alter table public.feed enable row level security;
drop policy if exists "public read feed" on public.feed;
create policy "public read feed" on public.feed for select using (true);
grant select on public.feed to anon, authenticated;

-- matches: no more public reads
drop policy if exists "public read matches" on public.matches;
revoke select on public.matches from anon, authenticated;

do $$
begin
  begin
    alter publication supabase_realtime drop table public.matches;
  exception when others then null;
  end;
  begin
    alter publication supabase_realtime add table public.feed;
  exception when duplicate_object then null;
  end;
end $$;

-- backfill: everything so far stays anonymous, famous names kept
insert into public.feed (match_id, kind, score, a_name, b_name, created_at)
select m.id,
       case when coalesce(p.is_seed, false) then 'famous' else 'room' end,
       round(m.similarity_score)::int,
       null,
       case when coalesce(p.is_seed, false) then m.user_b end,
       m.created_at
from public.matches m
left join public.dev_profiles p on p.username = m.user_b
on conflict (match_id) do nothing;
