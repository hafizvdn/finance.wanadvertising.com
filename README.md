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
   npx wrangler secret put BETTER_AUTH_SECRET
   npx wrangler secret put BETTER_AUTH_URL      # https://finance.wanadvertising.com
   npx wrangler secret put ADMIN_WHATSAPP       # 60xxxxxxxxx
   ```
5. `npm run deploy`
6. Cloudflare dashboard → Worker `wan-finance` → Settings → Domains → add `finance.wanadvertising.com`.

## Backups

Monthly: Supabase dashboard → Database → Backups (or `pg_dump`), and download the R2 bucket.
LHDN expects records kept 7 years.
