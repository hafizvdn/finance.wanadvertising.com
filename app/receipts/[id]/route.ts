import { eq } from "drizzle-orm";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { claim } from "@/lib/schema";

// Receipts are private: only the claim's owner or an admin can open them.
export async function GET(_: Request, { params }: RouteContext<"/receipts/[id]">) {
  const session = await getSession();
  if (!session) return new Response("Unauthorized", { status: 401 });

  const id = Number((await params).id);
  const [c] = Number.isInteger(id)
    ? await getDb().select({ userId: claim.userId, key: claim.receiptKey }).from(claim).where(eq(claim.id, id))
    : [];
  if (!c?.key || (c.userId !== session.user.id && session.user.role !== "admin")) {
    return new Response("Not found", { status: 404 });
  }

  const obj = await getCloudflareContext().env.RECEIPTS.get(c.key);
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(obj.body, {
    headers: {
      "Content-Type": obj.httpMetadata?.contentType ?? "application/octet-stream",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
