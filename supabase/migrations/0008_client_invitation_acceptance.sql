
-- Mahamaya Studio: atomic client invitation acceptance.
-- Existing guest access remains untouched.

CREATE OR REPLACE FUNCTION public.accept_client_invitation(
    p_token_hash text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id uuid;
    v_user_email text;
    v_invitation public.client_invitations%ROWTYPE;
    v_client public.clients%ROWTYPE;
    v_existing_client_id uuid;
BEGIN
    -- Require a signed-in, email-confirmed account.
    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required.';
    END IF;

    SELECT lower(trim(u.email))
    INTO v_user_email
    FROM auth.users AS u
    WHERE u.id = v_user_id
      AND u.email_confirmed_at IS NOT NULL;

    IF v_user_email IS NULL THEN
        RAISE EXCEPTION 'A verified email address is required.';
    END IF;

    IF p_token_hash IS NULL
       OR p_token_hash !~ '^[a-f0-9]{64}$' THEN
        RAISE EXCEPTION 'Invalid invitation.';
    END IF;

    -- Lock the invitation so it cannot be accepted concurrently.
    SELECT *
    INTO v_invitation
    FROM public.client_invitations
    WHERE token_hash = p_token_hash
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invitation not found.';
    END IF;

    IF v_invitation.revoked_at IS NOT NULL THEN
        RAISE EXCEPTION 'This invitation has been revoked.';
    END IF;

    IF v_invitation.expires_at <= now() THEN
        RAISE EXCEPTION 'This invitation has expired.';
    END IF;

    IF v_invitation.accepted_at IS NOT NULL THEN
        RAISE EXCEPTION 'This invitation has already been accepted.';
    END IF;

    -- The authenticated email must match the invited email.
    IF v_user_email <> v_invitation.invited_email THEN
        RAISE EXCEPTION 'Sign in with the email address this invitation was sent to.';
    END IF;

    -- Lock the CRM client record.
    SELECT *
    INTO v_client
    FROM public.clients
    WHERE id = v_invitation.client_id
      AND owner_id = v_invitation.owner_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Client record not found.';
    END IF;

    -- Never silently transfer a CRM client to another account.
    IF v_client.client_user_id IS NOT NULL
       AND v_client.client_user_id <> v_user_id THEN
        RAISE EXCEPTION 'This client record is already linked to another account.';
    END IF;

    -- Prevent one account from being linked to multiple CRM records
    -- belonging to the same owner.
    SELECT id
    INTO v_existing_client_id
    FROM public.clients
    WHERE owner_id = v_invitation.owner_id
      AND client_user_id = v_user_id
      AND id <> v_invitation.client_id
    LIMIT 1;

    IF v_existing_client_id IS NOT NULL THEN
        RAISE EXCEPTION 'This account is already linked to another client record.';
    END IF;

    -- Link the authenticated account to the CRM client.
    UPDATE public.clients
    SET client_user_id = v_user_id
    WHERE id = v_invitation.client_id
      AND owner_id = v_invitation.owner_id;

    -- Grant or restore access to this event only.
    INSERT INTO public.client_event_access (
        owner_id,
        client_id,
        event_id,
        granted_at,
        revoked_at
    )
    VALUES (
        v_invitation.owner_id,
        v_invitation.client_id,
        v_invitation.event_id,
        now(),
        NULL
    )
    ON CONFLICT (client_id, event_id)
    DO UPDATE SET
        owner_id = EXCLUDED.owner_id,
        granted_at = now(),
        revoked_at = NULL;

    -- Mark invitation accepted after membership has been granted.
    UPDATE public.client_invitations
    SET
        accepted_at = now(),
        accepted_by_user_id = v_user_id
    WHERE id = v_invitation.id;

    RETURN v_invitation.event_id;
END;
$$;

-- Only authenticated users can invoke the function.
REVOKE ALL ON FUNCTION public.accept_client_invitation(text)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.accept_client_invitation(text)
TO authenticated;
