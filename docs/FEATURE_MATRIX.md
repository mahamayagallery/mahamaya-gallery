# Feature matrix and service dependencies

| Feature | Included in source | External setup needed |
|---|---|---|
| Public website | Yes | Domain and hosting to publish |
| Owner authentication | Yes | Supabase Auth and owner bootstrap |
| Owner-only dashboard | Yes | Supabase database |
| Event CRUD/status | Yes | Supabase database |
| Private media uploads | Yes | Supabase Storage |
| Guest passcode gallery | Yes | Supabase + `GUEST_TOKEN_SECRET` |
| QR gallery link | Yes | None beyond public site URL |
| Guest favourites | Yes, browser-local per event and device | None |
| Video/PDF gallery | Yes | Storage plan/capacity |
| Clients and enquiries | Yes | Supabase database |
| Tasks/reminders | Yes, task list | Supabase database; no push notifications |
| Invoice/payment tracking | Yes, manual status | Supabase database |
| Online payment links | Yes, optional server action + signed webhook | Razorpay API and webhook secret |
| Cloud face recognition | **Mandatory core feature in the app architecture** | AWS account, Rekognition access, account-level AI data-use opt-out, consent/privacy review |
| Per-event face collections | Yes, created automatically when the first image is indexed | AWS Rekognition in configured region |
| Automatic indexing on upload | Yes | AWS credentials; SQS/Lambda queue recommended for production |
| Bulk indexing of existing photos | Yes, owner-triggered pending-job processor | AWS credentials; queue deployment for scalable bulk work |
| Guest selfie search | Yes, event-scoped, consent-gated and limited to 5 attempts per session per 10 minutes | AWS Rekognition |
| Provider-side face deletion | Yes, event collection deletion and per-photo face cleanup | AWS Rekognition permissions |
| Background indexing queue | SAM template and Lambda worker included | Deploy `aws/face-index-worker/template.yaml`; set `AWS_FACE_INDEX_QUEUE_URL` |
| Automated email | Not wired in this first bundle | Resend/SMTP integration |
| White-label photographer accounts | Intentionally excluded | Not part of single-owner scope |
| Mobile app | Not included | Future separate app |
