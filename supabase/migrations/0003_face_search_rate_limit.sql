-- Atomic, persistent rate limiting for public selfie searches.
-- Only the server-side service role can invoke the limiter or read its state.
create table if not exists public.face_search_rate_limits (
  event_id uuid not null references public.events(id) on delete cascade,
  visitor_key text not null,
  window_started_at timestamptz not null default now(),
  request_count integer not null default 0 check (request_count >= 0),
  primary key (event_id, visitor_key)
);

alter table public.face_search_rate_limits enable row level security;
revoke all on table public.face_search_rate_limits from public, anon, authenticated;

create or replace function public.consume_face_search_rate_limit(
  p_event_id uuid,
  p_visitor_key text,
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
  if p_limit < 1 or p_window_seconds < 1 or length(p_visitor_key) < 10 then
    raise exception 'Invalid face-search rate-limit arguments';
  end if;

  insert into public.face_search_rate_limits as rate_limit (event_id, visitor_key, window_started_at, request_count)
  values (p_event_id, p_visitor_key, now(), 1)
  on conflict (event_id, visitor_key) do update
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

revoke all on function public.consume_face_search_rate_limit(uuid, text, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_face_search_rate_limit(uuid, text, integer, integer) to service_role;

create index if not exists face_search_rate_limits_window_idx
  on public.face_search_rate_limits(window_started_at);
