import { eq } from "drizzle-orm";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { leave } from "@/lib/schema";
import { serveFile } from "@/lib/files";

// MC documents are medical data: only the leave's owner or an admin can open them.
export async function GET(_: Request, { params }: RouteContext<"/leave/[id]/doc">) {
  const session = await getSession();
  if (!session) return new Response("Unauthorized", { status: 401 });

  const id = Number((await params).id);
  const [l] = Number.isInteger(id)
    ? await getDb().select({ userId: leave.userId, key: leave.docKey }).from(leave).where(eq(leave.id, id))
    : [];
  if (!l?.key || (l.userId !== session.user.id && session.user.role !== "admin")) {
    return new Response("Not found", { status: 404 });
  }
  return serveFile(l.key);
}
