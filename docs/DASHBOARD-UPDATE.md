# Horizon dashboard follow-up patch

Apply the `src/` files to the matching paths in a reviewed, clean Horizon source tree. This includes the previous appearance patch for the overview and shell, plus accounts, security center, navigation and activity changes. The latest landing-page patch is separate; this archive does not replace or modify it. No deployment or database changes were made.

## Implemented
- `/dashboard/accounts`: selectable internal records, recorded balances, privacy toggle, account references, recent activity and links to filtered activity. No bank account or routing credentials or official statements are generated.
- `/dashboard/security-center`: verified email, last recorded sign-in, actual authentication factor/assurance status, recovery email request, revocation of other sessions or global sign-out with confirmation. Access tokens can remain valid until expiry. Full MFA enrollment/enforcement, trusted device inventory and detailed sign-in audit history are not implemented; those need a reviewed end-to-end auth and server policy design.
- Navigation: shared, memory-only profile snapshot with a 15-second reuse window, in-flight deduplication, invalidation on identity change or sign-out and suppression of late requests. Account/ledger data is freshly retrieved, not cached in local storage. This is not a substitute for database authorization.
- `/dashboard/activity`: server-side ledger search, account/date filters (UTC), 25-row pagination, expandable records and separate recent transfer requests. Existing internal ledger notices remain accurate. Transfer history is limited to the 100 most recent requests by the existing API.
- Responsive and dark-mode styles for new screens; keyboard focus, status messages and confirmation controls.

## Verification and limitations
Eight TS/TSX files passed syntax transpilation; a mocked profile-store test checked deduplication, short reuse, sign-out, identity switch and late-response suppression. CSS parse passed. A full dependency-aware TypeScript check, browser test, live Supabase calls and performance measurements have not been performed. Do not treat this patch as a production banking security assessment.

Before any build, independently review and replace suspicious original startup/config scripts identified in earlier archive inspection. Do not run the supplied `init` script or unreviewed npm lifecycle commands. Rotate exposed credentials if the original scripts were previously executed. The patch contains no startup scripts, credentials, SQL or provider configuration.
