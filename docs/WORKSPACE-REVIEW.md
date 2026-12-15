# Workspace review

Compared with January 12, 2026 (f2d718e). The older dashboard priced holdings and had admin tools for editing queues and generating test transactions. The current dashboard shows reference prices for BTC, ETH and USDC. It preserves the internal ledger, desk isolation and one-time approve or reject decisions. No external payouts, custody or historical transaction fabrication are enabled.

## Activation

Apply 202612140001_workspace_access.sql to a staging Supabase database after the two-admin-desks migration and before switching the UI. The new migration adds the view_only flag, database write checks and two desk-scoped RPCs. Test with synthetic accounts. The UI checks access every 15 seconds on visible tabs. New requests and approvals are guarded by the database immediately. Blocked users retain read access, session security and sign-out. A newly blocked session may need a refresh to display the banner.

In Admin → Customers select a customer and enter an audit reason to change access. Messages & notices creates in-app messages. The customer panel can send a fixed reminder for unread messages to the verified Auth address. Each reservation is logged and consumes the hourly limit even if delivery fails. Acceptance does not guarantee delivery. Configure RESEND_API_KEY, HORIZON_AUTH_FROM_EMAIL and HORIZON_TRANSFER_FROM_EMAIL on the server alongside the existing Supabase configuration. Do not expose service credentials to the browser.

## Regression check

Run tests/workspace-access.mjs from the repository root with Node and @electric-sql/pglite 0.6.3 installed in a disposable environment. It builds an in-memory database with mock Auth claims and no network connections. It checks all 13 rail identifiers, transfer verification and review, duplicate decisions, user-visible statuses and notices, cross-desk denial, view-only restrictions, invalidated verification challenges and reminder throttling.

## Support and access reasons

Apply 202612140002_service.sql after 202612140001_workspace_access.sql. Existing restrictions retain a generic display reason until a new access change. Admin → Customers offers an exact ledger target as well as credit and debit. Every change posts an adjustment with a customer-visible description. The database rejects stale targets, negative balances and changes larger than $1 million.

Customers create tickets under Help & support. The assigned desk replies under Admin → Support. Both sides can close and reopen threads. View-only customers can still read existing conversations. The queue starts with 15 tickets. The conversation pane displays the latest 250 posts. The message center links ticket notices to their conversation. Activity and Messages are paginated. The admin ledger shows the latest 500 records.

Access changes made through the admin panel send the selected public reason to the verified Auth address. Staff notes stay in the audit log. Email failures do not roll back restrictions. Retry the current event from the customer panel. The provider receives a stable idempotency key for that event. Direct SQL or RPC changes do not trigger email.

Rail artwork uses Simple Icons 13.21.0 and Cryptocurrency Icons 0.18.1 (CC0). Generic methods use Lucide symbols. Logos identify methods only and do not imply integrations.
