
ALTER TABLE public.client_invitations
  ALTER COLUMN expires_at DROP NOT NULL;

GRANT SELECT ON TABLE
  public.clients,
  public.client_event_access,
  public.photos
TO service_role;

CREATE OR REPLACE FUNCTION public.accept_event_invitation_by_email(p_event_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_email text;
  v_email_confirmed_at timestamptz;
  v_owner_id uuid;
  v_client_id uuid;
  v_invitation_id uuid;
  v_existing_user_id uuid;
  v_access_id uuid;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT lower(u.email), u.email_confirmed_at
  INTO v_email, v_email_confirmed_at
  FROM auth.users AS u
  WHERE u.id = v_user_id;

  IF v_email IS NULL OR v_email_confirmed_at IS NULL THEN
    RAISE EXCEPTION 'A verified email address is required.';
  END IF;

  SELECT e.owner_id
  INTO v_owner_id
  FROM public.events AS e
  WHERE e.id = p_event_id
    AND e.status = 'published';

  IF v_owner_id IS NULL THEN
    RAISE EXCEPTION 'Event not found.';
  END IF;

  SELECT i.id, i.client_id
  INTO v_invitation_id, v_client_id
  FROM public.client_invitations AS i
  WHERE i.event_id = p_event_id
    AND i.owner_id = v_owner_id
    AND lower(i.invited_email) = v_email
    AND i.accepted_at IS NULL
    AND i.revoked_at IS NULL
    AND (i.expires_at IS NULL OR i.expires_at > now())
  ORDER BY i.created_at DESC
  LIMIT 1
  FOR UPDATE;

  IF v_invitation_id IS NULL THEN
    RAISE EXCEPTION 'No active gallery assignment matches this email address.';
  END IF;

  SELECT c.client_user_id
  INTO v_existing_user_id
  FROM public.clients AS c
  WHERE c.id = v_client_id
    AND c.owner_id = v_owner_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Assigned client record not found.';
  END IF;

  IF v_existing_user_id IS NOT NULL AND v_existing_user_id <> v_user_id THEN
    RAISE EXCEPTION 'This client record is already linked to another account.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.clients AS c
    WHERE c.owner_id = v_owner_id
      AND c.client_user_id = v_user_id
      AND c.id <> v_client_id
  ) THEN
    RAISE EXCEPTION 'This account is already linked to another client record for this studio.';
  END IF;

  UPDATE public.clients
  SET client_user_id = v_user_id
  WHERE id = v_client_id
    AND owner_id = v_owner_id;

  SELECT a.id
  INTO v_access_id
  FROM public.client_event_access AS a
  WHERE a.owner_id = v_owner_id
    AND a.client_id = v_client_id
    AND a.event_id = p_event_id
  LIMIT 1
  FOR UPDATE;

  IF v_access_id IS NULL THEN
    INSERT INTO public.client_event_access
      (owner_id, client_id, event_id, granted_at, revoked_at)
    VALUES
      (v_owner_id, v_client_id, p_event_id, now(), NULL);
  ELSE
    UPDATE public.client_event_access
    SET revoked_at = NULL
    WHERE id = v_access_id;
  END IF;

  UPDATE public.client_invitations
  SET accepted_at = now(),
      accepted_by_user_id = v_user_id
  WHERE id = v_invitation_id;

  RETURN p_event_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.accept_event_invitation_by_email(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.accept_event_invitation_by_email(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.accept_event_invitation_by_email(uuid) TO authenticated;
