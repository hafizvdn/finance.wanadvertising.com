// One-time setup: creates the first admin and the default claim categories.
// Usage: node --env-file=.env.local scripts/setup.mjs <username> <password> "<Full Name>"
import postgres from "postgres";
import { hashPassword } from "better-auth/crypto";

const [username, password, name] = process.argv.slice(2);
if (!username || !password || !name || password.length < 8) {
  console.error('Usage: node --env-file=.env.local scripts/setup.mjs <username> <password (8+ chars)> "<Full Name>"');
  process.exit(1);
}

const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false });
try {
  const u = username.toLowerCase(); // Better Auth's username plugin stores usernames lowercased
  const [exists] = await sql`select id from "user" where username = ${u}`;
  if (exists) throw new Error(`User "${u}" already exists`);

  const id = crypto.randomUUID();
  await sql.begin(async (tx) => {
    await tx`insert into "user" (id, name, email, username, role)
             values (${id}, ${name}, ${u + "@staff.local"}, ${u}, 'admin')`;
    await tx`insert into account (id, account_id, provider_id, user_id, password)
             values (${crypto.randomUUID()}, ${id}, 'credential', ${id}, ${await hashPassword(password)})`;
    await tx`insert into claim_category (name, receipt_required) values
             ('Tol', false), ('Makan', true), ('Minyak', true), ('Barang Syarikat', true)
             on conflict (name) do nothing`;
  });
  console.log(`Admin "${u}" created. Default categories ready.`);
} finally {
  await sql.end();
}
