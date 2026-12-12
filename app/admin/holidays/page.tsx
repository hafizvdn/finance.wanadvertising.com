import { asc } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { publicHoliday } from "@/lib/schema";
import { getCarryMax } from "@/lib/leave-data";
import { addHoliday, removeHoliday, setCarryMax } from "@/lib/leave-actions";

export default async function HolidaysPage() {
  await requireAdmin();
  const [t, holidays, carryMax] = await Promise.all([
    getT(),
    getDb().select().from(publicHoliday).orderBy(asc(publicHoliday.date)),
    getCarryMax(),
  ]);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{t.holidays}</h1>
      <div className="card divide-y divide-stone-100 p-0">
        {holidays.length === 0 && <p className="px-4 py-3 text-stone-500">—</p>}
        {holidays.map((h) => (
          <form key={h.date} action={removeHoliday} className="flex items-center gap-3 px-4 py-2">
            <input type="hidden" name="date" value={h.date} />
            <span className="w-28 tabular-nums text-stone-500">{h.date}</span>
            <span className="flex-1">{h.name}</span>
            <button className="text-sm text-red-700 hover:underline">{t.remove}</button>
          </form>
        ))}
      </div>
      <form action={addHoliday} className="card flex flex-wrap items-end gap-3">
        <div>
          <label className="label" htmlFor="h-date">{t.date}</label>
          <input id="h-date" name="date" type="date" className="input" required />
        </div>
        <div className="flex-1">
          <label className="label" htmlFor="h-name">{t.name}</label>
          <input id="h-name" name="name" maxLength={100} placeholder="Hari Raya Aidilfitri" className="input" required />
        </div>
        <button className="btn-primary">{t.addHoliday}</button>
      </form>
      <form action={setCarryMax} className="card flex flex-wrap items-end gap-3">
        <div>
          <label className="label" htmlFor="carry">{t.carryMax}</label>
          <input id="carry" name="days" type="number" min={0} max={60} defaultValue={carryMax} className="input w-32" required />
        </div>
        <button className="btn-ghost">{t.save}</button>
      </form>
    </div>
  );
}
