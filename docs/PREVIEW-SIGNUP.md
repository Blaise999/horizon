# Portfolio signup

Use a separate test Supabase project with the repository migrations, auth hook, mail and login configuration already applied. Use sample names, dates and phones, a test inbox you control and a unique password. No financial account is opened.

Development allows signup. To enable hosted test registration set HORIZON_PREVIEW_SIGNUP=true in the server environment before building and redeploying. Leave it unset for a browser-only walkthrough. Both the page and server action check the setting.

Supabase Auth handles email and password. Signup metadata includes first_name, last_name, phone and date_of_birth. The existing profile trigger should populate the name and phone in profiles. Settings reads editable names and phone from profiles, and email and sample date of birth from Auth. User metadata may be available in session tokens. Never use it for verified identity or access decisions. Email changes follow the project's Supabase confirmation settings.

## Staging checks

1. Complete the nine steps with test values. Confirm the server action receives only first, last, email, phone, birth and the authentication password. Check the questionnaire and password confirmation are absent.
2. Sign in after confirmation. Check the pending greeting and the existing approval gate. After approval, check the first name in the dashboard in local time.
3. Edit name, phone and birth date in Settings. Reload and sign in again to check persistence. Request an email change and follow the confirmation messages. Confirm the new sign-in email after verification.
4. Check view-only restrictions and sign out. With hosted registration disabled the walkthrough should make no signup request.
