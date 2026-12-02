-- TextTone AI Supabase schema
-- Run in Supabase SQL Editor if these tables/policies are not already present.
create table if not exists public.transformations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  original_text text not null,
  transformed_text text not null,
  tone text not null,
  audience text,
  intensity text,
  length_option text,
  created_at timestamptz not null default now()
);
create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  original_text text not null,
  transformed_text text not null,
  tone text not null,
  created_at timestamptz not null default now(),
  constraint favorites_user_original_result_unique unique (user_id, original_text, transformed_text)
);
create index if not exists transformations_user_created_idx on public.transformations(user_id, created_at desc);
create index if not exists favorites_user_created_idx on public.favorites(user_id, created_at desc);

alter table public.transformations enable row level security;
alter table public.favorites enable row level security;

drop policy if exists "Users can view their own transformations" on public.transformations;
create policy "Users can view their own transformations" on public.transformations
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users can insert their own transformations" on public.transformations;
create policy "Users can insert their own transformations" on public.transformations
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete their own transformations" on public.transformations;
create policy "Users can delete their own transformations" on public.transformations
  for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Users can view their own favorites" on public.favorites;
create policy "Users can view their own favorites" on public.favorites
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users can insert their own favorites" on public.favorites;
create policy "Users can insert their own favorites" on public.favorites
  for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users can delete their own favorites" on public.favorites;
create policy "Users can delete their own favorites" on public.favorites
  for delete to authenticated using ((select auth.uid()) = user_id);

grant select, insert, delete on public.transformations to authenticated;
grant select, insert, delete on public.favorites to authenticated;
