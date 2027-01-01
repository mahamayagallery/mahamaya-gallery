-- Mahamaya Studio: invitation-based client portal
-- Additive migration. Existing guest passcode access remains untouched.

-- 1. Link an existing CRM client to one authenticated client account.
ALTER TABLE public.clients
ADD COLUMN client_user_id uuid
REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX clients_owner_user_unique
ON public.clients (owner_id, client_user_id)
WHERE client_user_id IS NOT NULL;

-- Required for composite foreign keys to enforce owner consistency.
ALTER TABLE public.clients
ADD CONSTRAINT clients_id_owner_unique UNIQUE (id, owner_id);

ALTER TABLE public.events
ADD CONSTRAINT events_id_owner_unique UNIQUE (id, owner_id);

-- 2. Individual invitations: one invitation grants access to one event.
CREATE TABLE public.client_invitations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id uuid NOT NULL REFERENCES public.app_owner(id) ON DELETE CASCADE,
    client_id uuid NOT NULL,
    event_id uuid NOT NULL,
    invited_email text NOT NULL,
    token_hash text NOT NULL UNIQUE,
    expires_at timestamptz NOT NULL,
    accepted_at timestamptz,
    accepted_by_user_id uuid,
    revoked_at timestamptz,
    created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT client_invitations_email_normalized
        CHECK (invited_email = lower(trim(invited_email))),

    CONSTRAINT client_invitations_token_hash_format
        CHECK (token_hash ~ '^[a-f0-9]{64}$'),

    CONSTRAINT client_invitations_acceptance_consistent
        CHECK (
            (accepted_at IS NULL AND accepted_by_user_id IS NULL)
            OR
            (accepted_at IS NOT NULL AND accepted_by_user_id IS NOT NULL)
        ),

    CONSTRAINT client_invitations_client_owner_fk
        FOREIGN KEY (client_id, owner_id)
        REFERENCES public.clients (id, owner_id)
        ON DELETE CASCADE,

    CONSTRAINT client_invitations_event_owner_fk
        FOREIGN KEY (event_id, owner_id)
        REFERENCES public.events (id, owner_id)
        ON DELETE CASCADE
);

CREATE INDEX client_invitations_client_idx
ON public.client_invitations (client_id, created_at DESC);

CREATE INDEX client_invitations_event_idx
ON public.client_invitations (event_id, created_at DESC);

CREATE INDEX client_invitations_pending_idx
ON public.client_invitations (owner_id, client_id, event_id)
WHERE accepted_at IS NULL AND revoked_at IS NULL;

-- 3. Accepted event memberships.
-- A client can have many events; each event is independently authorized.
CREATE TABLE public.client_event_access (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id uuid NOT NULL REFERENCES public.app_owner(id) ON DELETE CASCADE,
    client_id uuid NOT NULL,
    event_id uuid NOT NULL,
    granted_at timestamptz NOT NULL DEFAULT now(),
    revoked_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),

    CONSTRAINT client_event_access_client_owner_fk
        FOREIGN KEY (client_id, owner_id)
        REFERENCES public.clients (id, owner_id)
        ON DELETE CASCADE,

    CONSTRAINT client_event_access_event_owner_fk
        FOREIGN KEY (event_id, owner_id)
        REFERENCES public.events (id, owner_id)
        ON DELETE CASCADE,

    CONSTRAINT client_event_access_client_event_unique
        UNIQUE (client_id, event_id)
);

CREATE INDEX client_event_access_client_active_idx
ON public.client_event_access (client_id, granted_at DESC)
WHERE revoked_at IS NULL;

CREATE INDEX client_event_access_event_idx
ON public.client_event_access (event_id);

-- 4. Protect invitation and membership records with RLS.
ALTER TABLE public.client_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_event_access ENABLE ROW LEVEL SECURITY;

CREATE POLICY "owner manages client invitations"
ON public.client_invitations
FOR ALL
TO authenticated
USING (
    public.is_owner()
    AND owner_id = auth.uid()
)
WITH CHECK (
    public.is_owner()
    AND owner_id = auth.uid()
);

CREATE POLICY "owner manages client event access"
ON public.client_event_access
FOR ALL
TO authenticated
USING (
    public.is_owner()
    AND owner_id = auth.uid()
)
WITH CHECK (
    public.is_owner()
    AND owner_id = auth.uid()
);

-- Client-facing event and photo access will be server-mediated.
-- Do not add direct client SELECT policies to events, photos, or
-- the original event-media storage bucket: that could expose originals
-- or sensitive event columns such as guest_passcode_hash.

COMMENT ON COLUMN public.clients.client_user_id IS
'Authenticated client account linked to this CRM client under the owner.';

COMMENT ON TABLE public.client_invitations IS
'Single-event invitations. Tokens are stored only as SHA-256 hashes.';

COMMENT ON TABLE public.client_event_access IS
'Explicit event memberships used to build each clients private library.';
