import { and, eq, sql } from "drizzle-orm";
import { claim, type ClaimStatus } from "@/lib/schema";

const STATUSES: ClaimStatus[] = ["pending", "approved", "rejected", "paid"];

/** Shared by the admin list and the CSV export. Bad values are ignored, never interpolated. */
export function claimFilters(p: { status?: string | string[]; month?: string | string[] }) {
  const status = STATUSES.find((s) => s === p.status);
  const month = typeof p.month === "string" && /^\d{4}-\d{2}$/.test(p.month) ? p.month : undefined;
  const where = and(
    status ? eq(claim.status, status) : undefined,
    month ? sql`to_char(${claim.spentOn}, 'YYYY-MM') = ${month}` : undefined,
  );
  return { status, month, where };
}
