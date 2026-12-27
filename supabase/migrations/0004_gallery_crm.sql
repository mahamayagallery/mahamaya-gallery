-- Mahamaya Gallery: gallery organisation, studio services, orders and expenses.
-- Apply after 0001_initial_schema.sql, 0002_cloud_face_recognition.sql and 0003_face_search_rate_limit.sql.
-- This migration is additive and preserves existing events, photos, clients and invoices.

alter table public.events
  add column if not exists expires_at timestamptz,
  add column if not exists guest_access_mode text not null default 'all_photos',
  add column if not exists guest_registration_required boolean not null default true;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'events_guest_access_mode_check'
      and conrelid = 'public.events'::regclass
  ) then
    alter table public.events
      add constraint events_guest_access_mode_check
      check (guest_access_mode in ('all_photos', 'face_only'));
  end if;
end $$;

create table if not exists public.gallery_folders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.app_owner(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(event_id, name)
);

alter table public.photos
  add column if not exists folder_id uuid
  references public.gallery_folders(id) on delete set null;

create index if not exists gallery_folders_event_sort_idx
  on public.gallery_folders(event_id, sort_order, created_at);

create index if not exists photos_folder_idx
  on public.photos(folder_id);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.app_owner(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  category text not null default 'Photography',
  description text,
  price numeric(12,2) not null default 0 check (price >= 0),
  duration_days integer check (duration_days is null or duration_days > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists services_owner_active_idx
  on public.services(owner_id, is_active, name);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.app_owner(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete restrict,
  event_id uuid references public.events(id) on delete set null,
  service_id uuid references public.services(id) on delete set null,
  order_no text not null,
  status text not null default 'booked'
    check (status in ('booked', 'in_progress', 'delivered', 'cancelled')),
  total numeric(12,2) not null default 0 check (total >= 0),
  advance_paid numeric(12,2) not null default 0
    check (advance_paid >= 0 and advance_paid <= total),
  due_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(owner_id, order_no)
);

create index if not exists orders_owner_created_idx
  on public.orders(owner_id, created_at desc);
create index if not exists orders_client_idx
  on public.orders(client_id);
create index if not exists orders_event_idx
  on public.orders(event_id);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.app_owner(id) on delete cascade,
  expense_date date not null default current_date,
  category text not null,
  description text not null,
  amount numeric(12,2) not null check (amount > 0),
  payment_method text,
  reference text,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists expenses_owner_date_idx
  on public.expenses(owner_id, expense_date desc);

alter table public.site_settings
  add column if not exists logo_path text,
  add column if not exists watermark_path text,
  add column if not exists instagram_url text,
  add column if not exists facebook_url text,
  add column if not exists website_url text,
  add column if not exists upi_qr_path text;

alter table public.gallery_folders enable row level security;
alter table public.services enable row level security;
alter table public.orders enable row level security;
alter table public.expenses enable row level security;

drop policy if exists "owner manages gallery folders" on public.gallery_folders;
create policy "owner manages gallery folders"
  on public.gallery_folders for all to authenticated
  using (public.is_owner() and owner_id = auth.uid())
  with check (public.is_owner() and owner_id = auth.uid());

drop policy if exists "owner manages services" on public.services;
create policy "owner manages services"
  on public.services for all to authenticated
  using (public.is_owner() and owner_id = auth.uid())
  with check (public.is_owner() and owner_id = auth.uid());

drop policy if exists "owner manages orders" on public.orders;
create policy "owner manages orders"
  on public.orders for all to authenticated
  using (public.is_owner() and owner_id = auth.uid())
  with check (public.is_owner() and owner_id = auth.uid());

drop policy if exists "owner manages expenses" on public.expenses;
create policy "owner manages expenses"
  on public.expenses for all to authenticated
  using (public.is_owner() and owner_id = auth.uid())
  with check (public.is_owner() and owner_id = auth.uid());

-- Guest access remains server-mediated through the service-role client.
-- No anonymous policies are added for events, photos, folders, orders or guest data.
