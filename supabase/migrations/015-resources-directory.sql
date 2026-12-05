-- ============================================================
-- 015: Resources directory upgrade (2026-12-05)
-- Run in the Supabase SQL editor. Safe to run before the code deploy: the
-- live /resources page only reads name/url/thumbnail_url/group_name, which
-- stay as they are. Safe to run twice.
--
-- 1. resource_categories: real categories (English + Bengali name, icon,
--    order) instead of a free-text group_name. Seeded from the existing
--    group_name values, and every existing resource is linked to its category.
-- 2. resources: description (EN + BN), featured flag, favicon, added date.
-- 3. resource_favorites: per-account favourites. Owner-only (RLS), like
--    learner_progress (013).
-- 4. resource_favorite_counts(): favourite count per tool, for the admin
--    panel only (staff). Learners never see each other's favourites.
-- ============================================================

-- ── 1. Categories ────────────────────────────────────────────
create table if not exists resource_categories (
  id          uuid        primary key default gen_random_uuid(),
  slug        text        not null unique,   -- URL: /resources/<slug>
  name        text        not null,
  name_bn     text,
  icon        text,                           -- Iconify name, e.g. 'lucide:palette'
  sort_order  int         not null default 0,
  created_at  timestamptz not null default now()
);

alter table resource_categories enable row level security;
drop policy if exists "public reads resource categories" on resource_categories;
create policy "public reads resource categories" on resource_categories
  for select using (true);
drop policy if exists "editors manage resource categories" on resource_categories;
create policy "editors manage resource categories" on resource_categories
  for all using (public.can_edit()) with check (public.can_edit());

-- Seed from today's group_name values, keeping their current order.
insert into resource_categories (slug, name, sort_order)
select
  trim(both '-' from regexp_replace(lower(g.group_name), '[^a-z0-9]+', '-', 'g')),
  g.group_name,
  (row_number() over (order by g.first_order, g.group_name))::int * 10
from (
  select group_name, min(sort_order) as first_order
  from resources group by group_name
) g
on conflict (slug) do nothing;

-- ── 2. New resource columns ──────────────────────────────────
alter table resources add column if not exists category_id    uuid references resource_categories(id) on delete set null;
alter table resources add column if not exists description    text;
alter table resources add column if not exists description_bn text;
alter table resources add column if not exists favicon_url    text;
alter table resources add column if not exists featured       boolean     not null default false;
alter table resources add column if not exists created_at     timestamptz not null default now();

-- Link every existing resource to its seeded category.
update resources r
set category_id = c.id
from resource_categories c
where r.category_id is null
  and c.slug = trim(both '-' from regexp_replace(lower(r.group_name), '[^a-z0-9]+', '-', 'g'));

create index if not exists resources_category_idx on resources (category_id, sort_order);

-- ── 3. Per-account favourites ────────────────────────────────
create table if not exists resource_favorites (
  user_id     uuid        not null references auth.users(id) on delete cascade,
  resource_id uuid        not null references resources(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, resource_id)
);

alter table resource_favorites enable row level security;
drop policy if exists "learner reads own favorites" on resource_favorites;
create policy "learner reads own favorites" on resource_favorites
  for select using (auth.uid() = user_id);
drop policy if exists "learner adds own favorites" on resource_favorites;
create policy "learner adds own favorites" on resource_favorites
  for insert with check (auth.uid() = user_id);
drop policy if exists "learner removes own favorites" on resource_favorites;
create policy "learner removes own favorites" on resource_favorites
  for delete using (auth.uid() = user_id);

-- Guard against a runaway client filling the free-tier database.
create or replace function public.limit_resource_favorites() returns trigger
language plpgsql as $$
begin
  if (select count(*) from resource_favorites where user_id = new.user_id) >= 1000 then
    raise exception 'favourites limit reached (1000)';
  end if;
  return new;
end $$;
drop trigger if exists resource_favorites_limit on resource_favorites;
create trigger resource_favorites_limit before insert on resource_favorites
  for each row execute function public.limit_resource_favorites();

-- ── 4. Favourite counts for staff ────────────────────────────
create or replace function public.resource_favorite_counts()
returns table (resource_id uuid, favorites bigint)
language sql stable security definer set search_path = public as $$
  select f.resource_id, count(*) from resource_favorites f
  where public.can_edit()
  group by f.resource_id
$$;
revoke all on function public.resource_favorite_counts() from public, anon;
grant execute on function public.resource_favorite_counts() to authenticated;

-- ── Check after running ──────────────────────────────────────
-- select slug, name, sort_order from resource_categories order by sort_order;  -- expect ~12 rows
-- select count(*) from resources where category_id is null;                   -- expect 0
-- select count(*) from resource_favorites;                                     -- expect 0
