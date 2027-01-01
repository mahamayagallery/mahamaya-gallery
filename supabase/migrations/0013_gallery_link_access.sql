-- A verified account gains access by opening a published gallery link.
-- No owner-created client assignment or invitation is required.

CREATE TABLE public.gallery_link_access (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  event_id uuid NOT NULL,
  owner_id uuid NOT NULL,
  granted_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT gallery_link_access_user_event_unique
    UNIQUE (user_id, event_id),

  CONSTRAINT gallery_link_access_event_owner_fk
    FOREIGN KEY (event_id, owner_id)
    REFERENCES public.events (id, owner_id)
    ON DELETE CASCADE
);

CREATE INDEX gallery_link_access_user_idx
ON public.gallery_link_access (user_id, granted_at DESC);

ALTER TABLE public.gallery_link_access ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.gallery_link_access FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.gallery_link_access TO service_role;

COMMENT ON TABLE public.gallery_link_access IS
'Event access automatically recorded when an authenticated user opens that event gallery link.';
