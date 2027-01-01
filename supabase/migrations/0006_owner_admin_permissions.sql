-- Allow the server-side service-role client to verify the private owner record.
-- Do not grant this table to anon or authenticated users.

grant select on table public.app_owner to service_role;
