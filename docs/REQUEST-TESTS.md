# Testing the portfolio ledger
Use a dedicated test Supabase project with synthetic users and the existing two admin desks, login hook and test mail configuration. Apply migrations in order through `202612140003_request_links.sql` before deploying this branch. The new migration adds links to transfer notifications and paired internal credits. It does not create any balances or issue payments.

## Automated checks

- With Node 24, run `node --test tests/transfer-routes.test.cjs`. The request handler uses test doubles for Supabase, the session and mail delivery.
- In the isolated project run `supabase/tests/request_lifecycle.sql` as the database owner. It runs in a transaction and rolls back a temporary customer and all test records. If an assertion fails in an interactive session, roll back before retrying. This covers the database functions after code verification. It does not exercise real sessions, email or browser access policies.

## Staging walkthrough

1. Sign in as the assigned reviewer and approve a test profile. From Customers, enable the second simulated ledger and post a small test adjustment. Check the other reviewer cannot see the customer.
2. As the customer, choose a source and a label, review the request and use the code delivered to the test inbox. Check a mistyped code, cooldown and successful verification. A pending entry should leave balances unchanged.
3. Open the assigned reviewer's alert. Reject one request and approve another. Check the customer's message center, request status and activity. A between-ledger approval creates one posted debit and one matching credit. A rejected request leaves both balances unchanged.
4. Repeat with BTC on Bitcoin, ETH on Ethereum and USDC on Ethereum. Check the asset, network and USD amount across review and history. No external wallet or payment network is connected.
5. Open a support ticket from Help & support. Verify that only the assigned reviewer sees it, can open it via the alert and reply. Verify the customer sees the reply, can mark the alert read, and can close and reopen the conversation. Check another customer and the other admin cannot read the posts.
