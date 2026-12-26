# Environment matrix

| Variable | Local | Staging | Production | Purpose |
|---|---|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | localhost | staging domain | production domain | Public callback/share URL |
| `NEXT_PUBLIC_SUPABASE_URL` | required | required | required | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | required | required | required | Browser-safe Supabase key |
| `SUPABASE_SERVICE_ROLE_KEY` | required | required | required | Server-only privileged data/storage access |
| `OWNER_EMAIL` | required | required | required | Single allowed owner identity |
| `GUEST_TOKEN_SECRET` | required | required | required | Signed event guest access token |
| `AWS_REKOGNITION_REGION` | `ap-south-1` | `ap-south-1` | `ap-south-1` | Cloud face recognition region |
| `AWS_ACCESS_KEY_ID` | local IAM user | server secret | server secret | Server-side AWS credentials (or use a role where hosted on AWS) |
| `AWS_SECRET_ACCESS_KEY` | local IAM user | server secret | server secret | Server-side AWS credentials (or use a role where hosted on AWS) |
| `AWS_REKOGNITION_MATCH_THRESHOLD` | `85` | `85` | `85` | Initial similarity threshold; tune with real test set |
| `AWS_FACE_INDEX_QUEUE_URL` | optional | recommended | recommended | SQS queue URL from the SAM stack |
| `RESEND_API_KEY` | optional | optional | optional | Future email integration |
| `RAZORPAY_KEY_ID` | optional | test key | live key | Payment links |
| `RAZORPAY_KEY_SECRET` | optional | test key | live key | Payment links |
| `RAZORPAY_WEBHOOK_SECRET` | optional | test secret | live secret | Payment webhook verification |

Use separate Supabase and AWS resources for staging and production. Never commit AWS keys, Supabase service-role keys or guest-token secrets. Prefer an IAM role for workloads hosted on AWS; use least-privilege credentials in a server-side secret manager for other hosts. For production bulk photo uploads, deploy the SQS/Lambda worker and configure the queue URL.
