import { getCloudflareContext } from "@opennextjs/cloudflare";

// Shared by claim receipts and MC uploads. Private R2 bucket, served only through auth-checked routes.
export const bucket = () => getCloudflareContext().env.RECEIPTS;
const FILE_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const MAX_FILE = 3 * 1024 * 1024;

export const hasFile = (f: FormDataEntryValue | null): f is File => f instanceof File && f.size > 0;
export const validFile = (f: File) => FILE_TYPES.includes(f.type) && f.size <= MAX_FILE;

export async function putFile(prefix: string, userId: string, file: File): Promise<string> {
  const key = `${prefix}/${userId}/${crypto.randomUUID()}`;
  await bucket().put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
  return key;
}

/** Stream a stored file back with safe headers. `cacheable`: for URLs that change when the file does (avatars). */
export async function serveFile(key: string, cacheable = false): Promise<Response> {
  const obj = await bucket().get(key);
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(obj.body, {
    headers: {
      "Content-Type": obj.httpMetadata?.contentType ?? "application/octet-stream",
      "Cache-Control": cacheable ? "private, max-age=604800, immutable" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
