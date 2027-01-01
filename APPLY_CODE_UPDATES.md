# Mahamaya Gallery code updates

This is an overlay patch for the existing `mahamayagallery/mahamaya-gallery` repository. It is not a replacement project and does not contain environment secrets.

## What this bundle adds

- Event gallery folders and photo highlight controls.
- Studio service/package catalogue.
- Orders and booking balances.
- Expense recording.
- Basic management reports.
- Face-recognition consent history page.
- Owner navigation links for the new sections.
- Additive database fields reserved for later guest-access controls and branding.

## Apply order

1. Copy the files from this bundle into the matching paths in your Codespace, overwriting files where paths already exist.
2. Review the diff with `git status --short` and `git diff`.
3. Run migration `supabase/migrations/0004_gallery_crm.sql` in Supabase SQL Editor only after the existing three migrations are already applied.
4. Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build`.
5. Do not deploy until the checks pass.

## Important scope notes

- The gallery folders are fully wired to owner actions. Deleting a folder does not delete photographs; those photographs become Unsorted.
- Highlights use the existing `photos.is_featured` field.
- Services, orders, expenses and reports use new owner-protected tables.
- Face Search History displays the consent records already stored by the current application. It does not claim to identify guests or show search-result counts.
- `events.expires_at`, `events.guest_access_mode` and `events.guest_registration_required` are added as schema foundations. The guest route and guest interface still need to be updated and tested before those settings are used.
- The guest mobile flow, registration form, live camera selfie capture, separate All Photos / Face Recognition Only links, watermark rendering, large-file delivery, flipbooks, photo-to-video, UPI QR management, notifications and native mobile app are not implemented in this overlay. We will implement those after reviewing the guest-side walkthrough and agreeing their behavior.
- AWS Rekognition remains a separate external setup. This patch does not enable AWS or send any images to AWS.
- The repository is public. Never copy `.env`, `.env.local`, service-role keys, AWS credentials, payment secrets or guest-token secrets into this bundle or Git.

## Verification

The files are authored against the currently inspected repository structure. This environment could not run the Codespaces toolchain, so the code has not been compiled or tested here. Run all four project checks in the Codespace before deploying.


## Baseline code fixes

This v0.2 bundle also includes targeted fixes for the lint and TypeScript errors in the verification output you shared. It preserves individual photo deletion inside the new gallery organiser. See `BASELINE_FIXES.md` for the exact status and commands to rerun.
