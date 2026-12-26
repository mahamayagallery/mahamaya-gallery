# Mahamaya Gallery privacy notice - review before launch

This editable copy must be checked against the real deployment, AWS and Supabase service regions, retention practice, customer agreements and applicable law. Replace the contact placeholder before publication.

## Information collected
- Enquiry form: name, email, optional phone number, event details and message.
- Event media: photographs, videos, PDFs and file metadata uploaded by the gallery owner.
- Guest access: event slug, passcode verification outcome and a signed event-scoped session cookie.
- Face recognition: event-scoped face templates stored by Amazon Rekognition, provider face identifiers, photo mappings, confidence values and face-position metadata stored by the application, consent records, a random guest-session key and short-window rate-limit counters, and guest selfies sent to AWS for each search request. The application does not retain guest selfie files or selfie embeddings.

## Cloud face recognition
Face recognition is a core Mahamaya Gallery feature. When photographs are uploaded, the service indexes detectable faces in an event-specific Amazon Rekognition collection. Event collections are isolated from each other. Guests who unlock an event may choose to submit a selfie for a search and must give explicit consent before the request is sent. Search is limited to that event's collection and is rate-limited to five attempts per guest session in each ten-minute window. It returns possible matches, not verified identities. Videos and PDFs are not indexed.

AWS states that image inputs may be stored and used to improve its services unless the account opts out using the AWS AI services opt-out policy. The owner must complete and verify this opt-out before submitting real event images or guest selfies. AWS collection vectors are managed by AWS and must be removed by deleting the event collection through the owner dashboard. Deletion of AWS-retained image inputs, where applicable, may require a separate request to AWS Support. Do not promise immediate provider-wide deletion beyond the controls documented by AWS.

## Permissions, notice and retention
The gallery owner must provide appropriate notice and obtain all permissions/consents required for indexing people depicted in uploaded photographs before indexing. Guest consent to submit a selfie is separate. Define a retention schedule for event media, face collections, job logs and consent records. Provide a monitored contact channel for questions and deletion requests. Do not use this feature to identify a person's real-world identity or for access control, employment, law enforcement or other consequential decisions.

## Service providers
Supabase is used for authentication, database and private storage. Amazon Rekognition is used for face indexing and matching. Amazon SQS and Lambda may be used to queue and process indexing tasks. Razorpay may be used for optional payment links. Update this list if the deployment uses additional vendors.

## Owner contact
Replace with a monitored business email and contact details you choose to publish.

This template is not legal advice. Obtain qualified review for your actual photography workflow, contracts, consent process and applicable Indian privacy law before collecting or processing biometric information.
