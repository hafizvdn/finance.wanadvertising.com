import { eq } from "drizzle-orm";
import { getSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { user } from "@/lib/schema";
import { serveFile } from "@/lib/files";

// Profile pictures: only the person themself or an admin, like every other staff file.
export async function GET(_: Request, { params }: RouteContext<"/avatars/[id]">) {
  const session = await getSession();
  if (!session) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;
  if (id !== session.user.id && session.user.role !== "admin") return new Response("Not found", { status: 404 });
  const [u] = await getDb().select({ image: user.image }).from(user).where(eq(user.id, id));
  // Only ever serve this person's own avatar files, whatever ends up in user.image.
  if (!u?.image?.startsWith(`avatars/${id}/`)) return new Response("Not found", { status: 404 });
  return serveFile(u.image, true); // URL carries ?v=<key>, so a new picture gets a new URL
}
