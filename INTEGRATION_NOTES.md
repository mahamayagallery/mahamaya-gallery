# Mahamaya Studio + Gallery — Integrated Next.js Application

This repository now uses the Mahamaya Studio AI Studio export as the **public website design and feature foundation**, while retaining the current Mahamaya Gallery Next.js/Supabase application as the deployment shell and private owner workspace.

## Application structure

- `/` and `/films`: public Mahamaya Studio photography website, built from the uploaded React source and using its black, ivory and gold design system.
- `/#guest-galleries`: public section listing only published private event galleries.
- `/g/[slug]`: guest event gallery, passcode gated and served by the existing Gallery application.
- `/login`: owner sign-in only. No public navigation item points to this route.
- `/studio`: protected Gallery owner workspace (events, clients, enquiries, services, orders, invoices, expenses, reports, face-search history and settings).
- `/studio/website`: protected Studio website content manager, preserving the existing photo, film, services, social links, logo, copy and enquiry tools.
- `/forgot-password`, `/auth/callback`, `/update-password`: Supabase owner password recovery.
- The secret keyboard entry is configurable in `/studio/settings`. It only navigates to `/login`; it is not an authentication mechanism.

## Important security changes

- The old Express server (`server.ts`) is intentionally **not** part of this Vercel application.
- The old `STUDIO_ADMIN_PIN` / hard-coded PIN authentication has been retired.
- The Studio website content and media are persisted in Supabase rather than local JSON files or a local `uploads/` directory.
- The Studio content API uses owner-authenticated server routes. Gemini API keys and Supabase service-role keys are used server-side only.
- The Studio site's public API returns only public website content. Studio enquiries are owner-only.
- Public AI shoot-planner requests are rate-limited by a hashed visitor identifier using migration 0005.
- Existing Gallery event-media storage, guest passcode checks, owner authentication, face-search APIs and cloud face-indexing architecture are retained.

## Before running

1. Install dependencies with `npm install`. This repository's package-lock must be regenerated after the dependency additions.
2. Configure the environment variables listed below.
3. Apply `supabase/migrations/0005_studio_website.sql` in Supabase SQL Editor after migrations 0001–0004.
4. Add `https://YOUR-PRODUCTION-DOMAIN/auth/callback` and `https://YOUR-PRODUCTION-DOMAIN/update-password` to Supabase Auth's allowed redirect URLs.
5. Run `npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` before deployment.

## Environment variables

Required:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server only)
- `OWNER_EMAIL`
- `GUEST_TOKEN_SECRET`
- `NEXT_PUBLIC_SITE_URL` (must be the canonical HTTPS production URL in Vercel Production)

For the Studio AI planner and editor:
- `GEMINI_API_KEY` (server only)
- `GEMINI_MODEL` (optional; defaults to `gemini-2.5-flash`)

AWS Rekognition and SQS settings remain optional until cloud face indexing is configured and approved. Do not add secrets to the public GitHub repository.

## Important limitation

A successful compile does not prove every workflow end-to-end. After applying this integration, verify the public website, sign-in/password recovery, website content editor, guest gallery, upload and database persistence in a staging deployment before replacing the live production deployment.


Studio CMS image uploads are capped at 3 MiB because the Studio admin UI sends image data as base64 in a Vercel API request. Gallery event uploads use direct Supabase Storage uploads and retain their separate configured limit.
