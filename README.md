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

Monthly: Supabase dashboard → Database → Backups (or `pg_dump`), and download the R2 bucket.
LHDN expects records kept 7 years.
