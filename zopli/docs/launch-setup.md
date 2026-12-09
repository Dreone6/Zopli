# Zopli launch setup

What has to be set outside the code for the luxury lane, the daily email, the Sovrn backstop and analytics to work. Secrets go into Vercel as **Sensitive** environment variables (Project → Settings → Environment Variables), never into chat or the repository.

## Vercel environment variables

| Variable | Used by | Where to get it |
|---|---|---|
| `SUPABASE_SERVICE_ROLE_KEY` | daily email, engine staging | Supabase → Project Settings → API Keys → `service_role` (Sensitive) |
| `RESEND_API_KEY` | daily email | resend.com → API Keys (Sensitive) |
| `EMAIL_FROM` | daily email | A sender on a domain verified in Resend, e.g. `Zopli <drops@zopli.io>` |
| `MAILING_ADDRESS` | daily email footer | A real postal address or PO box. US law (CAN-SPAM) requires one in every marketing email; the job will not send without it |
| `CRON_SECRET` | daily email | Any long random string. Vercel Cron sends it automatically |
| `SOVRN_API_KEY` | `/go` links for drops on network `sovrn` | Sovrn Platform → Sites → the key icon for zopli.io (the public Commerce API key) |
| `SITE_URL` | email links, one-click unsubscribe | Set to `https://www.zopli.io`, because zopli.io redirects to www |

## Resend (email sending)

1. Create a Resend account and add the domain `zopli.io`.
2. Add the DNS records Resend shows (SPF, DKIM, and the return-path record) where zopli.io's DNS is managed, then verify.
3. Create an API key and set `RESEND_API_KEY` and `EMAIL_FROM` in Vercel.

## Supabase Auth (email confirmation)

Signups are confirmed through a Supabase Auth email link. Only confirmed addresses get the daily email and count toward the 500-subscriber milestone.

1. Authentication → URL Configuration: set **Site URL** to `https://www.zopli.io` and add both `https://www.zopli.io/**` and `https://zopli.io/**` to **Redirect URLs**. zopli.io redirects to www, and signup sends people back to the address they signed up on.
2. Authentication → Emails → SMTP Settings: turn on custom SMTP with Resend (host `smtp.resend.com`, port 465, user `resend`, password = a Resend API key, sender `Zopli <hello@zopli.io>`). Supabase's built-in sender only allows a few emails per hour.
3. Authentication → Emails → Templates → Magic Link: change the subject to "Confirm your Zopli daily drop" and the body to a short line with the `{{ .ConfirmationURL }}` button, so new subscribers know what the email is.

## Vercel project

- Plan: the Hobby plan is for non-commercial use only. Move the team to Pro before affiliate revenue flows.
- Analytics tab: enable Web Analytics. The site already loads the script.
- Cron: `vercel.json` runs `/api/cron/daily-email` at 12:00 UTC (7 AM Eastern in winter, 8 AM in summer). On Hobby, Vercel may run it any time within that hour.

## Daily email behavior

- Sends only when a drop is published for today (New York date).
- Each date is claimed in `public.email_sends` before sending, so a retry never double-sends. If a send fails partway, the row shows `failed`; delete that row in Supabase to allow a retry.
- The email links to zopli.io only, never to a retailer or Amazon.

## Adding a drop by hand

Sign in at zopli.io/admin, open **Add a product by hand**, and fill in the form. The database checks it against the same rules as engine picks, computes the discount itself, and adds it to the queue for the date you choose. Approve it from the same page.

## Price strategy and the weekly Showpiece

Set in `engine/config.yaml` under `price_strategy`:

- Founder rule: any drop priced over $1,000, on any day, must be at least 50% off (`big_ticket_over_usd` in `quality_gate`).
- Everyday drops favor the $150 to $1,000 sweet spot. A pick outside it loses 10 points but can still win if it is clearly the best deal. Anything over $2,000 is held for the Showpiece.
- Friday is the Showpiece: a serious deal, not just an expensive item. It must be worth $1,000 or more at full price (typical price, or retail when new for pre-owned) and be at least 50% off; today's price can be up to $25,000. If nothing qualifies, the day falls back to an everyday pick.
- The pipeline builds tomorrow's shortlist by default (`--drop-date` to change it) and works out the slot from the weekday. `stage_candidates.py` stages it for that same date.
- The admin form picks the drop type from the date and warns when a price falls outside the slot. The site and the daily email label Showpiece drops.

To move the Showpiece to another day, change `weekday` in the config and the matching `PRICE_STRATEGY` values in `web/src/components/ManualDropForm.jsx`, plus the Friday line on the homepage.
