import { getCloudflareContext } from "@opennextjs/cloudflare";
import { bytesMatchType } from "./file-type";

// Shared by claim receipts and MC uploads. Private R2 bucket, served only through auth-checked routes.
export const bucket = () => getCloudflareContext().env.RECEIPTS;
const FILE_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const MAX_FILE = 3 * 1024 * 1024;

export const hasFile = (f: FormDataEntryValue | null): f is File => f instanceof File && f.size > 0;
/** Allowed type and size, and the content really is that type (the claimed type comes from the browser). */
export async function validFile(f: File): Promise<boolean> {
  if (!FILE_TYPES.includes(f.type) || f.size > MAX_FILE) return false;
  return bytesMatchType(new Uint8Array(await f.slice(0, 16).arrayBuffer()), f.type);
}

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
      // Even a disguised upload can't run script on our domain when opened directly.
      "Content-Security-Policy": "sandbox; default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
      "Content-Disposition": "inline",
    },
  });
}
