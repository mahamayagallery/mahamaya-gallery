# Deployment guide

## 1. Create Supabase project

1. Create a Supabase project.
2. Copy Project URL, Publishable key and Service role key from Project Settings → API.
3. Run `supabase/migrations/0001_initial_schema.sql` in SQL Editor, then run `0002_cloud_face_recognition.sql` and `0003_face_search_rate_limit.sql` in order.
4. Create the owner account and bootstrap its UUID using `supabase/OWNER_SETUP.md`.
5. Configure Auth URL settings and email templates.

## 2. Create and secure the AWS account

1. Use an AWS account controlled by the business. The app defaults to `ap-south-1` (Mumbai); Rekognition has a documented Mumbai endpoint.
2. Before sending any real photo or selfie, opt the account/organization out of AI-services use of content for service improvement. AWS provides an opt-out in AWS Organizations policies; verify the effective policy on the account running Rekognition.
3. Create a server-side IAM user/access key for a non-AWS web host such as Vercel, or use an IAM role when hosting the web app on AWS. Never put AWS credentials in `NEXT_PUBLIC_*` variables or client code.
4. Grant the web app the permissions in `aws/policies/mahamaya-web-iam-policy.json`; replace `REPLACE_WITH_FACE_INDEX_QUEUE_ARN` after creating the queue. Restrict production IAM policies to the required resources/actions as supported by your account policy and validate them in staging.
5. Create an AWS billing budget/alert before indexing large batches.

Relevant AWS pages: [Rekognition regions/endpoints](https://docs.aws.amazon.com/general/latest/gr/rekognition.html), [AI services opt-out](https://docs.aws.amazon.com/organizations/latest/userguide/orgs_manage_policies_ai-opt-out_all.html), [Rekognition pricing](https://aws.amazon.com/rekognition/pricing/).

## 3. Configure the web app

Copy `.env.example` to `.env.local` and set:

```dotenv
AWS_REKOGNITION_REGION=ap-south-1
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_REKOGNITION_MATCH_THRESHOLD=85
AWS_FACE_INDEX_QUEUE_URL=
```

Also fill the Supabase variables, `OWNER_EMAIL` and `GUEST_TOKEN_SECRET`. If the app is hosted on AWS, prefer its IAM execution role instead of static access keys. If hosted on Vercel, put the AWS keys in Vercel's encrypted Environment Variables. The region defaults to `ap-south-1` if omitted.

## 4. Deploy the SQS + Lambda indexing worker

The SAM template is in `aws/face-index-worker/`. It creates an SQS indexing queue, a dead-letter queue, and a Node.js 22 Lambda consumer. The worker downloads each image from the private Supabase Storage bucket, converts it to JPEG under the Rekognition byte limit, and calls `IndexFaces` in the event-specific collection.

Requirements: AWS SAM CLI, Docker and Node.js 22. From the worker directory:

```bash
cd aws/face-index-worker
npm install
sam build --use-container
sam deploy --guided
```

When prompted, provide `SupabaseUrl` and `SupabaseServiceRoleKey`. Keep the service-role key in the protected CloudFormation parameter; do not put it in source control. Deploy to the same region as the web app's Rekognition calls (`ap-south-1` by default). Copy the stack output `FaceIndexQueueUrl` into `AWS_FACE_INDEX_QUEUE_URL` in the web app environment and redeploy the web app. The SAM function uses its Lambda role for Rekognition calls.

For local development without SQS, the web app can index a new photo inline when AWS credentials are configured. This is for small test uploads only. Use the SQS/Lambda queue for production and bulk indexing.

## 5. Local run

```bash
cp .env.example .env.local
npm install
npm run dev
```

Visit `http://localhost:3000`. The login page is `/login`.

## 6. Deploy to Vercel

1. Push the extracted project into a new **private** GitHub repository you own.
2. In Vercel, import that repository and select the Next.js framework preset.
3. Add all required variables from `.env.example` in Vercel Project Settings → Environment Variables, including Supabase, guest-token and AWS credentials. Set `AWS_FACE_INDEX_QUEUE_URL` to the SAM output.
4. Deploy. Add `https://YOUR-DOMAIN/auth/callback` to Supabase Auth redirect URLs.
5. In your domain registrar, point DNS records to the values Vercel supplies and verify the domain in Vercel.

The intended domain is `mahamayagallery.com`, but domain availability and purchase are not part of this project bundle.

## 7. Face-index lifecycle and operational checks

- New image uploads are inserted with `face_index_status='pending'` and automatically enqueued when AWS is configured.
- With SQS configured, the photo becomes `queued`; Lambda changes it to `indexed`, `no_faces` or `failed`.
- Without SQS, a small local upload is indexed inline.
- Use the event dashboard's **Process pending photos** action to enqueue existing unindexed images. **Retry failed photos** resets failed items and submits them again.
- The owner can delete an event's complete Rekognition collection. Deleting an individual photo removes its provider FaceIds first.
- Configure SQS dead-letter alarms, Lambda errors, queue-age alarms, Rekognition service quotas and AWS billing alerts.
- Tune `AWS_REKOGNITION_MATCH_THRESHOLD` using representative images. A high similarity score is not proof of identity; test false positives and missed matches with consented samples.

## 8. Media constraints

The app's browser upload cap is 45 MB. AWS Rekognition Image accepts JPEG/PNG images; byte input is limited to 5 MB. The app converts JPEG, PNG and WebP uploads to a JPEG preview under 4.8 MB before indexing/search. Face-recognition quality can be lower for very small, blurred, turned-away or occluded faces. Video/PDF files are not indexed by this feature. Use resumable storage for very large originals/videos.

## 9. Privacy and retention

AWS documents that image inputs may be stored and used for service improvement unless the account opts out through its AI services opt-out policy. Complete and verify this opt-out before real-data use. AWS-managed face templates are stored in the Rekognition collection; local Supabase `photo_faces` rows contain only provider IDs and photo mappings. Deleting the event collection removes these stored face templates from the collection. The app also stores random guest-session keys in its consent and rate-limit logs; define a retention period and periodically purge expired rate-limit rows (for example, `delete from public.face_search_rate_limits where window_started_at < now() - interval '30 days';`). AWS notes that deletion of service-retained image inputs may require contacting Support. Publish a complete privacy notice, obtain all permissions/consents required for indexing people depicted, require separate guest consent for selfies, set a retention schedule and have the actual workflow reviewed for applicable law.

## 10. Health checks before launch

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Also verify: owner login and non-owner rejection, event draft/publish, wrong guest passcode, expired guest cookie, private signed media URLs, photo upload and auto-indexing, multiple faces in a group photo, no-face images, one-person selfie search, cross-event isolation, event-index deletion, photo deletion, SQS retries/DLQ, AWS opt-out, database RLS, storage path restrictions and guest rate limits.

## Optional Razorpay payment links

Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` in the server environment. Configure a Razorpay webhook to `https://YOUR-DOMAIN/api/webhooks/razorpay` and subscribe to `payment_link.paid`. Test the full flow with test keys before switching to live credentials.

## Public endpoint protection

The passcode unlock endpoint and face-search endpoint should be protected with an edge/WAF rate limit before public use. Configure upload limits, guest search per-session limits, monitoring and abuse controls; do not rely on in-memory rate limits on serverless hosting.
