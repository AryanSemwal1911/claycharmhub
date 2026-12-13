# ClayCharmHub feedback setup

The public feedback form uses Supabase for shared, persistent storage.

## 1. Create the Supabase project
1. Create a project at https://supabase.com/dashboard.
2. Open **SQL Editor**, create a new query, paste the contents of `supabase/database.sql`, and run it.
3. Open **Project Settings → API** (or **Data API**) and copy the Project URL and the publishable/anon key.

## 2. Connect the website
Open `index.html` and replace:
- `YOUR_SUPABASE_PROJECT_URL` with the Supabase Project URL.
- `YOUR_SUPABASE_ANON_KEY` with the publishable/anon key.

The browser key is intended to be public. Never put a Supabase service-role key in HTML or commit one to GitHub.

## 3. Deploy
Commit the updated files and redeploy the site (or wait for the connected hosting provider to deploy automatically).

## Feedback behavior
- Feedback is stored in `public.site_feedback` and shared across visitors.
- The newest 100 entries are displayed with the visitor name and submission date/time.
- The form applies a five-minute cooldown in that browser using localStorage.
- Database validation limits names to 50 characters and messages to 600 characters.

## Important cooldown limitation
The five-minute cooldown in this static HTML version is a browser-side anti-spam measure, not a tamper-proof global rate limit. A visitor can bypass it by clearing browser storage or switching browsers/devices. A strict server-enforced per-visitor limit requires an Edge Function plus a reliable abuse-control strategy (for example CAPTCHA and rate limiting).
