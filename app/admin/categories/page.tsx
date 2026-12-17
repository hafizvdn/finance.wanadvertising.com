import { asc } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { claimCategory } from "@/lib/schema";
import { addCategory, toggleCategory } from "@/lib/actions";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Split } from "../../ui";
import { Checkbox } from "@/components/ui/checkbox";
import { SubmitButton } from "../../submit-button";

export default async function CategoriesPage() {
  await requireAdmin();
  const [t, cats] = await Promise.all([
    getT(),
    getDb().select().from(claimCategory).orderBy(asc(claimCategory.name)),
  ]);

  const Toggle = ({ id, field, value, label }: { id: number; field: string; value: boolean; label: string }) => (
    <form action={toggleCategory}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="field" value={field} />
      <input type="hidden" name="value" value={String(value)} />
      <SubmitButton size="sm" variant={value ? "secondary" : "outline"} className={`rounded-full ${value ? "bg-emerald-100 text-emerald-800" : "text-muted-foreground line-through"}`}
        aria-pressed={value}>{label}</SubmitButton>
    </form>
  );

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{t.categories}</h1>
      <Split aside={
      <Card className="px-4 text-base"><form action={addCategory} className="flex flex-wrap items-end gap-3">
        <div className="flex-1">
          <Label className="mb-2" htmlFor="name">{t.name}</Label>
          <Input id="name" name="name" maxLength={50} required />
        </div>
        <div className="flex h-11 items-center gap-2">
          <Checkbox id="receiptRequired" name="receiptRequired" defaultChecked />
          <Label htmlFor="receiptRequired">{t.receiptRequired}</Label>
        </div>
        <SubmitButton>{t.addCategory}</SubmitButton>
      </form></Card>
      }>
      <Card className="py-0 text-base gap-0 divide-y divide-border">
        {cats.map((c) => (
          <div key={c.id} className="flex flex-wrap items-center gap-2 px-4 py-3">
            <span className={`flex-1 font-medium ${c.active ? "" : "text-stone-400"}`}>{c.name}</span>
            <Toggle id={c.id} field="receiptRequired" value={c.receiptRequired} label={t.receiptRequired} />
            <Toggle id={c.id} field="active" value={c.active} label={t.active} />
          </div>
        ))}
      </Card>
      </Split>
    </div>
  );
}
