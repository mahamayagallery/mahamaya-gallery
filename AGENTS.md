# Project guidance

- This is a private, single-owner photography platform. Do not add photographer self-signup or multi-tenant SaaS unless the owner changes scope.
- Never expose the Supabase service-role key to client components or `NEXT_PUBLIC_` variables.
- Always use `requireOwner()` for owner operations and keep RLS enabled.
- Guest access must stay event-scoped and use the guest token helper.
- Keep photo, video and PDF media in the private `event-media` bucket.
- Cloud face recognition is a mandatory core feature using the provider adapter in `lib/face-recognition.ts` (Amazon Rekognition, `ap-south-1` by default). Never add a self-hosted/pgvector fallback without an explicit product decision.
- Event indexing stays gated by owner confirmation that required notice/permissions are in place; selfie search requires separate guest consent, event-scoped collections and server-side rate limiting. Never index/search against another event collection.
- Before real-data launch, verify AWS AI-services content opt-out, least-privilege IAM, deletion behavior, billing alerts and privacy/legal review.
- Add SQL migrations for schema changes. Do not silently weaken RLS.
- Use the Next.js App Router and the Next.js 16 `proxy.ts` convention.
