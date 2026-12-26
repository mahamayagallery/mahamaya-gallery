# Mahamaya Gallery cloud face-recognition architecture

## Product decision

Cloud face recognition is a mandatory core capability of Mahamaya Gallery. The first provider adapter is Amazon Rekognition, using `ap-south-1` (Mumbai) by default. The web application calls the adapter in `lib/face-recognition.ts`; the provider-specific details are kept out of guest and owner UI code. The product is a private, single-owner platform, not a multi-photographer SaaS.

Event-level owner confirmation remains a privacy and permissions gate. It does not make face recognition an optional product add-on: it prevents indexing an event until the owner confirms the required notice and permissions/consents are in place. Guest selfie search has a separate affirmative consent step.

## Indexing flow

1. The owner uploads image files into the private Supabase `event-media` bucket.
2. The server records each image and, when event authorization is enabled, submits a job to AWS SQS.
3. The AWS Lambda worker reads the original image from private Supabase Storage, corrects orientation, converts/resizes it to JPEG under the Rekognition 5 MB byte-input limit, and calls `IndexFaces`.
4. Every event has a deterministic, separate Rekognition collection. The worker stores Rekognition `FaceId` values, photo mappings, confidence values and bounding boxes in Supabase. The facial templates remain managed in the AWS collection.
5. Photo status is updated to `queued`, `indexed`, `no_faces` or `failed`; failed work can be retried from the event dashboard. SQS and a dead-letter queue handle background processing failures.

## Guest search flow

1. A guest unlocks a published event using its passcode. The signed guest cookie is scoped to that event.
2. The guest chooses a selfie and gives explicit consent for that search.
3. The server checks the event permission, applies a database-backed limit of five searches per guest session per event in each ten-minute window, and calls `SearchFacesByImage` against only that event's collection.
4. Matches are mapped back to photo records through the Rekognition `ExternalImageId` and served using short-lived signed URLs. The application does not save the selfie file or a selfie embedding.
5. Results are possible visual matches, not verified identities. A similarity score is not proof of identity.

## Deletion and isolation

- A photo deletion removes its provider face IDs and local mapping rows before removing the source object.
- Clearing an event's face index deletes its whole AWS collection, local mapping rows and event selfie-search consent records; original gallery photographs remain.
- Deleting an event removes its Rekognition collection before deleting the event and source media.
- The owner cannot disable indexing or delete an event while SQS jobs are still marked queued; wait for those jobs to finish first.
- The guest endpoint never accepts a collection ID from the browser. It derives the collection from the verified event record.

## Service components and secrets

- Next.js App Router: public website, owner dashboard, upload handlers and guest search route.
- Supabase: owner authentication, PostgreSQL, private object storage and server-side consent/rate-limit records.
- Amazon Rekognition: managed face collections, `IndexFaces` and `SearchFacesByImage`.
- Amazon SQS + Lambda: production bulk photo-index queue and worker.
- AWS IAM: server-only Rekognition/SQS permissions. The Lambda uses its execution role; static AWS credentials are never sent to browser code.

The Supabase service-role key, AWS access keys, guest-token secret and payment secrets must remain in server-side environment variables or protected deployment parameters. Use separate AWS/Supabase projects for staging and production.

## Launch safeguards

Before real-data processing, complete and verify the AWS AI-services content opt-out, obtain and document the permissions/consents required for people depicted in event photographs, publish the reviewed privacy notice, configure billing alerts and least-privilege IAM, add edge/WAF bot protection, and test false matches, missed matches, event isolation, retries, deletions and data retention. AWS API calls and face metadata storage are chargeable; estimate usage before indexing large events.

## Operational limits

The application transforms JPEG, PNG and WebP photos to JPEG before sending image bytes to Rekognition. Video/PDF files are not face-indexed. The source project includes a scalable queue worker, but it has not been deployed or load-tested here. The approximately 10,000-photo event target requires staging throughput, concurrency, quota and cost testing before promising a production SLA.
