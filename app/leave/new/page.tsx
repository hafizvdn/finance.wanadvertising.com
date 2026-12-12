import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { getHolidaySet } from "@/lib/leave-data";
import { LeaveForm } from "./leave-form";

export default async function NewLeavePage() {
  await requireUser();
  const [t, holidays] = await Promise.all([getT(), getHolidaySet()]);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" });
  return (
    <div className="card">
      <h1 className="mb-4 text-xl font-bold">{t.applyLeave}</h1>
      <LeaveForm t={t} today={today} holidays={[...holidays]} />
    </div>
  );
}
