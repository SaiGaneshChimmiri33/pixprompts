# PixPrompts account sign-in setup

The account pages use Supabase Auth. Public prompt browsing and copying remain available without an account. Never put a Supabase service-role key in the website or GitHub.

## 1. Create a dedicated Supabase project

Use a project dedicated to PixPrompts (do not reuse credentials from an unrelated app). In Supabase, open Project Settings → API and copy the Project URL and Publishable key (or legacy anon public key). These two values are public client configuration. The service-role key is private and must never be used here.

## 2. Add Cloudflare Worker variables

In Cloudflare → Workers & Pages → pixprompts → Settings → Variables and Secrets, add:
- PIXPROMPTS_SUPABASE_URL — the Project URL
- PIXPROMPTS_SUPABASE_ANON_KEY — the publishable/anon public key

The Worker exposes these values only through the read-only /api/auth-config response. Never add the service-role key.

## 3. Enable providers in Supabase

In Authentication → URL Configuration:
- Site URL: https://pixprompts.com
- Add redirect URLs: https://pixprompts.com/account, https://pixprompts.com/account.html, https://pixprompts.com/reset-password, and https://pixprompts.com/reset-password.html

In Authentication → Providers → Google, enable Google and enter the OAuth Client ID and Client Secret from a Google Cloud OAuth web application. Add the Supabase callback URL shown on that provider page to the Google OAuth client's authorized redirect URIs. Add https://pixprompts.com to the authorized JavaScript origins.

For email/password, enable the Email provider and configure SMTP/custom email delivery before public launch so confirmation and password-reset messages are reliably delivered. Keep email confirmation enabled.

## 4. Test before announcing accounts

Test email signup and confirmation, email/password login and logout, Google sign-in, password reset, and the signed-out redirect from /account to /login.

The account area currently shows the signed-in profile. Favourites continue to work as before in the browser; cross-device cloud syncing is a separate next step and requires a user-owned table with Row Level Security.

## Privacy and security notes

- Public pages and prompt copying do not require sign-in.
- Account pages are marked noindex.
- Only the Supabase public publishable/anon key belongs in client configuration. Never expose service-role keys.
- Review Supabase Auth rate limits, email templates, and privacy policy wording before public launch.
