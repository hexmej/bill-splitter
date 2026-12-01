-- Bill Splitter database setup.
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.

create table if not exists public.splits (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at    timestamptz not null default now(),
  -- Money is stored in cents to avoid rounding errors.
  bill_cents    integer not null check (bill_cents >= 0),
  tax_percent   numeric(6, 3) not null default 0 check (tax_percent >= 0),
  tip_percent   numeric(6, 3) not null default 0 check (tip_percent >= 0),
  tax_cents     integer not null check (tax_cents >= 0),
  tip_cents     integer not null check (tip_cents >= 0),
  total_cents   integer not null check (total_cents >= 0),
  -- One entry per person: [{ "name": "Ana", "amount_cents": 3680 }, ...]
  people        jsonb not null check (jsonb_typeof(people) = 'array')
);

create index if not exists splits_user_id_created_at_idx
  on public.splits (user_id, created_at desc);

-- Row Level Security: each user can only see and change their own splits.
alter table public.splits enable row level security;

drop policy if exists "Users can read their own splits" on public.splits;
create policy "Users can read their own splits"
  on public.splits for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can add their own splits" on public.splits;
create policy "Users can add their own splits"
  on public.splits for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete their own splits" on public.splits;
create policy "Users can delete their own splits"
  on public.splits for delete
  to authenticated
  using ((select auth.uid()) = user_id);
