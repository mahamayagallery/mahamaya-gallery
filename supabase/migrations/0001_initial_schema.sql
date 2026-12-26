-- Mahamaya Gallery initial schema. Run in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.app_owner (
  id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.app_owner where id = auth.uid()); $$;
revoke all on function public.is_owner() from public;
grant execute on function public.is_owner() to authenticated;

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.app_owner(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 100), description text,
  event_date date, venue text, slug text not null unique,
  guest_passcode_hash text not null, status text not null default 'draft' check(status in ('draft','published','archived')),
  face_indexing_authorized boolean not null default false, face_indexing_authorized_at timestamptz,
  cover_path text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists events_owner_created_idx on public.events(owner_id,created_at desc);
create index if not exists events_slug_idx on public.events(slug);

create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.app_owner(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  object_path text not null unique, file_name text not null, media_type text not null check(media_type in ('image','video','document')),
  mime_type text not null, size_bytes bigint not null default 0, width integer, height integer,
  sort_order integer not null default 0, is_featured boolean not null default false,
  face_index_status text not null default 'pending' check(face_index_status in ('pending','queued','indexed','no_faces','failed','not_applicable')) ,
  face_indexed_at timestamptz, face_index_error text,
  created_at timestamptz not null default now()
);
create index if not exists photos_event_sort_idx on public.photos(event_id,sort_order,created_at);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.app_owner(id) on delete cascade,
  full_name text not null, email text, phone text, notes text, created_at timestamptz not null default now()
);
create index if not exists clients_owner_name_idx on public.clients(owner_id,full_name);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.app_owner(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete restrict, invoice_no text not null,
  issue_date date not null default current_date, due_date date, status text not null default 'draft' check(status in ('draft','sent','paid','overdue','cancelled')),
  subtotal numeric(12,2) not null default 0 check(subtotal>=0), tax numeric(12,2) not null default 0 check(tax>=0),
  total numeric(12,2) not null default 0 check(total>=0), currency text not null default 'INR', notes text,
  payment_url text, paid_at timestamptz, created_at timestamptz not null default now(),
  unique(owner_id,invoice_no)
);
create table if not exists public.invoice_items (
  id uuid primary key default gen_random_uuid(), invoice_id uuid not null references public.invoices(id) on delete cascade,
  description text not null, quantity numeric(10,2) not null default 1 check(quantity>0),
  unit_price numeric(12,2) not null default 0 check(unit_price>=0), amount numeric(12,2) not null default 0 check(amount>=0)
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.app_owner(id) on delete cascade,
  title text not null, due_at date, completed boolean not null default false, created_at timestamptz not null default now()
);
create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(), owner_id uuid references public.app_owner(id) on delete set null,
  name text not null, email text not null, phone text, event_type text, event_date date, message text,
  status text not null default 'new' check(status in ('new','contacted','booked','closed')), created_at timestamptz not null default now()
);
create index if not exists inquiries_created_idx on public.inquiries(created_at desc);

create table if not exists public.site_settings (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null unique references public.app_owner(id) on delete cascade,
  brand_name text not null default 'Mahamaya Gallery', tagline text, contact_email text, phone text,
  updated_at timestamptz not null default now()
);

-- Consent records store only event + random guest session identifier + consent version. No selfie or query vector is retained.
create table if not exists public.face_search_consents (
  id uuid primary key default gen_random_uuid(), event_id uuid not null references public.events(id) on delete cascade,
  visitor_key text not null, consent_version text not null, purpose text not null default 'single_event_search', consented_at timestamptz not null default now()
);
create index if not exists face_search_consent_event_idx on public.face_search_consents(event_id,consented_at desc);
create table if not exists public.photo_faces (
  id uuid primary key default gen_random_uuid(), event_id uuid not null references public.events(id) on delete cascade,
  photo_id uuid not null references public.photos(id) on delete cascade, face_index integer not null default 0,
  provider text not null default 'aws_rekognition', provider_face_id text not null unique,
  confidence double precision, bounding_box jsonb, created_at timestamptz not null default now(),
  unique(photo_id,face_index)
);
create index if not exists photo_faces_event_idx on public.photo_faces(event_id);
create index if not exists photo_faces_photo_idx on public.photo_faces(photo_id);

-- RLS for all owner data. Guest access is server-mediated using a service-role client only.
alter table public.app_owner enable row level security;
alter table public.events enable row level security;
alter table public.photos enable row level security;
alter table public.clients enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.tasks enable row level security;
alter table public.inquiries enable row level security;
alter table public.site_settings enable row level security;
alter table public.face_search_consents enable row level security;
alter table public.photo_faces enable row level security;

create policy "owner reads own owner record" on public.app_owner for select to authenticated using (id=auth.uid());
create policy "owner manages events" on public.events for all to authenticated using (public.is_owner() and owner_id=auth.uid()) with check (public.is_owner() and owner_id=auth.uid());
create policy "owner manages photos" on public.photos for all to authenticated using (public.is_owner() and owner_id=auth.uid()) with check (public.is_owner() and owner_id=auth.uid());
create policy "owner manages clients" on public.clients for all to authenticated using (public.is_owner() and owner_id=auth.uid()) with check (public.is_owner() and owner_id=auth.uid());
create policy "owner manages invoices" on public.invoices for all to authenticated using (public.is_owner() and owner_id=auth.uid()) with check (public.is_owner() and owner_id=auth.uid());
create policy "owner manages invoice items" on public.invoice_items for all to authenticated using (public.is_owner() and exists(select 1 from public.invoices i where i.id=invoice_id and i.owner_id=auth.uid())) with check (public.is_owner() and exists(select 1 from public.invoices i where i.id=invoice_id and i.owner_id=auth.uid()));
create policy "owner manages tasks" on public.tasks for all to authenticated using (public.is_owner() and owner_id=auth.uid()) with check (public.is_owner() and owner_id=auth.uid());
create policy "owner reads and updates inquiries" on public.inquiries for select to authenticated using (public.is_owner());
create policy "owner updates inquiries" on public.inquiries for update to authenticated using (public.is_owner()) with check (public.is_owner());
create policy "public submits inquiries" on public.inquiries for insert to anon,authenticated with check (status='new' and owner_id is null);
create policy "owner manages settings" on public.site_settings for all to authenticated using (public.is_owner() and owner_id=auth.uid()) with check (public.is_owner() and owner_id=auth.uid());
create policy "owner reads consent records" on public.face_search_consents for select to authenticated using (public.is_owner());
create policy "owner manages face records" on public.photo_faces for all to authenticated using (public.is_owner()) with check (public.is_owner());

-- Private bucket. Paths must begin with the authenticated owner's UUID.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('event-media','event-media',false,47185920,array['image/jpeg','image/png','image/webp','video/mp4','video/quicktime','application/pdf'])
on conflict(id) do update set public=false;
create policy "owner uploads own media" on storage.objects for insert to authenticated
with check (bucket_id='event-media' and public.is_owner() and (storage.foldername(name))[1]=auth.uid()::text);
create policy "owner reads own media" on storage.objects for select to authenticated
using (bucket_id='event-media' and public.is_owner() and (storage.foldername(name))[1]=auth.uid()::text);
create policy "owner updates own media" on storage.objects for update to authenticated
using (bucket_id='event-media' and public.is_owner() and (storage.foldername(name))[1]=auth.uid()::text)
with check (bucket_id='event-media' and public.is_owner() and (storage.foldername(name))[1]=auth.uid()::text);
create policy "owner deletes own media" on storage.objects for delete to authenticated
using (bucket_id='event-media' and public.is_owner() and (storage.foldername(name))[1]=auth.uid()::text);

-- Bootstrap after creating the owner user in Supabase Auth:
-- insert into public.app_owner(id) values ('PASTE-AUTH-USER-UUID-HERE');
