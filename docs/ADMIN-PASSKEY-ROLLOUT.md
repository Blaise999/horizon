# Administrator passkey rollout — design and release checklist

Status: draft implementation on a non-production branch. Not built or tested against staging; do not merge or deploy yet.

## Scope
Replace emailed login codes for administrators with password plus a WebAuthn assertion, verified on the server. Customer login, signup, recovery, ledger and dashboard behavior are unchanged. Both existing administrator email addresses are already confirmed. Do not disable global email confirmation or customer verification.

## Existing dependency
The live custom access token hook `public.horizon_access_token_hook` grants the authenticated role only after a matching user/session has a verified login challenge. A UI-only change or a blanket admin exception would be incorrect. Keep the restricted role and fail-closed behavior. Never mark a password-only session verified.

## Implementation contract
- Use a reviewed, version-pinned WebAuthn server and browser library, with its lockfile. The native Supabase passkey API is currently experimental and implements a separate first-factor sign-in; it must not be treated as proof that a particular password-authenticated session completed a second factor.
- Branch login on the server after successful password verification and a trusted database role lookup. Issue a short-lived random WebAuthn challenge tied to the exact user, session, origin and relying party ID. For the deployed site use its configured HTTPS origin, not a request-controlled host.
- Store public credentials, counters and challenge records in service-only tables with RLS, no anon/authenticated grants and no client mutation. Verify challenge, origin, RP ID, signature, required user verification, credential ownership, expiry and replay protection. Consume the challenge atomically with verified-session creation and update credential state safely. Never return the refresh token before verification.
- Use a separate admin credential-enrollment path requiring a previously trusted session or in-person owner-approved provisioning. Do not allow a password alone to register or replace the first passkey. An existing verified session can enroll a key without sending a new code. If no trusted session exists, use controlled owner provisioning, not an email or SMS OTP fallback.
- Rotate any admin password previously shared outside a password manager; use strong unique credentials. Register a backup authenticator for recovery. Recovery requires owner identity verification and revocation of lost credentials and affected sessions.
- Update the token hook and admin authorization checks to require a server-recorded passkey verification for admins after cutover; retain email-code checks for customers. Prevent the customer login path, direct Auth password sign-in, refresh, recovery and invite tokens from granting privileged access without the required proof. Audit enrollment, removal and sign-in events. 
- Use the existing branding and routes; show a device verification button and clear cancellation/error states. Android fingerprint or device PIN, Windows Hello and iOS Face ID depend on browser/platform support. Do not collect biometric data.

## Release gates
1. Provision a separate staging Supabase project and Vercel preview with synthetic data, independent secrets and an exact staging origin. Do not expose real customer data in previews.
2. Run dependency install, typecheck, tests and production build. Verify RLS and RPC permissions, existing custom hook behavior, and direct password-only access denial.
3. Test both admin identities using Android and Windows: enroll, login, cancel, wrong device, expired challenge, replay, cross-user challenge, concurrent challenge consumption, stolen password without passkey, refresh and logout. Verify no admin OTP is generated after cutover.
4. Test customer sign-in and registration without changes, including invalid or expired OTPs. Check that a customer cannot enter the admin flow or access admin RPCs.
5. Before production, verify each administrator has an enrolled working key and a tested backup/recovery path. Back up DB, plan session revocation and coordinate the hook/route cutover. Do not turn off the existing protection until the replacement is tested.
6. Deploy tested code and migrations together, verify production logs and device sign-in, and retain a controlled rollback plan.

References:
- https://supabase.com/docs/guides/auth/passkeys
- https://supabase.com/docs/guides/auth/auth-mfa
- https://www.w3.org/TR/webauthn-3/

## Draft implementation
- `src/app/Adminlogin/page.tsx`: dedicated administrator password and device screen; register a device only from an existing verified administrator session.
- `src/app/api/auth/admin-passkey/route.ts`: role and password checks, server-issued WebAuthn challenge, required device user verification, session-bound completion and secure enrollment.
- `supabase/admin-passkey-staging.sql`: additive schema, service-only credentials and enrollment records, atomic completion RPCs, access-token hook and email verification guard. Apply on staging only.
- `src/app/api/auth/login/route.ts` and customer login page: enrolled administrators are routed to the dedicated admin screen before any email is sent. Until first enrollment, the legacy customer OTP path remains available for bootstrap; admins without an existing recent verified session need controlled owner-assisted enrollment. The dedicated admin page never issues OTP.
- SimpleWebAuthn dependencies pinned in package.json. Regenerate the package lock with `npm install --package-lock-only`, install with `npm ci`, then run `npm run typecheck` and `npm run build`. Registry DNS is unavailable in the editing environment, so the lockfile is not updated and no build has been run.
- Set HORIZON_SITE_URL to the exact HTTPS origin on staging. Existing verified administrator sessions must be recent (15 minutes); visit /Adminlogin while signed in and select Register this device. Then sign in with the password and registered device. Enroll a backup while signed in through a fresh passkey session.
- Check stale pre-cutover JWTs and revoke affected legacy sessions at release; previously issued access tokens may persist until expiry. Confirm both administrators have working keys before enforcing the final admin-only cutover.

No credentials, production changes or auth bypasses are included in this branch.
