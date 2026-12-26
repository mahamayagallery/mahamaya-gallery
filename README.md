# Mahamaya Gallery — private wedding photography platform

Mahamaya Gallery is a **single-owner** photography platform. One owner account manages events, clients, galleries, media, guest access, invoices and enquiries. Guests only access the specific event gallery shared with them. There is no photographer marketplace, multi-tenant onboarding or white-label SaaS layer.

## Core product features

- Responsive public website and enquiry form.
- Owner-only sign-in using Supabase Auth (email/password).
- Owner dashboard for events, clients, enquiries, tasks and invoices.
- Event management with draft/published/archived status and per-event guest passcodes.
- Private photo/video/PDF storage with signed upload and download access.
- Guest gallery protected by a passcode and signed, HTTP-only event access cookie.
- Event QR code and share-link display, guest favourites and paginated galleries.
- **Mandatory cloud face recognition** using Amazon Rekognition in AWS Mumbai (`ap-south-1`) by default.
- Each event receives its own Rekognition face collection. Uploaded images are automatically queued for face indexing when cloud credentials are configured; guests can submit a selfie after unlocking the event and affirmatively consenting to each search.
- SQS + Lambda background indexer, dead-letter queue and owner retry/status controls for bulk events.
- Consent logging, event-scoped matching and owner controls to delete an event's provider-side face collection.
- CRM clients and enquiries, internal tasks, invoices and optional Razorpay payment links/webhook.
- Supabase SQL migrations with RLS and storage policies.
- Local development, Docker web environment, GitHub Actions CI and Vercel deployment configuration.

## Cloud face-recognition architecture

```text
Owner uploads event photos
        |
        v
Supabase private Storage + photo record
        |
        v
Next.js server -> Amazon SQS queue
        |
        v
AWS Lambda index worker -> Amazon Rekognition IndexFaces
        |                           |
        |                           v
        |                  Event-specific collection
        v
Supabase photo status + provider FaceId/photo mapping

Guest unlocks the same event gallery
        |
        v
Selfie + explicit one-time consent
        |
        v
Next.js server -> Rekognition SearchFacesByImage
        |
        v
Only that event's collection -> photo IDs -> signed photo URLs
```

AWS Rekognition stores face templates in its managed collection. The application database stores provider FaceIds, photo mappings, confidence values and face-position metadata, not the facial templates themselves. A collection ID is derived from the event UUID so the provider collection is isolated per event. Deleting an event face index deletes the AWS collection and clears the local provider mappings/consent log; deleting an individual photo deletes its provider face IDs first.

The app can process a small number of photos inline if no queue URL is configured (useful for development). **Deploy the SQS/Lambda worker for production and large events.** The worker reads original images from private Supabase Storage, converts them to JPEG under Rekognition's 5 MB byte-input limit, and indexes them. Guest selfies are converted the same way. AWS Rekognition Image accepts JPEG/PNG and documents a 5 MB raw-byte input limit; the application converts supported JPEG, PNG and WebP uploads to JPEG before calling the API.

## Important privacy and cost requirements

1. Before sending real event images or guest selfies, opt the AWS account/organization out of AI-service content use for service improvement. AWS says Rekognition inputs may otherwise be stored and used to improve AWS AI services. See [AWS AI services opt-out](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies_ai-opt-out_all.html) and [Rekognition data privacy FAQ](https://aws.amazon.com/rekognition/faqs/).
2. Provide appropriate notice and obtain the permissions/consents required for people whose faces appear in event photos before indexing. Guest consent for a selfie search is separate. Review applicable law and the exact business workflow with a qualified professional.
3. Amazon Rekognition charges for image analysis calls (including `IndexFaces` and `SearchFacesByImage`) and monthly storage of face metadata. Each indexed photo can contain multiple detected faces, so face-vector storage depends on the people detected, not just photo count. Review [current Rekognition pricing](https://aws.amazon.com/rekognition/pricing/) and estimate with the [AWS Pricing Calculator](https://calculator.aws/).
4. A face-search result is a possible visual match, not identity verification. It must not be used for access control, employment, law enforcement or another consequential decision.

## Current verification status

This is a source project and deployment scaffold, not a live hosted website. The cloud integration, schema, AWS queue/Lambda template, database-backed guest search limits and configuration files are included. No AWS account, credentials, SQS queue, Lambda deployment, Supabase project, custom domain, or third-party payment/email account is included or configured on your behalf.

The previous local face worker and pgvector embedding design have been removed from the active application. The new cloud provider integration has not been live-tested against an AWS account in this environment. A full `npm install`, `next build`, AWS deployment, Supabase migration execution and end-to-end face search/security test still need to be run with your own service accounts. Treat the project as an implementation bundle requiring staging validation, not as production-certified software.

## Requirements

- Node.js 22 (the web app can run on Node.js 20.9+, but the included Lambda worker uses Node.js 22).
- npm 10+.
- Supabase project (Auth, PostgreSQL and private Storage).
- AWS account with Amazon Rekognition enabled in `ap-south-1` and an IAM principal with the required permissions.
- AWS SAM CLI and Docker to build/deploy the background worker.
- GitHub and Vercel (optional deployment path).

## Quick start

1. Extract this ZIP and open the `mahamaya-gallery-full` directory.
2. Copy `.env.example` to `.env.local` and fill Supabase settings, the owner email, `GUEST_TOKEN_SECRET`, AWS region and AWS credentials. Keep all secret keys server-side.
3. In Supabase SQL Editor, run `supabase/migrations/0001_initial_schema.sql`, then `supabase/migrations/0002_cloud_face_recognition.sql` and `supabase/migrations/0003_face_search_rate_limit.sql` in order.
4. In Supabase Auth, create the owner's email/password account, then add that user's UUID to `public.app_owner` using `supabase/OWNER_SETUP.md`.
5. Complete AWS's AI services opt-out configuration before uploading real event photos.
6. Install and run:

```bash
npm install
npm run dev
```

7. Open `http://localhost:3000`, then sign in at `/login`.
8. Upload a small test event image and confirm that its face-index status becomes `indexed` or `no_faces`. Unlock the guest gallery, submit a test selfie with consent, and verify only event-local matches are returned.

## Cloud recognition architecture

See `docs/ARCHITECTURE.md` for the upload-index-search-deletion data flow. Face recognition is a mandatory platform capability; event-level owner confirmation is a privacy/permissions gate, not an optional product module. Production-scale indexing uses AWS SQS + Lambda.

## Production queue deployment

See `docs/DEPLOYMENT.md` and `aws/face-index-worker/README.md`. Deploy the SAM stack in the same AWS region as Rekognition. Set the stack's `FaceIndexQueueUrl` output as `AWS_FACE_INDEX_QUEUE_URL` in the web app. The Lambda uses its execution role for Rekognition and receives Supabase URL/service-role credentials as protected stack parameters.

## Domain

The intended domain is `mahamayagallery.com`; this project does not purchase or claim that domain. Confirm availability and register it through a registrar account you control, then connect its DNS to the selected hosting provider.

## Security model

- `/studio` pages and owner server actions call `requireOwner()`.
- Database tables use Row Level Security and `public.is_owner()`.
- Storage is private and upload paths are scoped to the authenticated owner UUID.
- Guest access is limited to an event slug, passcode and signed event-scoped cookie.
- Guest pages receive short-lived signed media URLs rather than service-role credentials.
- The service-role key is used only in server-side route handlers/actions and the private index worker.
- AWS credentials are server-side only. Use least-privilege IAM permissions and preferably IAM roles for workloads hosted on AWS.
- `proxy.ts` refreshes Supabase cookies, but it is not the authorization boundary. Each protected page/action re-checks the user.

## Known production tasks before public launch

- Configure Supabase backups, email templates, custom SMTP and Auth rate limits.
- Deploy AWS SQS/Lambda queue worker, verify dead-letter handling, and monitor indexing failures.
- Configure AWS billing alerts and usage budgets for Rekognition.
- Verify AWS AI-service content opt-out before processing real images.
- Configure storage quotas and large-file strategy. Supabase upload limits depend on your plan; use resumable uploads or an object-storage adapter for very large video files.
- Configure monitoring, error reporting and an edge/WAF rate limiter as a second layer over the built-in database-backed selfie-search limit.
- Complete consent notice, retention/deletion workflow, and legal review for actual client/guest data.
- Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` after installing dependencies and configure a staging test with AWS.
