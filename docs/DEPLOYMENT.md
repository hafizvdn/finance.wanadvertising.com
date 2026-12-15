# Deployment guide

How to put the app online for the first time, update it later, and recover it if something goes wrong.
Everything here uses **free plans**: Cloudflare Workers Free + R2, Supabase Free.

- Database tables and rules: [DATABASE.md](DATABASE.md)
- Why the app works the way it does: [PLAN.md](PLAN.md)

Commands are for PowerShell on Windows, run from the project folder.

## What runs where

| Piece | Service | Free-plan limit that matters |
|---|---|---|
| Web app (Next.js via OpenNext) | Cloudflare Worker `wan-finance` | 100,000 requests/day; **10 ms CPU per request**; Worker size 3 MiB (compressed) |
| Receipts, MC files, avatars, nightly backups | Cloudflare R2 bucket `wan-finance-receipts` (private) | 10 GB storage |
| Nightly backup job (2am Malaysia) | Cron trigger on the same Worker | Same 10 ms CPU limit |
| Database | Supabase Postgres, region Singapore | 500 MB; **project pauses after 7 days with no activity** |
| Domain | `hr.wanadvertising.com` on Cloudflare | none |

About 20 staff use far less than these limits. The two to watch are the **10 ms CPU** limit (see [Checks after deploy](#checks-after-deploy))
and the **Supabase pause** (the nightly backup touches the database every day, which counts as activity).

## Before you start

- [ ] Every stage is finished and committed: `git status` shows nothing.
- [ ] `npm test`, `npx tsc --noEmit` and `npx eslint .` pass.
- [ ] You have the Cloudflare account that owns `wanadvertising.com`, with R2 turned on (dashboard → R2 → enable; free, but it asks for a card).
- [ ] You have a Supabase account.
- [ ] Node.js is installed and `npm install` has been run.

## 1. Create the database (Supabase)

1. Supabase dashboard → **New project**. Region **Southeast Asia (Singapore)**. Use a long random database password
   and keep it in a password manager.
2. **Turn off the public Data API.** The app connects to Postgres directly and never uses it:
   Project Settings → **Data API** → turn off "Enable Data API".
   Even if it stays on, every table has Row Level Security turned on with no policies, so the API returns no rows
   ([DATABASE.md](DATABASE.md#security)). Turning it off removes that door completely.
3. Project → **Connect**. Copy two connection strings:
   - **Transaction pooler** (port **6543**): for the Worker.
   - **Session pooler** (port **5432** on the `pooler.supabase.com` host): for migrations, setup, backup and restore from your PC.
     The direct connection is IPv6 only on the free plan, so use the session pooler from home or office internet.

Never paste these strings into chat, commits or screenshots once the password is in them.
If the password has special characters (`@ : / # ? %`), replace each with its percent code (`@` is `%40`, `:` is `%3A`, `/` is `%2F`, `#` is `%23`, `?` is `%3F`, `%` is `%25`), or reset the password to letters and digits only.

## 2. Create the tables and the first admin

Point the scripts at Supabase for this PowerShell window only, so `.env.local` stays on the local database:

```powershell
$s = Read-Host "Session pooler connection string" -AsSecureString; $env:DATABASE_URL = [System.Net.NetworkCredential]::new("", $s).Password
```

```powershell
npx drizzle-kit migrate
```

```powershell
node scripts/setup.mjs <username> <password> "<Full Name>"
```

`setup` creates the first admin and the default claim categories. You change that password after the first sign-in
(step 6), because the command above stays in your PowerShell history.

Close the PowerShell window afterwards, so the Supabase string doesn't stay in its environment.

## 3. Create the R2 bucket

```powershell
npx wrangler login
```

```powershell
npx wrangler r2 bucket create wan-finance-receipts
```

Leave the bucket **private**: no public access and no r2.dev URL. Files are served only through the app, which checks
who is asking.

## 4. Set the Worker secrets

Run each command and paste the value when wrangler asks for it. The value never appears on screen or in a file.

```powershell
npx wrangler secret put DATABASE_URL
```

Paste the **transaction pooler** string (port 6543), with your real password in it.

```powershell
npx wrangler secret put BETTER_AUTH_SECRET
```

Paste a new random value. Make one with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Use a different value from local development. Changing it later signs everyone out.

```powershell
npx wrangler secret put BETTER_AUTH_URL
```

Paste exactly `https://hr.wanadvertising.com` (no trailing slash). It is used for origin checks.

The approver's WhatsApp number is **not** a secret: after the first sign-in, set it in the app (Urus → WhatsApp kelulusan)
and change it there whenever you like. The optional secret `ADMIN_WHATSAPP` is only a fallback used when that field is empty.

### 4b. Hyperdrive (database route, free)

Without it the Worker opens a new connection straight to Supabase on every request; some of those stalled and
left pages stuck on the grey loading boxes. Hyperdrive keeps warm, pooled connections near Supabase.
`lib/db.ts` uses it whenever the `HYPERDRIVE` binding exists and falls back to `DATABASE_URL` otherwise.

Give Hyperdrive the **session pooler** string (port 5432), not the transaction pooler: Hyperdrive does its own pooling.
The masked prompt keeps the password off the screen and out of PowerShell history:

```powershell
$s = Read-Host "Session pooler string" -AsSecureString; $env:HD_URL = [System.Net.NetworkCredential]::new("", $s).Password
```

```powershell
npx wrangler hyperdrive create wan-db --connection-string="$env:HD_URL"; Remove-Item Env:HD_URL
```

It prints an `id`. Put it in `wrangler.jsonc`:

```jsonc
"hyperdrive": [{ "binding": "HYPERDRIVE", "id": "<the id>" }],
```

Keep the `DATABASE_URL` secret too: the nightly backup and the fallback still use it.
If you reset the database password, update Hyperdrive as well: `npx wrangler hyperdrive update <id> --connection-string="…"`
(same masked prompt).

## 5. Deploy

```powershell
npm run deploy
```

This builds with OpenNext and uploads the Worker together with the cron trigger in `wrangler.jsonc`.
OpenNext prints a warning that Windows isn't fully supported. The build works here, but if a deploy ever fails
strangely, run the same command from WSL.

Then add the domain: Cloudflare dashboard → Workers & Pages → `wan-finance` → Settings → **Domains & Routes** →
Add → Custom domain → `hr.wanadvertising.com`.
(`wrangler.jsonc` already lists it under `routes`, so `npm run deploy` attaches it for you when the domain's zone is in your Cloudflare account.)

## 6. First sign-in

1. Open `https://hr.wanadvertising.com` and sign in as the first admin.
2. Staff → your own row → **Reset password** to a new one. This also signs out any other session.
3. Fill in Gaji → **Maklumat Syarikat** (company name, SSM, employer numbers). They are printed on payslips and Borang EA.
4. Add the public holidays for the year (Cuti Umum).
5. Add the staff, each with a pay profile (Staff → name).

## 5b. Auto deploy on every push to main (Workers Builds)

Once this is on, every push to `main` builds and deploys the Worker by itself; `npm run deploy` is then only a fallback.

1. Cloudflare dashboard → **Workers & Pages** → `wan-finance` → **Settings** → **Builds** → **Connect**.
2. Pick GitHub, repo `hafizvdn/finance.wanadvertising.com`, branch `main`, root directory `/`.
3. Build command: `npx opennextjs-cloudflare build` · Deploy command: `npx opennextjs-cloudflare deploy`.
4. Save. The Worker name must stay `wan-finance` (the `name` in `wrangler.jsonc`), or the build fails.

Runtime secrets (`DATABASE_URL`, `BETTER_AUTH_*`) stay on the Worker as set in step 3; the build doesn't need them.
Node version comes from `.node-version`.

**Migrations stay manual, and now go first:** when a push adds a file in `drizzle/`, run the migration on Supabase
(see "If `lib/schema.ts` changed" below) **before** pushing to `main`, because the push deploys straight away.

## Checks after deploy

- [ ] Sign in and out as admin and as a staff member, on a phone.
- [ ] Submit a claim with a photo receipt, open the receipt, then cancel the claim.
- [ ] **Security headers:** browser dev tools → Network → the page request has `content-security-policy` with a nonce,
      plus `x-frame-options: DENY` and `strict-transport-security`.
- [ ] **Nightly backup:** the morning after, Cloudflare dashboard → R2 → `wan-finance-receipts` → `backups/`
      shows today's `YYYY-MM-DD.json.gz`.
- [ ] **CPU limit:** Workers & Pages → `wan-finance` → Metrics. Look for "Exceeded CPU limit" errors on pages and on
      the cron job. If they show up, either upgrade to Workers Paid (US$5/month, 30 s CPU), or keep the free plan
      and run `npm run backup` by hand each week instead of the cron job.
- [ ] **Free-plan warning about `proxy.ts`:** OpenNext calls Node middleware on Cloudflare "experimental". If pages fail
      with middleware errors, move the CSP from `proxy.ts` into `headers()` in `next.config.ts` without the nonce
      (`script-src 'self' 'unsafe-inline'`). That weakens the protection against injected scripts a little.

## Updating the app later

```powershell
git status
```

Commit first, then run the checks:

```powershell
npm test; npx tsc --noEmit; npx eslint .
```

**If `lib/schema.ts` changed** (a new file appeared in `drizzle/`), migrate Supabase **before** deploying,
so the new code never runs against old tables. Take a backup first:

```powershell
$s = Read-Host "Session pooler connection string" -AsSecureString; $env:DATABASE_URL = [System.Net.NetworkCredential]::new("", $s).Password
```

```powershell
node scripts/backup.mjs
```

```powershell
npx drizzle-kit migrate
```

Then deploy:

```powershell
npm run deploy
```

Write migrations so the old code still works with the new tables (add columns, don't rename or drop them in the
same release). If the migration fails, nothing is deployed yet: fix it and run it again.

**Rolling back the code:** Cloudflare dashboard → `wan-finance` → Deployments → pick the previous version → Rollback.
This doesn't undo database migrations.

## Backups and restore

- **Nightly, automatic:** the cron job writes `backups/YYYY-MM-DD.json.gz` to R2 and keeps the newest 30 (`custom-worker.ts`).
- **By hand,** before anything risky: `node scripts/backup.mjs` with `$env:DATABASE_URL` set as above. It writes to the
  git-ignored `backups/` folder.
- **Monthly, offline:** copy the newest backup and the receipt/MC files from R2 to a safe place.
  LHDN expects payroll records kept for **7 years**. 30 nightly files don't cover that.

Backup files hold salaries, IC and bank numbers and password hashes. Never share or commit them.

**Restore** into a new, empty Supabase project (the script refuses a database that already has users):

1. Create the project (step 1).
2. Download the backup:

   ```powershell
   npx wrangler r2 object get wan-finance-receipts/backups/2026-12-13.json.gz --file backups/2026-12-13.json.gz --remote
   ```

3. Create the tables, then load the data:

   ```powershell
   $s = Read-Host "NEW project session pooler string" -AsSecureString; $env:DATABASE_URL = [System.Net.NetworkCredential]::new("", $s).Password
   ```

   ```powershell
   npx drizzle-kit migrate
   ```

   ```powershell
   node scripts/restore.mjs backups/2026-12-13.json.gz
   ```

4. Point the Worker at the new project: `npx wrangler secret put DATABASE_URL` (its transaction pooler string).
   Everyone signs in again, because sessions are not backed up.

Files in R2 (receipts, MC, avatars) are not in the database backup. They stay in the bucket.

## Free-plan risks to know

| Risk | What happens | What to do |
|---|---|---|
| Supabase pauses after 7 days without activity | The app shows errors until it's resumed | The nightly backup keeps it active. If it ever pauses: Supabase dashboard → Restore project (takes a few minutes) |
| Supabase Free has no point-in-time restore | You can't rewind to "10 minutes ago" | Nightly R2 backups, plus a manual backup before risky changes |
| Workers Free 10 ms CPU | A heavy page (PDF payslip, big CSV import) may fail | Check Metrics after the first payroll month; Workers Paid is US$5/month |
| R2 needs a card on file | Only charged past 10 GB | ~20 staff with receipt photos stays well under that |
| Free projects can be removed after long inactivity | Lost database | Monthly offline backup copy |

## Secrets and where they live

| Value | Where | Who sees it |
|---|---|---|
| Supabase database password and connection strings | Password manager; Worker secret `DATABASE_URL` | Admin only |
| `BETTER_AUTH_SECRET` | Worker secret only | Nobody needs to read it again |
| Cloudflare login | Password manager | Admin only |
| Local test logins (`testadmin`, `ali`) | Local database only | Must never exist in production |

`.env.local`, `.dev.vars*` and `backups/` are git-ignored. Keep them that way.
