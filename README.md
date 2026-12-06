# ReplyMosaic

ReplyMosaic helps local businesses write review replies in their own tone and in the reviewer's language. The public site and review-reply demo are built with Next.js 15, React 19, TypeScript, Tailwind CSS, Radix UI, and Zod.

## Run locally

1. Install Node.js 22.12 or newer.
2. Copy `.env.example` to `.env.local`.
3. For local development, set `NEXT_PUBLIC_SITE_URL=http://localhost:3000` in `.env.local`. Production uses `https://replymosaic.online`.
4. Install dependencies with `npm install`.
5. Start the development server with `npm run dev`, then open `http://localhost:3000`.

The demo requires `AI_PROVIDER` and the matching `OPENAI_API_KEY` or `ANTHROPIC_API_KEY`. To enforce shared rate limits across server instances, configure both Upstash Redis values. Contact form delivery requires `RESEND_API_KEY`, `EMAIL_FROM`, and `CONTACT_TO`. Sign-in and account settings require `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`; secure account deletion and manager invitations also require `SUPABASE_SERVICE_ROLE_KEY`. The app shows a clear setup message when these services are not configured.

## Configuration and API keys

Start from `.env.example` and put real values in `.env.local` for development or your hosting provider's encrypted environment settings in production. Never commit `.env.local`, put secret keys in a `NEXT_PUBLIC_*` variable, or paste credentials into an issue or chat. `NEXT_PUBLIC_SITE_URL` must be `http://localhost:3000` locally and `https://replymosaic.online` in production.

| Variables | Needed for | Where to get them |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Sign-in, sessions, and app data | Supabase project → Project Settings → API (project URL and publishable/anon key). |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only admin tasks such as account deletion, team invitations, and scheduled jobs | Supabase project → Project Settings → API keys. Treat it as a root credential; server-side only. |
| `AI_PROVIDER`, and either `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` | Public demo and signed-in AI reply generation | Create a server API key in the selected provider dashboard. `AI_PROVIDER` must match the key you configure. Keep the other provider key empty if unused. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Shared rate limits across server instances; required for production API rate limiting | Create a Redis database in Upstash and copy its REST URL and token. |
| `CRON_SECRET` | Scheduled jobs and signed recurring-email unsubscribe links | Generate a private random value. For example, run `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and store the result only in your environment settings. |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_PRO_MONTHLY`, `STRIPE_PRICE_PRO_YEARLY`, `STRIPE_PRICE_MULTI_MONTHLY`, `STRIPE_PRICE_MULTI_YEARLY` | Checkout, billing portal, subscription updates, and billing emails | Create products/prices in Stripe **test mode first**. The webhook signing secret is shown after adding `/api/stripe/webhook` as an endpoint. Price IDs and secret key must come from the same Stripe mode/account. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Invitations, alerts, reports, payment notifications, and contact confirmation | Create an API key in Resend and verify the sending domain before using its address in `EMAIL_FROM`. |
| `CONTACT_TO` | Receiving messages sent through the public contact form | Set this to the monitored ReplyMosaic support inbox. It is not a provider API key. |
| `GOOGLE_BUSINESS_ENABLED`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_TOKEN_ENCRYPTION_KEY` | Optional Google Business Profile OAuth and publishing module | Keep the flag `false` until Google approves API access. OAuth client credentials come from Google Cloud; create a 32-byte random encryption key with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. |
| `NEXT_PUBLIC_SITE_URL` | Canonical links, metadata, callback links, and email links | Use the local URL in development and the HTTPS production domain in production. |
| `NEXT_PUBLIC_ANALYTICS_SCRIPT_URL` | Optional analytics, loaded only after visitor consent | Use the script URL from your chosen analytics provider, or leave empty. |
| `NEXT_PUBLIC_GTM_ID` | Optional Google Tag Manager container override; the app defaults to `GTM-NF3WVQ8J` | The supplied container works without adding another variable. If you replace it, copy the `GTM-...` ID from Tag Manager and set it in Vercel. Add a GA4 Google tag in the Tag Manager workspace and publish that workspace. The container is loaded only after a visitor accepts optional analytics. |

`RLS_TEST_USER_A_*`, `RLS_TEST_USER_B_*`, and `E2E_*` values are optional and only for dedicated test accounts/inboxes; do not use customer accounts. The `E2E_RUN_*` and `E2E_ALLOW_ACCOUNT_DELETE` flags default to `false`. Test-only values are not needed to deploy the application.

The marketing pages can run with only `NEXT_PUBLIC_SITE_URL`. To use the authenticated workspace, configure the Supabase URL, anon key, and server-only service role key. Add one AI key for reply generation, both Upstash values for production rate limits, and `CRON_SECRET` for scheduled routes. Configure Stripe and Resend only when you enable billing or email features. Keep Google disabled until official API access is approved. Never put a secret in client-side code.

## Supabase setup

1. Create a Supabase project and copy its project URL, anon key, and service role key into `.env.local`. Keep the service role key server-only.
2. Apply the SQL files in `supabase/migrations` to the project. The migration creates the account tables, signup triggers, and row-level security policies.
3. In Supabase Auth, enable email/password and Google providers, configure the site URL, and add `http://localhost:3000/auth/callback` to the allowed redirect URLs. Configure your production callback URL before deployment.
4. Configure `RESEND_API_KEY` and `EMAIL_FROM` before sending team invitations.

The optional `npm run test:rls` test requires two confirmed, dedicated Supabase users. Set `RLS_TEST_USER_A_EMAIL`, `RLS_TEST_USER_A_PASSWORD`, `RLS_TEST_USER_B_EMAIL`, and `RLS_TEST_USER_B_PASSWORD` in `.env.local`; it creates and removes a temporary business while verifying that User B cannot access User A’s row.

Run `npm run lint`, `npm run typecheck`, and `npm run build` before deployment. `npm run icons` creates the installable app icons from `public/icons/replymosaic.svg`.

## Billing and scheduled email

1. Add Stripe test-mode or live-mode keys and the matching Pro monthly/yearly and Multi monthly Price IDs to `.env.local`.
2. Register `https://replymosaic.online/api/stripe/webhook` in Stripe for checkout completion, subscription created/updated/deleted, and invoice payment succeeded/failed events. Put its signing secret in `STRIPE_WEBHOOK_SECRET`; the endpoint verifies Stripe's signature against the unmodified request body.
3. Configure the Stripe Customer Portal to let customers update payment details, change Pro quantity, and cancel at the end of the billing period. Pro quantity controls the number of subscribed locations; Multi includes up to five.
4. Configure `RESEND_API_KEY` and a verified-domain `EMAIL_FROM`. Set `CONTACT_TO` for contact-form messages. Recurring email unsubscribe links are signed using `CRON_SECRET`.
5. Add the same `CRON_SECRET` in Vercel. The daily urgent-alerts and monthly-report jobs, plus the weekly unanswered-review reminder, are scheduled in `vercel.json`. Configure Upstash Redis for shared production rate limits.

The Phase Five migration adds plan-aware location enforcement and idempotent Stripe event/reminder records. Apply all SQL migrations before enabling checkout, scheduled jobs, or location creation.

## Browser and integration tests

Run unit tests with `npm test` and browser tests with `npm run test:e2e`. Public-page, accessibility, responsive, route, security-header, sitemap, and robots checks run without third-party credentials. Full account workflows are opt-in because they create real Supabase records and can send email or initiate paid checkout:

- Set `E2E_SIGNUP_EMAIL` and `E2E_SIGNUP_PASSWORD` to a dedicated signup-test inbox and password to test registration and its verification handoff.
- Set `E2E_WORKFLOW_EMAIL` and `E2E_WORKFLOW_PASSWORD` to a fresh, confirmed Free-plan account whose email is a controlled test inbox. Set `E2E_RUN_FULL_WORKFLOW=true` to exercise onboarding, paste and CSV import, rating-only review import, reply generation/editing/posting, and insights. Configure a test AI provider and apply all migrations first.
- Set `E2E_RUN_URGENT_ALERTS=true` and `CRON_SECRET` to invoke the urgent-alert job for that account. The recipient address must be a controlled inbox; the test asserts the job reports delivery, and the actual inbox should be checked in the email provider.
- Set `E2E_RUN_STRIPE_CHECKOUT=true` to verify the authenticated Pro checkout opens Stripe Checkout. Use Stripe test-mode keys and prices only; completing payment and validating the webhook lifecycle are separate release checks.
- Account deletion uses a separate disposable account. Set `E2E_DELETE_TEST_EMAIL`, `E2E_DELETE_TEST_PASSWORD`, and `E2E_ALLOW_ACCOUNT_DELETE=true` only when you intend to permanently delete that account.

Do not use production accounts, inboxes, Stripe keys, or customer data in these tests. The RLS integration test has its own dedicated two-user credentials described above.

## Deploy

1. **Create Supabase and apply the database migrations.** Create a production project, copy its project URL, anon key, and service-role key into Vercel, then install the Supabase CLI and run `supabase link --project-ref <PROJECT_REF>` followed by `supabase db push` from this repository. The CLI applies files in timestamp order. Check that the migration history includes the initial schema, reply workflow, Phase Four, and Phase Five migrations before accepting sign-ups. Never expose the service-role key to the browser.
2. **Configure Google login.** In Supabase Authentication, enable the Google provider and enter the OAuth client ID and secret from Google Cloud. Add `https://<PROJECT_REF>.supabase.co/auth/v1/callback` to the OAuth client’s authorized redirect URIs, and add `https://replymosaic.online/auth/callback` to the Supabase redirect allow list. Test sign-in and sign-out on the deployed domain.
3. **Create Stripe products and prices.** In Stripe, create the ReplyMosaic Pro product with a $19 monthly recurring price and a $190 yearly recurring price per subscribed location. Create the Multi product with a $49 monthly recurring price for up to five locations. Copy each Price ID into its matching `STRIPE_PRICE_*` Vercel variable. Use test-mode keys for Preview first; switch to live-mode keys only after a test checkout and webhook lifecycle pass.
4. **Register the Stripe webhook.** Add `https://replymosaic.online/api/stripe/webhook` in Stripe Workbench or Developers → Webhooks. Subscribe to `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_succeeded`, and `invoice.payment_failed`. Put the endpoint’s signing secret in `STRIPE_WEBHOOK_SECRET`. Enable Customer Portal features for payment updates, Pro quantity changes, and end-of-period cancellation.
5. **Verify the Resend sending domain.** Add the domain in Resend and publish the exact SPF, DKIM, and DMARC DNS records Resend provides. Wait for verification, set `RESEND_API_KEY` and a matching `EMAIL_FROM`, then send and receive a test contact confirmation and manager invitation. Do not send recurring mail from an unverified domain.
6. **Set Vercel environment variables.** Import every production variable documented in `.env.example`; use the correct Supabase, Stripe, Resend, AI-provider, Upstash, and Google values for the target environment. Set `NEXT_PUBLIC_SITE_URL` to the canonical HTTPS domain. Configure `CRON_SECRET` and both Upstash REST values before enabling scheduled jobs or public generation. Keep `GOOGLE_BUSINESS_ENABLED=false` until Google approves the Business Profile API application and the official OAuth setup has been tested. Add secrets separately to Preview and Production rather than copying development credentials.
7. **Add the custom domain.** Add the domain to the Vercel project, update DNS with the records Vercel supplies, and wait for the HTTPS certificate. Confirm the apex and `www` host resolve to one canonical URL and that `NEXT_PUBLIC_SITE_URL` matches it.
8. **Submit the sitemap.** Open `https://replymosaic.online/robots.txt` and `https://replymosaic.online/sitemap.xml`, confirm the sitemap contains the tool pages, five industry pages, and all blog articles, then submit that sitemap in Google Search Console.
9. **Complete the pre-launch checklist.**
   - Review the privacy, terms, cookie, and refund drafts with qualified counsel; replace the draft notices only after approval.
   - Apply and verify every migration, signup trigger, RLS policy, and plan limit. Run `npm run test:rls` with two dedicated users.
   - Test email/password signup, email verification, Google login, password reset, account export, and deletion on a non-production account.
   - Complete Stripe test checkouts, verify subscription updates and cancellation at period end, and inspect webhook delivery and idempotency.
   - Invoke each cron route with and without `Authorization: Bearer <CRON_SECRET>`; verify an urgent alert, monthly report, and weekly reminder in a controlled inbox.
   - Keep Google integration disabled until access is approved. Verify that paste and CSV imports still work without it.
   - Run lint, typecheck, unit tests, Playwright tests, and a production build. Check security headers, consent-gated analytics, mobile layouts, keyboard use, axe results, and Lighthouse scores on the home, industry, and inbox pages.
   - Confirm all environment variables are present, no test customer data remains, the sender domain is verified, and the sitemap and canonical URLs use HTTPS.

## Product notes

- Google Business Profile access is not connected while `GOOGLE_BUSINESS_ENABLED=false`. No Google pages are scraped.
- Before enabling Google Business Profile features, apply for and receive access to the official Google Business Profile APIs. Add the OAuth client ID and secret, and a 32-byte hex `GOOGLE_TOKEN_ENCRYPTION_KEY` to the server environment. The integration uses only Google's official APIs and does not scrape Google pages.
- Demo replies are examples only and are never posted. Owners must review replies before use.
- Legal pages are drafts and need review by qualified counsel before launch.
