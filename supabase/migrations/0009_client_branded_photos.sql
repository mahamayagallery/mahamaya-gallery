-- Separate client-deliverable assets from original uploads.
ALTER TABLE public.photos
  ADD COLUMN IF NOT EXISTS branded_object_path text;

ALTER TABLE public.photos
  ADD COLUMN IF NOT EXISTS client_download_enabled boolean
  NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS photos_client_delivery_idx
  ON public.photos(event_id, sort_order)
  WHERE branded_object_path IS NOT NULL
    AND client_download_enabled = true;

COMMENT ON COLUMN public.photos.branded_object_path IS
  'Private storage path of the separately rendered, branded client copy. Never point this at the original upload.';

COMMENT ON COLUMN public.photos.client_download_enabled IS
  'Owner-controlled switch allowing clients with active event access to download the branded copy.';
