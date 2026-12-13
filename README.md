# finance.wanadvertising.com

Internal claims / MC / payroll app for Wan Advertising. Plan and decisions: [docs/PLAN.md](docs/PLAN.md).

Stack: Next.js 16 + TypeScript, Postgres (Drizzle), Better Auth, Tailwind, Cloudflare Workers (OpenNext) + R2.

## Local development

```powershell
npm install
copy .env.example .env.local     # then fill BETTER_AUTH_SECRET and ADMIN_WHATSAPP
docker compose up -d             # local Postgres on port 5434
npm run db:migrate
npm run setup -- <username> <password> "<Full Name>"   # first admin + default categories
npm run dev                      # http://localhost:3000
```

Receipts go to a local emulated R2 bucket (`.wrangler/state`), no Cloudflare account needed.

Tests: `npm test`. After changing `lib/schema.ts`: `npm run db:generate`, then `npm run db:migrate`.

## Production (one-time)

1. **Supabase** (free): create a project in region Singapore. Copy the **transaction pooler** connection string (port 6543).
2. Run migrations + first admin against it:
   set `DATABASE_URL` in `.env.local` to the Supabase string, then `npm run db:migrate` and `npm run setup -- ...`.
3. **Cloudflare** (free): `npx wrangler login`, then `npx wrangler r2 bucket create wan-finance-receipts`.
4. Secrets on the Worker:
   ```powershell
   npx wrangler secret put DATABASE_URL
   npx wrangler secret put BETTER_AUTH_SECRET   # long random value: openssl rand -base64 32
   npx wrangler secret put BETTER_AUTH_URL      # exactly https://finance.wanadvertising.com (used for origin checks)
   npx wrangler secret put ADMIN_WHATSAPP       # 60xxxxxxxxx
   ```
5. `npm run deploy`
6. Cloudflare dashboard → Worker `wan-finance` → Settings → Domains → add `finance.wanadvertising.com`.
7. Sign in as the first admin and **change its password** (Staff → Reset password): the setup argument stays in your shell history.
8. Optional: Cloudflare dashboard → Security → WAF → rate limiting rule on `/login` (the app already limits failed sign-ins itself).

## Security notes

- No public auth API: Better Auth is only called server-side (server actions), so `/api/auth/*` doesn't exist.
- Failed sign-ins: 5 per IP + username and 20 per IP in 15 minutes, then locked for the rest of the window (`lib/login-limit.ts`, table `login_failure`).
- Sessions: 7 days, extended by each day of use. Resetting a password signs that person out everywhere.
- Uploads must really be JPEG, PNG, WebP or PDF (first bytes are checked), and stored files are served with a sandbox CSP.
- `proxy.ts` sets a per-request nonce CSP; `next.config.ts` sets the other security headers.

## Backups

**Automatic, free:** every night at 2am (Malaysia) the Worker's cron job saves the whole database to the private R2
bucket as `backups/YYYY-MM-DD.json.gz` and keeps the newest 30 (`custom-worker.ts`, `lib/backup.ts`).
Sign-in sessions are left out. Check it worked: Cloudflare dashboard → R2 → `wan-finance-receipts` → `backups/`.

**By hand** (before risky changes, or if the free plan's 10 ms CPU limit ever stops the cron job):

```powershell
npm run backup                 # writes backups/YYYY-MM-DD.json.gz on this PC (git-ignored)
```

**Monthly, keep offline:** download the newest `backups/` file and the receipts/MC files from R2 to a safe place.
LHDN expects records kept 7 years; 30 nightly files is not that.

Backup files hold salaries, IC and bank numbers and password hashes: never share or commit them.

**Restore** (into a new, empty database only; it refuses if the database already has users):

```powershell
npx wrangler r2 object get wan-finance-receipts/backups/2026-12-13.json.gz --file backups/2026-12-13.json.gz --remote
```

Point `DATABASE_URL` in `.env.local` at the new database, then:

```powershell
npm run db:migrate
```

```powershell
npm run restore -- backups/2026-12-13.json.gz
```

Then point the Worker at it: `npx wrangler secret put DATABASE_URL`. Everyone has to sign in again.
