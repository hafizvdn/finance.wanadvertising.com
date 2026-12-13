import { asc, eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getLang, getT } from "@/lib/i18n";
import { claimCategory } from "@/lib/schema";
import { ClaimForm } from "./claim-form";
import { Card } from "@/components/ui/card";

export default async function NewClaimPage() {
  await requireUser();
  const [t, categories] = await Promise.all([
    getT(),
    getDb().select().from(claimCategory).where(eq(claimCategory.active, true)).orderBy(asc(claimCategory.name)),
  ]);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" });
  return (
    <Card className="px-4 text-base">
      <h1 className="text-xl font-bold">{t.newClaim}</h1>
      <ClaimForm t={t} lang={await getLang()} today={today} categories={categories.map((c) => ({ id: c.id, name: c.name, receiptRequired: c.receiptRequired }))} />
    </Card>
  );
}
