# Mahamaya Gallery AWS photo-index worker

This SAM stack provisions an SQS queue, a dead-letter queue and a Node.js 22 Lambda consumer for cloud face indexing.

1. Build in a Docker-enabled environment with Node.js 22 and AWS SAM CLI:

```bash
npm install
sam build --use-container
sam deploy --guided
```

2. Supply the Supabase project URL and service-role key as protected CloudFormation parameters. Deploy in the same AWS region used by the web app's `AWS_REKOGNITION_REGION`.
3. Copy the `FaceIndexQueueUrl` stack output into the web app's `AWS_FACE_INDEX_QUEUE_URL` server environment.
4. Configure CloudWatch alarms for Lambda errors, queue age and dead-letter messages.

The Lambda consumes one indexing job at a time, fetches the source image from the private Supabase bucket, converts it to a JPEG within Rekognition's 5 MB byte-input limit, then indexes faces into the collection derived from the event UUID. Transient failures are retried by SQS. After repeated attempts, the photo is marked `failed` for owner retry and the queue's redrive policy sends the delivery to the dead-letter queue where appropriate.

The worker uses its Lambda execution role for Rekognition; it does not need static AWS keys. Keep the Supabase service-role key protected as a stack secret and rotate it if exposed. This worker is a source/deployment template and has not been deployed or live-tested against an AWS account in this environment.
