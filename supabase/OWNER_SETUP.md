# Bootstrap the single owner account

1. In Supabase Dashboard → Authentication → Users, create the one owner account using the email in `OWNER_EMAIL`.
2. Copy the user's UUID.
3. In SQL Editor, run:

```sql
insert into public.app_owner (id)
values ('PASTE-AUTH-USER-UUID-HERE')
on conflict (id) do nothing;
```

4. Confirm `.env.local` has the exact same `OWNER_EMAIL`.
5. Do not create public sign-up pages. Guests do not need Supabase user accounts.
