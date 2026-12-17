import { asc } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getLang, getT } from "@/lib/i18n";
import { publicHoliday } from "@/lib/schema";
import { getCarryMax } from "@/lib/leave-data";
import { addHoliday, removeHoliday, setCarryMax } from "@/lib/leave-actions";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Split } from "../../ui";
import { DateField } from "../../date-field";
import { SubmitButton } from "../../submit-button";

export default async function HolidaysPage() {
  await requireAdmin();
  const [t, lang, holidays, carryMax] = await Promise.all([
    getT(),
    getLang(),
    getDb().select().from(publicHoliday).orderBy(asc(publicHoliday.date)),
    getCarryMax(),
  ]);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{t.holidays}</h1>
      <Split aside={<>
      <Card className="px-4 text-base"><form action={addHoliday} className="flex flex-wrap items-end gap-3">
        <div>
          <Label className="mb-2" htmlFor="h-date">{t.date}</Label>
          <DateField id="h-date" name="date" lang={lang} placeholder={t.pickDate} required />
        </div>
        <div className="flex-1">
          <Label className="mb-2" htmlFor="h-name">{t.name}</Label>
          <Input id="h-name" name="name" maxLength={100} placeholder="Hari Raya Aidilfitri"  required />
        </div>
        <SubmitButton>{t.addHoliday}</SubmitButton>
      </form></Card>
      <Card className="px-4 text-base"><form action={setCarryMax} className="flex flex-wrap items-end gap-3">
        <div>
          <Label className="mb-2" htmlFor="carry">{t.carryMax}</Label>
          <Input id="carry" name="days" type="number" min={0} max={60} defaultValue={carryMax} className="w-32" required />
        </div>
        <SubmitButton variant="outline">{t.save}</SubmitButton>
      </form></Card>
      </>}>
      <Card className="py-0 text-base gap-0 divide-y divide-border">
        {holidays.length === 0 && <p className="px-4 py-3 text-stone-500">—</p>}
        {holidays.map((h) => (
          <form key={h.date} action={removeHoliday} className="flex items-center gap-3 px-4 py-2">
            <input type="hidden" name="date" value={h.date} />
            <span className="w-28 tabular-nums text-stone-500">{h.date}</span>
            <span className="flex-1">{h.name}</span>
            <SubmitButton variant="ghost" size="sm" className="text-destructive">{t.remove}</SubmitButton>
          </form>
        ))}
      </Card>
      </Split>
    </div>
  );
}
