-- Browsers/phones that want the evening reminder. One row per device.
create table if not exists public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  subscription jsonb not null,
  created_at timestamptz not null default now()
);

-- Everyone can only see and change their own devices. The daily reminder
-- job on the server reads all rows with the secret (service role) key.
alter table public.push_subscriptions enable row level security;

drop policy if exists "Own devices: select" on public.push_subscriptions;
create policy "Own devices: select" on public.push_subscriptions
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Own devices: insert" on public.push_subscriptions;
create policy "Own devices: insert" on public.push_subscriptions
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Own devices: delete" on public.push_subscriptions;
create policy "Own devices: delete" on public.push_subscriptions
  for delete to authenticated using ((select auth.uid()) = user_id);
