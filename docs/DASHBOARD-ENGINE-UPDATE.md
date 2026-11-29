# Horizon dashboard engine update

This patch uses the previously updated Horizon auth archive as its base, not Ridgeford's project files as a replacement. The existing Horizon profile/account schema, application review, admin desk ownership, authentication hook, landing pages and branding are retained.

## Flow adapted from Ridgeford

Ridgeford's transfer route validates a request and verifies an email OTP, creates a pending transaction and a transfer record, and changes the ledger on admin approval. Its crypto screens also have form/review/OTP/result stages. Horizon now uses a shared request lifecycle:

1. Choose a rail, account, USD amount and destination label; for digital assets select BTC, ETH or USDC and its associated network.
2. Review the exact draft. The server independently validates input, account ownership/approval and sufficient balance before sending a six-digit email code.
3. Confirm the code. The stored draft is bound to the verified login session. The code expires after 10 minutes, can be tried five times, is single-use, and has a one-minute reissue limit. The API never accepts a replacement draft at confirmation.
4. Atomically create a pending transfer, one pending transaction row and an in-app notice. Display the owner-scoped request status page. Do not change the account balance at submission.
5. Admin review locks the request and the account. Approval rechecks available balance, debits once, posts the existing transaction, records an audit event and creates a notice. Rejection changes the transaction to rejected without debiting. A second review is refused.
6. Pending and rejected records appear in activity and recent entries but are not counted as posted cash flow. Posted dates are recorded separately from submission dates.

All thirteen existing UI rails are preserved: ACH, wire, international/SWIFT, Zelle, PayPal, Venmo, Cash App, Revolut, Wise, Alipay, WeChat Pay, digital assets and bill pay. Existing `/Transfer/...` aliases still open the relevant rail. The legacy database-only `internal` rail is not newly exposed in the UI. No admin screen or login/signup implementation was replaced; the existing admin ledger query still shows posted entries only.

## Important boundaries

This is an internal accounting/request engine, not a live banking, FX, crypto trading, custody or settlement integration. Horizon's existing balances are internal ledger values. Crypto requests store asset/network labels and a USD amount, not coins or wallet addresses. No exchange rates, network fees, blockchain confirmations, provider IDs or actual payment receipts are fabricated. Ridgeford's separate crypto buy/sell/holdings/escrow features and international FX quote system were not ported: Horizon has no verified provider or custody integration. Internal approvals are not proof that external funds have been transferred. No new balances, users or test payments are seeded by this migration.

## Setup

- Back up the database and use a staging environment first. If starting from scratch, apply all files in `supabase/migrations/` in filename order. If the previous authentication patch is installed, apply only `202611290005_dashboard_engine.sql`.
- Keep the custom access token hook from `202611290004_auth_flow.sql` enabled, as described in `AUTH-FLOW-UPDATE.md`.
- Existing pending and rejected requests receive matching internal ledger records without changing account balances. Existing posted records retain their original timestamps. Unused old transfer OTPs are invalidated by the migration; customers must request a new code.
- Keep `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `HORIZON_AUTH_SECRET`, `RESEND_API_KEY`, `HORIZON_AUTH_FROM_EMAIL`, and `HORIZON_TRANSFER_FROM_EMAIL` configured per the previous patch. Never expose the service-role key to the browser.
- Deploy the new app code and migration together; the new code expects the `status` and `posted_at` columns and the new issuance RPC signature.

## Verification

Local checks: strict standalone TypeScript compile for the shared rail/validation module; validation assertions for every rail and asset, invalid amounts/precision and malformed input; syntax transpilation of all eight modified/new TS/TSX files; dashboard CSS parsing. The Supabase CLI, PostgreSQL and project npm dependencies were not available in the environment, so the migration is a manually authored SQL file following the existing migration numbering. Full dependency-aware typecheck, Next.js build, browser testing, database execution, and live email delivery were not verified. No hosted project was modified.

### Staging acceptance tests (not yet executed)

- Apply migrations 001–005 on a fresh staging database; separately test upgrading a copy containing existing pending, rejected, and posted rows. Verify that migration 005 changes no balances and preserves posted rows.
- With an approved test customer and authorized reviewer, create a request for each supported rail. Check the frozen draft, correct OTP, one pending transfer and one pending transaction, and unchanged balance. Check supported crypto metadata and reject unknown asset/network values.
- Try invalid codes five times; expired codes, replayed codes, another verified session, unauthenticated calls and direct calls to the private request RPC must fail. Requesting a code less than one minute after issuance must fail.
- Insufficient balance at issuance or confirmation must fail; no transfer or ledger record should be created. If balance falls before approval, approval must fail atomically.
- Approve one pending request and reject another. Confirm exactly one transaction per transfer, correct statuses, only approved amounts debited, correct posting time and audit/notice entries. Simultaneous approvals of the same request must not double-debit; an admin outside the customer's desk must not review it.
- Another customer cannot read the request by UUID. Confirm pending/rejected entries are excluded from the dashboard's posted totals and that status links work after refresh.
- Run `npm run typecheck`, `npm run build`, and Supabase database advisors using reviewed dependencies/configuration before deployment. Test email delivery with a staging address.
