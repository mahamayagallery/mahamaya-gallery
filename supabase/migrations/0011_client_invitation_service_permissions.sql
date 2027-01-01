-- Allow the server-side Supabase service role to manage invitations.
-- Client-facing RLS remains enabled.
GRANT USAGE ON SCHEMA public TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.client_invitations
TO service_role;
