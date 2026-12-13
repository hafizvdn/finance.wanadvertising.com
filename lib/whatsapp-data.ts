import { eq } from "drizzle-orm";
import { getDb } from "./db";
import { setting } from "./schema";

export const WA_KEY = "admin_whatsapp";

/** The approver's WhatsApp number: set by the admin in the app; the ADMIN_WHATSAPP secret is only the fallback. */
export async function getAdminWhatsapp(): Promise<string> {
  const [r] = await getDb().select().from(setting).where(eq(setting.key, WA_KEY));
  return r?.value || process.env.ADMIN_WHATSAPP || "";
}
