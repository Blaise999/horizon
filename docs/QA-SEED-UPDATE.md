# Ridgeford-style seed preview for Horizon

This addition is deliberately isolated from customer accounting. It is available in the development build under **Admin → QA sandbox → Seed random test transactions** after sign-in with a verified administrator. Each desk has its own browser session. Nothing is saved or shared by this preview. No new SQL migration is needed; the existing `supabase/qa-sandbox.sql` remains unchanged for the separate five fixed QA scenarios.

## Reference behavior

Ridgeford's `src/lib/seed.ts` uses a configurable random generator (up to 2,000 rows), amount and date ranges, checking/savings, sent/received/both, a 78% debit probability for mixed mode, a 25% salary probability among credits, and date sorting. The admin modal defaults to 120 rows, $4–250, and the past year. These controls and ratios are retained. Horizon uses USD, synthetic category descriptions, signed amounts and test-only status. Amounts are generated in integer cents; dates use UTC and cannot be future dates. Equal minimum and maximum values produce a fixed amount.

Unlike Ridgeford's live admin seed endpoint, this preview does not insert posted customer history, send backdated customer notifications, alter balances or run automatically at signup. It uses fictional descriptions rather than real merchant or person identities. The displayed net and notice text are simulations only. There is no export or customer selector. The new UI is gated to development builds; the original QA cases and all existing migrations are unchanged.

## Run

1. Retain the prior authentication/dashboard/dual-desk setup and local environment variables.
2. Install the project's dependencies and start `npm run dev`.
3. Sign in as either administrator, open **Admin → QA sandbox**, configure the preview and generate. The original fixed QA cases still require their separate development SQL script; the new preview does not.

## Verification

Run `node --experimental-strip-types --test tests/qa-seed.test.mjs` with Node 22 or later. The tests exercise direction, count, sorting, amount bounds, date range, mixed ratios and invalid inputs. Full Next build and live database tests are not covered by this preview update.
