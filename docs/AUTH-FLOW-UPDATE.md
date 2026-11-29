# Horizon authentication update

Only authentication, registration and administrator customer creation were changed. Horizon retains its existing Supabase Auth identities, profile IDs, review desks, pending-application workflow, USD checking/savings products and existing passwords. Ridgeford's separate password-hash/session database was not imported. No ledger, transfer, balances, landing pages or other administration functionality was modified.

## Install on a staging Supabase project first

1. Back up your database. For an existing Horizon database, apply **only** `supabase/migrations/202611290004_auth_flow.sql` after the existing four migrations. For a new database, apply the original migrations in filename order, then the new one. Do not rerun old migrations on a configured database.
2. In Supabase Dashboard → Authentication → Hooks, enable the **Custom Access Token** hook and select `public.horizon_access_token_hook`. Do not skip this: login intentionally fails closed if the hook is not returning the expected claims. If you already have a custom access token hook, do not overwrite it blindly; merge the hook logic and validate on staging. This hook is project-wide; use a dedicated Horizon Supabase project, not a shared project with another application.
3. The hook changes the role of unverified JWTs to `horizon_unverified`. This role must **not** be granted to the PostgREST `authenticator` role. Verified sessions receive `authenticated` and `horizon_verified: true`. Use the smoke checks below to ensure your hosted Auth and Data API enforce this behavior. Previously issued access tokens may remain usable until expiry; arrange a cutover and revoke existing sessions as appropriate. Users will need to sign in again.
4. Configure the values in `.env.example` in `.env.local` (or your hosting provider's environment variables):
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`: existing Horizon project values.
   - `SUPABASE_SERVICE_ROLE_KEY`: server only. Never prefix with `NEXT_PUBLIC_` or commit your actual secret.
   - `HORIZON_AUTH_SECRET`: generate a strong random value, e.g. `openssl rand -hex 32`. Use a stable secret across instances; changing it invalidates outstanding challenges.
   - `RESEND_API_KEY`, `HORIZON_AUTH_FROM_EMAIL`: a Resend API key and verified sender address. Both sign-in codes and admin invitation emails use these.
   - `HORIZON_SITE_URL`: the actual application origin, e.g. `https://your-app.example` (replace the example). Use HTTPS in production.
5. In Supabase Auth URL Configuration set your real Site URL and allow exact redirect URLs `/login` and `/dashboard/forgotpassword` on your app's origin. Enable email/password sign-in and email confirmation. Configure Supabase SMTP for confirmation and recovery email. Keep existing email templates compatible with confirmation and recovery links. Set the password minimum to 15 if you want the Auth service to enforce the same password policy as the application.
6. Install dependencies (`npm install`) and run `npm run typecheck`, `npm run build`, and `npm run dev`. No new package dependencies are required.

## How it works

- `/login` (and existing login aliases): password check on server; six-digit email code; ten-minute expiry; five attempts; up to five code requests per user in a 15-minute window. Requesting another code requires re-entering the password. No development bypass or fixed code. A browser receives the Supabase session only after OTP verification.
- `/signup` and `/create-account`: one-page registration with first and last name, email, optional phone, country, USD checking/savings selection and password confirmation. Existing 15-character minimum retained. Native email confirmation retained. New profiles remain pending; no ledger account or balance is issued at signup. After confirmation and verified sign-in, the existing dashboard/onboarding destination is selected using application status.
- `/Admin` → Customers → **Create user**: authorized administrator only; create pending customer with name, email, phone, country and requested product. The existing admin desk owns the new profile; an audit event records creation. Customer receives a secure email invitation and chooses their own password. If email delivery fails after creation, they can use the existing password recovery flow. No admin role, opening balance, payment or bank details are created by this feature.
- `/dashboard/forgotpassword`: also accepts the invitation link, lets the customer set a new password, then signs them out so they complete the OTP login flow.

## Staging verification (required before production)

1. Run the following in Supabase SQL Editor. Expected: `role = horizon_unverified`, `horizon_verified = false`, `authenticator_can_assume = false`, and both `anonymous_can_finish` and `authenticated_can_finish` are false.

```sql
select public.horizon_access_token_hook(jsonb_build_object(
 'user_id', '00000000-0000-0000-0000-000000000001',
 'claims', jsonb_build_object('session_id','00000000-0000-0000-0000-000000000002','role','authenticated')
))->'claims';
select pg_has_role('authenticator','horizon_unverified','MEMBER') as authenticator_can_assume,
 has_function_privilege('anon','public.horizon_finish_login(uuid,text)','EXECUTE') as anonymous_can_finish,
 has_function_privilege('authenticated','public.horizon_finish_login(uuid,text)','EXECUTE') as authenticated_can_finish;
```

2. Confirm a new registration receives confirmation email and creates only a pending profile. Wrong password must not send a code. Correct password must send a real code; invalid or expired code must not establish a session; the correct code must work once only. Check the five-attempt lockout and start-over flow. Verify refresh of the approved session works. Verify direct `signInWithPassword` via the public Supabase API produces a restricted JWT whose Data API calls fail, including profile reads and protected RPCs. An invite/recovery token must likewise be restricted until a subsequent password-plus-OTP login. Do not deploy if these checks fail.
3. Confirm non-admin creation calls return 403, unauthenticated calls 401, and an authorized admin can invite a new customer. Verify the profile is pending and assigned to that admin, duplicate email rejected, the audit event exists, and the invitation recipient can set a password and log in with email code. Confirm another desk cannot access the created profile.
4. Confirm logout, expired session and normal recovery work. The existing dashboard routing must still show pending review until approval. No unrelated features were audited.

## Verification performed for this archive

Syntax transpilation of changed TS/TSX files and registration validation tests were performed locally. Full build and live SQL / Auth / email testing require dependencies, a configured staging Supabase project and Resend; these were unavailable in the editing environment. The migration has not been applied to any database. The custom role hook and complete invite/OTP flow require the staging checks above before production use.
