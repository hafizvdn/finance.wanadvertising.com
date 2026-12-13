import { BackLink, Split } from "../../../ui";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { advance, user } from "@/lib/schema";
import { formatRM } from "@/lib/money";
import { addAdvance, saveProfile } from "@/lib/payroll-actions";
import { advanceBalances } from "@/lib/payroll-data";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { AvatarForm } from "../../../avatar-form";

const rm = (sen: number | null) => (sen ? (sen / 100).toFixed(2) : "");

export default async function StaffProfilePage({ params }: PageProps<"/admin/staff/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const db = getDb();
  const [t, [s], advances, balances] = await Promise.all([
    getT(),
    db.select().from(user).where(eq(user.id, id)),
    db.select().from(advance).where(eq(advance.userId, id)).orderBy(desc(advance.givenOn)),
    advanceBalances(),
  ]);
  if (!s) notFound();
  const bal = balances.get(id);
  const field = (name: keyof typeof s, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <Label className="mb-2" htmlFor={name}>{label}</Label>
      <Input id={name} name={name} defaultValue={(s[name] as string | null) ?? ""} maxLength={100}  {...props} />
    </div>
  );

  return (
    <div className="space-y-4">
      <BackLink href="/admin/staff" label={t.back} />
      <h1 className="text-xl font-bold">{s.name} <span className="text-base font-normal text-stone-500">@{s.username}</span></h1>

      <Split aside={<>
      <Card className="px-4 text-base"><AvatarForm user={s} t={t} /></Card>
      <Card className="px-4 text-base gap-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-semibold">{t.advances}</h2>
          {bal && <span className="text-sm">{t.advanceBalance}: <strong>{formatRM(bal.balance)}</strong></span>}
        </div>
        {advances.length > 0 && (
          <ul className="divide-y divide-border text-sm">
            {advances.map((a) => (
              <li key={a.id} className="flex justify-between py-2">
                <span>{a.givenOn}{a.note ? ` · ${a.note}` : ""}</span>
                <span className="tabular-nums">{formatRM(a.amountSen)} ({formatRM(a.monthlySen)}{t.perMonth})</span>
              </li>
            ))}
          </ul>
        )}
        <form action={addAdvance} className="grid gap-3 @sm:grid-cols-2">
          <input type="hidden" name="userId" value={s.id} />
          <div>
            <Label className="mb-2" htmlFor="adv-amount">{t.advanceAmount}</Label>
            <Input id="adv-amount" name="amount" inputMode="decimal" required />
          </div>
          <div>
            <Label className="mb-2" htmlFor="adv-monthly">{t.advanceMonthly}</Label>
            <Input id="adv-monthly" name="monthly" inputMode="decimal" required />
          </div>
          <div>
            <Label className="mb-2" htmlFor="adv-date">{t.date}</Label>
            <Input id="adv-date" name="givenOn" type="date" required />
          </div>
          <div>
            <Label className="mb-2" htmlFor="adv-note">{t.note}</Label>
            <Input id="adv-note" name="note" maxLength={200} />
          </div>
          <Button variant="outline" className="@sm:col-span-2">{t.addAdvance}</Button>
        </form>
      </Card>
      </>
      }>
      <Card className="px-4 text-base"><form action={saveProfile} className="grid gap-3 sm:grid-cols-2">
        <h2 className="font-semibold sm:col-span-2">{t.payProfile}</h2>
        <input type="hidden" name="userId" value={s.id} />
        {field("position", t.position)}
        <div>
          <Label className="mb-2" htmlFor="joinedOn">{t.joinedOn}</Label>
          <Input id="joinedOn" name="joinedOn" type="date" defaultValue={s.joinedOn ?? ""} />
        </div>
        <div>
          <Label className="mb-2" htmlFor="payType">{t.payType}</Label>
          <NativeSelect id="payType" name="payType" defaultValue={s.payType ?? ""} className="w-full">
            <NativeSelectOption value="">—</NativeSelectOption>
            <NativeSelectOption value="monthly">{t.payMonthly}</NativeSelectOption>
            <NativeSelectOption value="daily">{t.payDaily}</NativeSelectOption>
          </NativeSelect>
        </div>
        <div>
          <Label className="mb-2" htmlFor="rate">{t.rate}</Label>
          <Input id="rate" name="rate" inputMode="decimal" defaultValue={rm(s.rateSen)} />
        </div>
        <div>
          <Label className="mb-2" htmlFor="citizenship">{t.citizenship}</Label>
          <NativeSelect id="citizenship" name="citizenship" defaultValue={s.citizenship ?? "citizen"} className="w-full">
            <NativeSelectOption value="citizen">{t.citizen}</NativeSelectOption>
            <NativeSelectOption value="pr">{t.pr}</NativeSelectOption>
            <NativeSelectOption value="foreign">{t.foreign}</NativeSelectOption>
          </NativeSelect>
        </div>
        <div>
          <Label className="mb-2" htmlFor="birthDate">{t.birthDate}</Label>
          <Input id="birthDate" name="birthDate" type="date" defaultValue={s.birthDate ?? ""} />
        </div>
        {field("icNo", t.icNo)}
        {field("epfNo", t.epfNo)}
        {field("socsoNo", t.socsoNo)}
        {field("taxNo", t.taxNo)}
        <div>
          <Label className="mb-2" htmlFor="pcbCategory">{t.pcbCategory}</Label>
          <NativeSelect id="pcbCategory" name="pcbCategory" defaultValue={s.pcbCategory} className="w-full">
            <NativeSelectOption value={1}>{t.pcbCat1}</NativeSelectOption>
            <NativeSelectOption value={2}>{t.pcbCat2}</NativeSelectOption>
            <NativeSelectOption value={3}>{t.pcbCat3}</NativeSelectOption>
          </NativeSelect>
        </div>
        <div>
          <Label className="mb-2" htmlFor="children">{t.children}</Label>
          <Input id="children" name="children" type="number" min={0} max={20} step={1} defaultValue={s.children} />
          <span className="mt-1 block text-xs text-stone-500">{t.childrenHint}</span>
        </div>
        {field("bankName", t.bankName)}
        {field("bankAccount", t.bankAccount, { inputMode: "numeric" })}
        <div className="flex items-start gap-3 sm:col-span-2">
          {/* key: React resets the form after saving; remount so the box shows the saved value, not the first one. */}
          <Checkbox key={String(s.skbbk)} id="skbbk" name="skbbk" defaultChecked={s.skbbk} className="mt-0.5" />
          <Label htmlFor="skbbk" className="block leading-snug">
            {t.skbbkLabel}<span className="block text-xs font-normal text-muted-foreground">{t.skbbkHint}</span>
          </Label>
        </div>
        <Button className="sm:col-span-2">{t.save}</Button>
      </form></Card>

      </Split>
    </div>
  );
}
