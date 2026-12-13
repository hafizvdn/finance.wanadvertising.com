import { requireUser } from "@/lib/auth";
import { getLang, getT } from "@/lib/i18n";
import { getHolidaySet } from "@/lib/leave-data";
import { LeaveForm } from "./leave-form";
import { Card } from "@/components/ui/card";

export default async function NewLeavePage() {
  await requireUser();
  const [t, holidays] = await Promise.all([getT(), getHolidaySet()]);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" });
  return (
    <Card className="px-4 text-base">
      <h1 className="text-xl font-bold">{t.applyLeave}</h1>
      <LeaveForm t={t} lang={await getLang()} today={today} holidays={[...holidays]} />
    </Card>
  );
}
