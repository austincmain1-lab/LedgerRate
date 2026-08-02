-- Run this in the Supabase SQL Editor (Dashboard → SQL → New query)

create table if not exists rate_snapshots (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  saved_at timestamptz not null default now(),
  data jsonb not null
);

create table if not exists invoices (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  saved_at timestamptz not null default now(),
  data jsonb not null
);

alter table rate_snapshots enable row level security;
alter table invoices enable row level security;

create policy "Users read own rates"
  on rate_snapshots for select
  using (auth.uid() = user_id);

create policy "Users insert own rates"
  on rate_snapshots for insert
  with check (auth.uid() = user_id);

create policy "Users delete own rates"
  on rate_snapshots for delete
  using (auth.uid() = user_id);

create policy "Users read own invoices"
  on invoices for select
  using (auth.uid() = user_id);

create policy "Users insert own invoices"
  on invoices for insert
  with check (auth.uid() = user_id);

create policy "Users delete own invoices"
  on invoices for delete
  using (auth.uid() = user_id);

create index if not exists rate_snapshots_user_saved on rate_snapshots (user_id, saved_at desc);
create index if not exists invoices_user_saved on invoices (user_id, saved_at desc);
