# Pardes Times

Cloudflare Pages serves the original bilingual layout. Pages Functions read PDF files from the private NEWSPAPERS binding. The archive index and static JPEG thumbnails live with the application. PDF.js renders visible pages on the visitor's device. No rendered reader pages are stored in R2.

## Publish an edition

Open /admin/ and sign in with the publisher login. Select a single PDF up to 60 MiB. The recommended filename is YYYY.MM.DD.pdf. Single-digit months and days work too. Check the date against the cover, correct it if needed, and press Publish edition. The date comes from the filename or date field, never from OCR. Publishing from a preview writes to the same bucket that will supply the live site. The newest issue date wins.

## Storage and recovery

* Keep the original PDFs backed up separately. The 414 historical PDFs use newspaper/ keys. lib/archive.json maps the original download URLs to normalized keys. New PDFs use published/ and reference their covers by ID in R2 metadata.
* The 9,000,000,000-byte cutoff includes all listed objects in this bucket plus the incoming file and cover twice for staging. A conditional R2 write locks publishing while the server checks storage and commits. A 507 response means storage is full. A 423 response means the publisher is busy.
* The pending/ prefix and control/publishing.lock have one-day expiration rules in Cloudflare. R2 handles incomplete multipart uploads after seven days. An upload also checks for orphaned publisher covers. Published data has no expiry.
* The cap only applies to the publisher. Other buckets, direct uploads, multipart uploads in progress, and request charges can affect account billing.
* Login details are kept outside the source tree in a Git-ignored local backup. For a new checkout create backup-hostinger with owner-only permissions, copy wrangler.example.json to wrangler.jsonc, then run node scripts/publisher.cjs to generate a new login and update the preview verifier. Redeploy before using it. Never commit login files. Protect or retire old preview deployments when rotating credentials.

## Development

Run npm ci and npm test. The local Pages emulator uses local R2 by default. Never test publishing against a remote binding with sample content. The migration scripts require Poppler, Python 3, curl and an authenticated Wrangler session. The transfer script is a one-time import, outside the publisher quota. Run python3 scripts/audit.py to compare local PDFs against the remote readback checksums.

Deploy a preview with npx wrangler pages deploy public --project-name pardestimes --branch preview. The local configuration provides a publisher verifier for production and preview. Preserve email DNS records and test the old URLs after changing domains. No domain changes are included in a preview deployment.
