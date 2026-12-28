-- Run once in the Supabase SQL editor.
create table if not exists public.system_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.system_state enable row level security;
revoke all on table public.system_state from anon, authenticated;
grant select, insert, update on table public.system_state to authenticated;

create policy "Users read their own SYSTEM state"
on public.system_state for select to authenticated
using ((select auth.uid()) = user_id);

create policy "Users insert their own SYSTEM state"
on public.system_state for insert to authenticated
with check ((select auth.uid()) = user_id);

create policy "Users update their own SYSTEM state"
on public.system_state for update to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create or replace function public.touch_system_state_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists touch_system_state_updated_at on public.system_state;
create trigger touch_system_state_updated_at
before update on public.system_state
for each row execute function public.touch_system_state_updated_at();
