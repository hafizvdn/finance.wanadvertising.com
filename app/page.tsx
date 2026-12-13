import Link from "next/link";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { claim } from "@/lib/schema";
import { ClaimList, selectClaims } from "./claim-list";
import { Icon } from "./icons";
import { Button } from "@/components/ui/button";
import { DeadlineBanner } from "./deadline-banner";

export default async function Home() {
  const me = await requireUser();
  const [t, rows] = await Promise.all([getT(), selectClaims(eq(claim.userId, me.id))]);
  return (
    <div className="space-y-4">
      {me.role === "admin" && <DeadlineBanner />}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{t.myClaims}</h1>
        {rows.length > 0 && <Button asChild><Link href="/claims/new"><Icon name="plus" className="size-4" />{t.newClaim}</Link></Button>}
      </div>
      <ClaimList rows={rows} t={t} emptyAction={{ href: "/claims/new", label: t.newClaim }} />
    </div>
  );
}
