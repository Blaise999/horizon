# Development enrollment
Use an isolated Supabase test project, fictional documents and a controlled test mailbox. Disable public Auth signups to prevent direct signup. Apply supabase/profile_applications.sql once. Set HORIZON_REVIEW=true, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local. Configure Supabase invite email and redirect for your test environment. Run npm run dev and visit /create-account.

Administrators with server access can run these commands with Node 22 or newer. Run view from a private directory outside the repository using absolute paths for the script and environment file. Delete exported images after review.

    node --env-file=.env.local scripts/review.mjs list
    node --env-file=.env.local scripts/review.mjs view UUID
    node --env-file=.env.local scripts/review.mjs approve UUID
    node --env-file=.env.local scripts/review.mjs reject UUID

Choose one decision. Approval creates a Supabase Auth account by invitation. Rejection and approval clear queued scans. For interrupted approvals check Auth before manually recording the matching user_id and approved status or resetting to pending if no user was created. Purge test rows after testing. No banking services, document authenticity checks or production deployment are included.
