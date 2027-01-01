# Project guidance

- This is a private, single-owner photography platform. Do not add photographer self-signup or multi-tenant SaaS unless the owner changes scope.
- Never expose the Supabase service-role key to client components or `NEXT_PUBLIC_` variables.
- Always use `requireOwner()` for owner operations and keep RLS enabled.
- Guest access must stay event-scoped and use the guest token helper.
- Keep photo, video and PDF media in the private `event-media` bucket.
- Face search must remain disabled unless explicitly configured; never index/search without explicit guest consent and a published privacy notice.
- Add SQL migrations for schema changes. Do not silently weaken RLS.
- Use the Next.js App Router and the Next.js 16 `proxy.ts` convention.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
