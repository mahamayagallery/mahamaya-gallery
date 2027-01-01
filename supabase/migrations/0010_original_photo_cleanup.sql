ALTER TABLE public.photos
  ALTER COLUMN object_path DROP NOT NULL;

ALTER TABLE public.photos
  ADD COLUMN IF NOT EXISTS original_deleted_at timestamptz;

COMMENT ON COLUMN public.photos.original_deleted_at IS
  'Timestamp when the original upload was deleted after branded-copy generation and face indexing completed.';

ALTER TABLE public.photos
  ADD COLUMN IF NOT EXISTS original_cleanup_path text;

COMMENT ON COLUMN public.photos.original_cleanup_path IS
  'Original storage path awaiting permanent cleanup after branding and face indexing.';
