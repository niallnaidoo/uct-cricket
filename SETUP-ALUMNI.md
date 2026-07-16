# Alumni Register — Setup Guide

The site is static (GitHub Pages). The alumni register uses **Supabase** for the database, photo storage and admin login. Free tier is plenty.

Total setup time: **~15 minutes**. You only do this once.

---

## Try it first — demo mode (no setup, no account)

Add **`?demo=1`** to any alumni page and the whole system runs locally in your browser, with no Supabase at all. Data is stored in that browser only and never leaves it.

| Page | Demo URL |
| --- | --- |
| Register form | `alumni-register.html?demo=1` |
| Admin dashboard | `admin.html?demo=1` — sign in with **any email + any password (4+ chars)** |
| Alumni page | `alumni.html?demo=1` |

**A 2-minute review of the whole pipeline:**

1. Open `alumni-register.html?demo=1`, fill it in, submit.
2. Open `alumni.html?demo=1` — **nothing there.** Correct: it's awaiting approval.
3. Open `admin.html?demo=1`, sign in → your submission is sitting in **Pending**.
4. Click **Approve**.
5. Open `alumni.html?demo=1` — **it's now live on the page.**

A purple **Demo mode** banner shows on every page so it's never mistaken for real data. **Reset demo data** in the admin bar clears it.

Demo mode runs the *same UI and same logic* as production — only the storage differs (`data-layer.js` swaps the backend). So if it behaves correctly in demo, it'll behave correctly on Supabase.

---

## How it works

```
Alumnus fills in                Supabase                    You review
alumni-register.html   ──────►  • alumni table    ◄──────   admin.html
(public, anyone)                • photo storage             (login required)
                                       │
                                       ▼
                                alumni_public view
                                (approved + consented only)
                                       │
                                       ▼
                                alumni.html directory
                                (public)
```

**The approval gate — two conditions, both required.** A profile only appears publicly when it is:

1. **`status = 'approved'`** — you clicked Approve, *and*
2. **`publish_consent = true`** — the alumnus ticked "happy to appear on the public page"

If someone opts into the newsletter but *not* publication, approving them keeps them off the site while still keeping them on your mailing list. The admin card shows an amber warning for exactly this case, so you're never surprised.

**Security model:**
- The public can **only INSERT** a profile, and only as `pending` — nobody can self-approve.
- The public **cannot read** the `alumni` table at all (it holds emails + student numbers).
- The public alumni page reads a separate **`alumni_public` view** that exposes only approved, consented, non-PII fields.
- Only **you** (a logged-in Supabase user) can read the full submissions.

---

## Step 1 — Create the Supabase project

1. Go to [supabase.com](https://supabase.com) → sign up (free) → **New project**.
2. Name it `uct-cricket`, pick a region (**EU West / London** is closest to SA with a good free tier), set a database password (save it somewhere).
3. Wait ~2 minutes for it to provision.

## Step 2 — Create the database

1. In your project → **SQL Editor** → **New query**.
2. Open `supabase/schema.sql` from this repo, copy the **whole file**, paste it in.
3. Click **Run**. You should see "Success. No rows returned".

This creates the `alumni` table, all the security rules, the public view, and the `alumni-photos` storage bucket.

## Step 3 — Create your admin login

1. Go to **Authentication** → **Users** → **Add user** → **Create new user**.
2. Enter your email + a strong password. Tick **Auto Confirm User**.
3. **Important:** go to **Authentication** → **Sign In / Providers** → **Email** and turn **OFF** "Enable sign ups".
   This means nobody else can create an account and read submissions. (Create any additional committee logins here first, before switching it off.)

## Step 4 — Connect the website

1. Go to **Project Settings** → **Data API**.
2. Copy the **Project URL** and the **anon / public** key.
3. Open `supabase-config.js` in this repo and paste them in:

```js
export const SUPABASE_URL = 'https://abcdefgh.supabase.co';
export const SUPABASE_ANON_KEY = 'eyJhbGciOi...';
```

> ✅ These two values are **safe to commit publicly** — the anon key is designed to be public and is protected by the security rules from Step 2.
>
> ❌ **Never** put the `service_role` key here. It bypasses all security.

4. Commit and push. GitHub Pages redeploys automatically.

## Step 5 — Test it

1. Open `alumni-register.html`, fill it in, upload a photo, submit.
2. Open `admin.html`, log in with your Step 3 details — you should see the submission.
3. Click **Approve** → it appears on `alumni.html`.

---

## Using the admin dashboard

Your admin URL is:

```
https://niallnaidoo.github.io/uct-cricket/admin.html
```

It's **not linked anywhere on the site** and is marked `noindex` so search engines skip it. It's protected by a real login — the data is locked server-side, not just hidden.

| What | How |
| --- | --- |
| **Review** | Filter by Pending / Approved / Rejected / All |
| **Search** | Name, email, season, degree, team… |
| **Photos** | Click any photo to view it full size |
| **Approve** | Publishes to the alumni page (if they gave publish consent) |
| **Reject** | Hides it, keeps the record |
| **Delete** | Permanently removes the submission |
| **Export CSV** | Downloads the current view — open in Excel, use for the newsletter mailing list |

**Newsletter list:** filter to **All**, click **Export CSV**, then filter the `newsletter_consent` column to `true` in Excel.

> Want the admin on a totally separate URL from the club site? Put `admin.html`, `admin.js`, `supabase-config.js` and `style.css` in their own private repo and deploy that to its own Pages site. It talks to the same Supabase project.

---

## Photos

- Uploads are **automatically resized in the browser** to max 1600px and compressed to JPEG before upload — a 12MB phone photo becomes ~300KB. Alumni can upload straight from their phone.
- Limits: **1 profile photo**, **up to 10 season photos**, 25MB per source file.
- Free tier gives **1GB storage** — at ~300KB/photo that's roughly **3,000 photos**.

## Free tier limits

| | Free tier | Realistic use |
| --- | --- | --- |
| Database | 500MB | Thousands of alumni |
| Storage | 1GB | ~3,000 compressed photos |
| Bandwidth | 5GB/mo | Fine for a club site |

⚠️ Supabase pauses free projects after **7 days of no activity**. Just open the dashboard to wake it, or set up a free [cron-job.org](https://cron-job.org) ping to the site weekly.

---

## Troubleshooting

**"The register isn't connected yet"** → `supabase-config.js` still has placeholders. Redo Step 4.

**"new row violates row-level security policy"** → the SQL from Step 2 didn't run fully. Re-run `supabase/schema.sql`.

**Login fails** → the user doesn't exist yet (Step 3), or sign-ups were disabled before you created it. Add the user from the dashboard.

**Photos don't display** → check **Storage** → the `alumni-photos` bucket exists and is marked **Public**.

**Alumni page is empty** → profiles must be both **approved** *and* have **publish consent** ticked. Check the admin dashboard — cards without consent show a warning.
