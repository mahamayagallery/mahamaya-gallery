-- Upgrade migration for existing Mahamaya Gallery installations.
-- Old local pgvector embeddings cannot be transferred into the AWS Rekognition collection.
-- They are removed so each event can be re-indexed using the cloud provider.

 do $$
 declare target record;
 begin
   for target in
     select p.oid::regprocedure as signature
     from pg_proc p join pg_namespace n on n.oid=p.pronamespace
     where n.nspname='public' and p.proname='match_event_faces'
   loop
     execute 'drop function ' || target.signature;
   end loop;
 end $$;
 drop index if exists public.photo_faces_embedding_idx;

 alter table public.events
   add column if not exists face_indexing_authorized boolean not null default false,
   add column if not exists face_indexing_authorized_at timestamptz;

 alter table public.photos
   add column if not exists face_index_status text not null default 'pending',
   add column if not exists face_indexed_at timestamptz,
   add column if not exists face_index_error text;

 alter table public.photos drop constraint if exists photos_face_index_status_check;
 alter table public.photos add constraint photos_face_index_status_check
   check (face_index_status in ('pending','queued','indexed','no_faces','failed','not_applicable'));

 alter table public.photo_faces add column if not exists provider text not null default 'aws_rekognition';
 alter table public.photo_faces add column if not exists provider_face_id text;
 alter table public.photo_faces add column if not exists confidence double precision;
 alter table public.photo_faces add column if not exists bounding_box jsonb;

 -- Existing pgvector rows are not portable to the provider's managed collection.
 delete from public.photo_faces;
 update public.photos set face_index_status='not_applicable' where media_type <> 'image';
 alter table public.photo_faces drop column if exists embedding;
 alter table public.photo_faces alter column provider_face_id set not null;
 create unique index if not exists photo_faces_provider_face_id_idx on public.photo_faces(provider_face_id);
 create index if not exists photo_faces_photo_idx on public.photo_faces(photo_id);
