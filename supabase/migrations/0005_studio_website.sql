-- Studio website content and administration on the shared Supabase foundation.
-- Run after migrations 0001 through 0004.
create table if not exists public.studio_site_state (
  id text primary key default 'main' check (id = 'main'),
  owner_id uuid not null references public.app_owner(id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.studio_site_state enable row level security;
grant select, insert, update, delete on public.studio_site_state to authenticated;
grant select on public.studio_site_state to anon;
drop policy if exists "public reads studio website state" on public.studio_site_state;
create policy "public reads studio website state"
  on public.studio_site_state for select to anon, authenticated using (id = 'main');
drop policy if exists "owner manages studio website state" on public.studio_site_state;
create policy "owner manages studio website state"
  on public.studio_site_state for all to authenticated
  using (public.is_owner() and owner_id = auth.uid())
  with check (public.is_owner() and owner_id = auth.uid());

create table if not exists public.studio_enquiries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.app_owner(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  phone text not null check (char_length(phone) between 7 and 40),
  email text not null default '',
  service text not null check (char_length(service) between 2 and 160),
  event_date text not null default '',
  location text not null default '',
  notes text not null default '',
  status text not null default 'New'
    check (status in ('New','Contacted','Quoted','Confirmed','Archived')),
  admin_note text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists studio_enquiries_owner_created_idx
  on public.studio_enquiries(owner_id, created_at desc);
alter table public.studio_enquiries enable row level security;
grant select, insert, update, delete on public.studio_enquiries to authenticated;
revoke all on public.studio_enquiries from anon, authenticated;
drop policy if exists "owner manages studio enquiries" on public.studio_enquiries;
create policy "owner manages studio enquiries"
  on public.studio_enquiries for all to authenticated
  using (public.is_owner() and owner_id = auth.uid())
  with check (public.is_owner() and owner_id = auth.uid());

-- The old Studio PIN is retired. Its secret-entry trigger is configurable but is
-- only a navigation convenience; Supabase Auth and app_owner remain the security boundary.
alter table public.site_settings
  add column if not exists secret_entry_enabled boolean not null default true,
  add column if not exists secret_entry_mode text not null default 'shortcut',
  add column if not exists secret_entry_value text not null default 'Ctrl+Shift+M';

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'site_settings_secret_entry_mode_check'
      and conrelid = 'public.site_settings'::regclass
  ) then
    alter table public.site_settings
      add constraint site_settings_secret_entry_mode_check
      check (secret_entry_mode in ('shortcut','sequence'));
  end if;
end $$;

insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('studio-assets','studio-assets',true,3145728,
  array['image/jpeg','image/png','image/webp','image/svg+xml'])
on conflict (id) do update set public = true, file_size_limit = 3145728,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "owner uploads studio assets" on storage.objects;
create policy "owner uploads studio assets" on storage.objects for insert to authenticated
with check (bucket_id = 'studio-assets' and public.is_owner()
  and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "owner updates studio assets" on storage.objects;
create policy "owner updates studio assets" on storage.objects for update to authenticated
using (bucket_id = 'studio-assets' and public.is_owner()
  and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'studio-assets' and public.is_owner()
  and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "owner deletes studio assets" on storage.objects;
create policy "owner deletes studio assets" on storage.objects for delete to authenticated
using (bucket_id = 'studio-assets' and public.is_owner()
  and (storage.foldername(name))[1] = auth.uid()::text);


-- Persistent rate limit for the public AI shoot planner. Only service_role may use it.
create table if not exists public.studio_ai_rate_limits (
  visitor_hash text primary key,
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0 check (request_count >= 0)
);
alter table public.studio_ai_rate_limits enable row level security;
revoke all on table public.studio_ai_rate_limits from public, anon, authenticated;

create or replace function public.consume_studio_ai_rate_limit(
  p_visitor_hash text,
  p_limit integer default 5,
  p_window_seconds integer default 600
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  current_count integer;
begin
  if p_limit < 1 or p_window_seconds < 1 or length(p_visitor_hash) < 32 then
    raise exception 'Invalid Studio AI rate-limit arguments';
  end if;

  insert into public.studio_ai_rate_limits as rate_limit
    (visitor_hash, window_started_at, request_count)
  values (p_visitor_hash, now(), 1)
  on conflict (visitor_hash) do update
  set window_started_at = case
        when rate_limit.window_started_at + make_interval(secs => p_window_seconds) <= now()
          then now()
        else rate_limit.window_started_at
      end,
      request_count = case
        when rate_limit.window_started_at + make_interval(secs => p_window_seconds) <= now()
          then 1
        else rate_limit.request_count + 1
      end
  returning request_count into current_count;

  return current_count <= p_limit;
end;
$$;

revoke all on function public.consume_studio_ai_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_studio_ai_rate_limit(text, integer, integer) to service_role;
create index if not exists studio_ai_rate_limits_window_idx
  on public.studio_ai_rate_limits(window_started_at);
