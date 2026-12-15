# Horizon Finance US — landing page editorial redesign

This is a **landing-only source overlay** for the supplied `horizon-main(2).zip` Next.js project. It contains a new route, client component, scoped stylesheet, and six existing visual assets copied into a separate folder. It does not contain or modify the banking application, registration, database, admin, or payment logic. Nothing was pushed or deployed.

## Apply locally to an independently reviewed project

Copy `src/app/page.tsx`, `src/app/horizon-editorial.tsx`, `src/app/horizon-home.css`, and `public/horizon-editorial/` to the corresponding project paths. The route uses the existing `HorizonIdentity` and `ThemeSwitch` components, and `lucide-react`.

Do not execute the original archive's startup or build scripts without an independent security review. The original archive contains `docs/SECURITY-NOTICE.md`, which documents suspicious executable code in prior archives. This overlay does not distribute those scripts. If previously executed, review access logs and rotate exposed credentials as appropriate. Keep any experimental banking workflows private and use synthetic data only.

## Scope

20 main sections, responsive layout, theme-aware styling, restrained motion and reduced-motion support, interactive personal-finance topic selector, news library subject filter, accessible mobile navigation and FAQ. Twelve dated editorial entries link to primary public sources (BEA, BLS, Federal Reserve, USTR, Treasury, IMF). The market reference section links to official datasets instead of showing fabricated or live prices. Content is a snapshot dated November 29, 2026, not an automatically updating feed. BLS's rolling release URL can change with subsequent publications.

Images are reused from the supplied archive; their original rights and authenticity could not be independently verified. Confirm licensing before public use. No imagery is represented as Horizon offices, staff, or customers.

The public page accurately describes the development-stage project; it does not claim banking authorization or deposit insurance or link to live customer enrollment. No production financial service claims or customer data collection are included.

## Verification

TypeScript/TSX syntax transpilation passed for the two new route files. Section count, local asset presence and anchor targets checked. Full Next.js compilation and browser QA were not performed: dependencies were not available and the supplied archive's build scripts require security review. This patch is not a production-readiness certification.

## Institutional copy revision

Removed classroom-style phrasing and repetitive development terminology from the landing route, retaining clear service-availability and regulatory disclosures. No backend changes or deployment.
