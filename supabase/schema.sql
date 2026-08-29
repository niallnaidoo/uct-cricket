-- ============================================================
-- UCT Cricket — Alumni Register
-- Supabase schema, security rules and storage setup
--
-- HOW TO RUN:
--   Supabase dashboard → SQL Editor → New query → paste this whole
--   file → Run. It is safe to re-run (idempotent).
-- ============================================================


-- ============================================================
-- 1. TABLE
-- ============================================================
create table if not exists public.alumni (
  id                 uuid primary key default gen_random_uuid(),
  created_at         timestamptz not null default now(),

  -- Identity
  first_name         text not null,
  surname            text not null,
  student_number     text,                       -- private, never published
  email              text not null,              -- private, never published

  -- Cricket
  roles              text[] not null default '{}',   -- Batsman / Bowler / Wicket keeper / All-rounder
  teams              text[] not null default '{}',   -- Men's 1st XI, 2nd XI, U20, Women's 1st, Feeder...
  first_team         boolean not null default false,
  committee          boolean not null default false,
  committee_role     text,
  season_from        int,
  season_to          int,

  -- Life
  study              text,
  grad_year          int,
  current_role       text,
  current_company    text,
  linkedin           text,
  memory             text,

  -- Consent (POPIA)
  newsletter_consent boolean not null default false,
  publish_consent    boolean not null default false,

  -- Media (storage paths inside the 'alumni-photos' bucket)
  profile_photo      text,
  season_photos      text[] not null default '{}',

  -- Moderation
  status             text not null default 'pending'
                       check (status in ('pending','approved','rejected')),
  admin_notes        text
);

create index if not exists alumni_status_idx     on public.alumni (status);
create index if not exists alumni_created_at_idx on public.alumni (created_at desc);


-- ============================================================
-- 2. ROW LEVEL SECURITY
--    Public may INSERT only. Nobody anonymous can read the base
--    table (it holds emails + student numbers).
-- ============================================================
alter table public.alumni enable row level security;

-- Anyone may submit their own profile, but ONLY as 'pending'.
-- The `with check` stops someone crafting a request that self-approves.
drop policy if exists "anon can submit alumni profile" on public.alumni;
create policy "anon can submit alumni profile"
  on public.alumni
  for insert
  to anon, authenticated
  with check (
    status = 'pending'
    and admin_notes is null
  );

-- The site owner (a logged-in Supabase user) can read/moderate everything.
drop policy if exists "authenticated can read alumni" on public.alumni;
create policy "authenticated can read alumni"
  on public.alumni for select to authenticated using (true);

drop policy if exists "authenticated can update alumni" on public.alumni;
create policy "authenticated can update alumni"
  on public.alumni for update to authenticated using (true) with check (true);

drop policy if exists "authenticated can delete alumni" on public.alumni;
create policy "authenticated can delete alumni"
  on public.alumni for delete to authenticated using (true);


-- ============================================================
-- 3. PUBLIC VIEW  (what the website's alumni page can read)
--    security_invoker = off  →  the view bypasses the table's RLS,
--    so it acts as a safe, curated window: approved + consented
--    rows only, and NO email / student number / admin notes.
-- ============================================================
drop view if exists public.alumni_public;
create view public.alumni_public
with (security_invoker = off) as
  select
    id,
    first_name,
    surname,
    roles,
    teams,
    first_team,
    committee,
    committee_role,
    season_from,
    season_to,
    study,
    grad_year,
    current_role,
    current_company,
    linkedin,
    memory,
    profile_photo,
    season_photos,
    created_at
  from public.alumni
  where status = 'approved'
    and publish_consent = true;

grant select on public.alumni_public to anon, authenticated;


-- ============================================================
-- 4. STORAGE
--    One public-read bucket. Photos are intended for the website,
--    and paths are unguessable UUIDs.
-- ============================================================
insert into storage.buckets (id, name, public)
values ('alumni-photos', 'alumni-photos', true)
on conflict (id) do update set public = true;

drop policy if exists "public read alumni photos" on storage.objects;
create policy "public read alumni photos"
  on storage.objects for select
  using (bucket_id = 'alumni-photos');

drop policy if exists "anyone can upload alumni photos" on storage.objects;
create policy "anyone can upload alumni photos"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'alumni-photos');

drop policy if exists "authenticated can delete alumni photos" on storage.objects;
create policy "authenticated can delete alumni photos"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'alumni-photos');


-- ============================================================
-- 5. DONE
--    IMPORTANT: in Authentication → Providers → Email, turn OFF
--    "Enable sign ups" after you create your own admin user, so
--    nobody else can register an account and read submissions.
-- ============================================================
