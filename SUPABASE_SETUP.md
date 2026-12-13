# ClayCharmHub feedback setup

The feedback feature uses Supabase for shared storage and a server-side Edge Function for the five-minute cooldown.

## 1. Create a Supabase project
1. Create a project at https://supabase.com/dashboard.
2. Open **SQL Editor**, create a new query, paste the complete contents of `supabase/database.sql`, and run it.
3. Open **Project Settings → API** (or **Data API**) and copy the **Project URL** and **publishable/anon key**.

## 2. Connect the website
Open `index.html` and replace:
- `YOUR_SUPABASE_PROJECT_URL` with your Supabase Project URL.
- `YOUR_SUPABASE_ANON_KEY` with your publishable/anon key.

The publishable/anon key is designed to be used in a browser. **Never put the service-role key in HTML or commit it to GitHub.**

## 3. Deploy the Edge Function
The function is in `supabase/functions/submit-feedback/index.ts`.

Install the Supabase CLI, sign in, link this repository to your Supabase project, then run these commands from the repository root:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
supabase functions deploy submit-feedback --no-verify-jwt
```

Find the project ref in the Supabase project URL: it is the subdomain before `.supabase.co`.
Find the service-role key under **Project Settings → API Keys** (sometimes shown under legacy API keys). Keep it private; only add it as a Supabase secret.

The included `supabase/config.toml` also configures this function as a public endpoint. The function uses Supabase's server environment for `SUPABASE_URL`.

## 4. Deploy the website
Push the updated `index.html` to your hosting provider or wait for the connected GitHub deployment to finish.

## What is implemented
- Feedback is saved in `public.site_feedback` and shared across all visitors.
- The newest 100 feedback entries appear with the visitor name and local date/time.
- A five-minute cooldown is enforced in PostgreSQL per client IP hash, so clearing browser storage does not bypass the normal limit.
- The raw IP address is not stored; only a SHA-256 hash is stored in the private rate-limit table.
- A hidden honeypot field filters basic automated form submissions.
- Database validation enforces a 1–50 character name and a 1–600 character message.
- Public visitors can read feedback but cannot insert, edit, or delete rows directly.

## Note
IP-based limits are a practical baseline, not perfect identity verification. Visitors sharing the same public network may share the same cooldown. For stronger abuse protection, add CAPTCHA (such as Cloudflare Turnstile) and monitoring.
