# Horizon — two isolated admin desks

This update follows Ridgeford's final desk-isolation migration (0016), not its earlier root-admin global-access description. Horizon remains an internal request/ledger application, not a payment or cryptocurrency settlement provider.

## Install on staging first

1. Back up the database. Apply migrations through `202611290005_dashboard_engine.sql` and configure the existing custom Auth access-token hook and Resend OTP flow (see `AUTH-FLOW-UPDATE.md`).
2. In the **dedicated Horizon Supabase project**, open Authentication → Users. Create two email/password identities with confirmed email addresses: `obs@horizonadmin.com` and `blaise@horizonadmin.com`. Confirm that you control both mailboxes and that the two users have the matching `public.profiles` rows. Use separate strong passwords entered directly in Supabase; no passwords are embedded in this archive, SQL, scripts or browser bundles. The original requested passwords are short and have been shared in chat; rotate them rather than lowering the existing 15-character policy. If using the requested passwords on a disposable test project, they must be set manually and allowed by its Auth policy. Never use them for production. Existing identities must be checked before promotion; do not promote accounts you don't control.
3. Run `supabase/migrations/202611290006_two_admin_desks.sql` in the SQL editor. It aborts if either confirmed identity is missing, if a new admin identity is an active customer, or if there is a third admin or an existing assignment to another desk. Resolve those cases explicitly with the database owner; the migration does not silently delete, demote, or reassign other desks. The migration promotes the two designated UUIDs, preserves assignments to them, and assigns only previously unassigned customers to Obs. Keep signup paused until code and database migrations are both installed. The SQL migration is not a password reset or an Auth account creation script.
4. Deploy this source after installing the migration. `/Adminlogin` continues to use the existing password + emailed six-digit code sign-in. Both identities must receive the OTP; no fixed bypass is provided. `/Admin` shows the signed-in desk email and its assigned data. Use a separate browser session for each admin during testing.

## Routing

- No referral or an unknown referral: Obs.
- `OBS-DESK`: Obs.
- `BLAISE-DESK`: Blaise. Case insensitive and surrounding whitespace ignored. Referral codes are public routing labels, not passwords or administrative permissions. Existing assignments remain unchanged. Customers cannot alter their desk after creation.
- Customers created under Admin → Customers → Create user: assigned to the creator, using a short-lived backend-generated one-time ticket consumed by the database when the Auth profile is created. The invite is emailed and the customer's application remains pending. The old separate assignment RPC is removed. Expired unused tickets may be deleted in the SQL editor: `delete from public.horizon_desk_invite_tickets where expires_at < now();`

Both desks have the same existing admin capabilities only for their own customers. The existing RLS policies and RPCs for applications, accounts, transfers (including crypto requests), transaction ledger, balance adjustments, notices and audit logs are scoped to the desk. No global/root override is provided. QA fixtures are separately owner-scoped. No new balance, transaction, settlement or crypto functionality is added. Referral labels are fixed in this migration; a referral-code management screen is not included.

## Verification before use

Run these read-only checks in the SQL editor after applying the migration:

```sql
select d.desk,p.email,p.role,d.referral_code,
 (select count(*) from public.profiles c where c.role='user' and c.admin_owner_id=d.admin_id) as customers
from horizon_private.admin_desks d join public.profiles p on p.id=d.admin_id;
select count(*) as unassigned_customers from public.profiles where role='user' and admin_owner_id is null;
select count(*) as admins from public.profiles where role='admin';
select has_table_privilege('authenticated','public.horizon_desk_invite_tickets','INSERT') as customer_can_issue_invite,
 has_table_privilege('anon','public.horizon_desk_invite_tickets','SELECT') as anon_can_read_invites,
 has_column_privilege('authenticated','public.profiles','admin_owner_id','UPDATE') as customer_can_change_owner;
```

Expected: two desks, zero unassigned customers, two admins, all three privilege checks false. Confirm both admins can log in with OTP. Sign up synthetic customers with no code, an invalid code and a mixed-case Blaise code. Invite a synthetic customer from each desk, and confirm invitations and audit entries. Sign in with each admin and verify only its own profiles, accounts, applications, transactions, transfer and crypto requests, notices, and audit events are visible. With known IDs, call each scoped review/adjustment/notice RPC against the opposite desk: all must fail with no mutation. Test broadcast notices reach only that desk. Test invalid ticket signup fails and cannot elevate privileges. Test normal customer access and the existing 13-rail request workflow on synthetic data. Review Supabase security advisors. Do not deploy if any isolation test fails.

## Verification performed locally

Changed TypeScript/TSX files were syntax-transpiled, referral registration validation was tested, and SQL/policy connections were statically reviewed against the existing migrations. No live database migration, Auth provisioning, full dependency build or email delivery was performed. Actual cross-desk RLS behavior and invite-trigger behavior require staging tests.
