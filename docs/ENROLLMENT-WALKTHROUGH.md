# Enrollment and authentication polish

The nine-stage `/create-account` wizard (also reached via `/signup`) now integrates the existing Supabase registration server action in local development, using fictional applicant names and a dedicated test inbox. The last screen reviews the scenario answers, accepts a unique test password, and sends only the existing allowlisted profile payload. This creates a real Supabase test identity and initiates the existing application review process, not a real bank account. The old development-only `/create-account/test-registration` route redirects to the wizard. In a production build the wizard remains a non-submitting demonstration, and the registration server action also rejects requests outside development.

## Data boundary

- Supabase Auth receives the test email and password (password handling is delegated to Supabase Auth).
- Existing profile metadata contains the fictional first and last name, selected checking/savings product, sample country, empty phone field and optional test referral code.
- The tax, address, employment, source-of-funds, activity, screening and document checklist scenarios remain in React state only; no real identifiers or uploads are requested. They are not passed to the registration action. Password confirmation is checked by the registration action but is not forwarded to Supabase. No application drafts or passwords are written to local storage.
- Account ownership and application status are handled by the previous database migrations.

## Visual changes

The sign-in, login email-code verification, password recovery and enrollment screens now share navy/indigo typography, rounded panels, consistent branded navigation, accessible field labels, visible focus states, responsive layouts, password visibility controls and busy/error feedback. Existing login and OTP routes are unchanged. Password recovery uses the existing Supabase email reset flow and includes request and completion feedback.

## Local test setup

Use a dedicated non-production Supabase project and test inbox. Configure `.env.local` according to `AUTH-FLOW-UPDATE.md` and run the existing migrations in order. Use `npm run dev` and navigate to `/create-account`. Configure Supabase's test email confirmation and reset redirect URLs, and the custom access-token hook and test email sender as documented in the authentication update. No additional SQL migration is needed for this update.

Before any dependency installation, review `SECURITY-NOTICE.md`. This is a private-review prototype; no deposits, genuine payment settlement or live identity verification are supported. Source-level syntax and CSS parsing checks were performed, but full dependency-aware build, browser and live Supabase checks are outstanding. No remote service was modified.
