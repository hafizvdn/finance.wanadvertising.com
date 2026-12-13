import Link from "next/link";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { leave, user } from "@/lib/schema";
import { getBalances, thisYear } from "@/lib/leave-data";
import { BalanceCards, LeaveList, selectLeave } from "./leave-list";
import { Icon } from "../icons";
import { Button } from "@/components/ui/button";

export default async function MyLeavePage() {
  const me = await requireUser();
  const year = thisYear();
  const [{ joinedOn }] = await getDb().select({ joinedOn: user.joinedOn }).from(user).where(eq(user.id, me.id));
  const [t, balances, rows] = await Promise.all([getT(), getBalances(me.id, joinedOn, year), selectLeave(eq(leave.userId, me.id))]);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{t.myLeave} {year}</h1>
        <Button asChild><Link href="/leave/new"><Icon name="plus" className="size-4" />{t.applyLeave}</Link></Button>
      </div>
      {!joinedOn && <p className="text-xs text-stone-500">{t.joinedMissing}</p>}
      <BalanceCards b={balances} t={t} />
      <LeaveList rows={rows} t={t} />
    </div>
  );
}
