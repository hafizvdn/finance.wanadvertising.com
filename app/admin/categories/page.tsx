import { asc } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { claimCategory } from "@/lib/schema";
import { addCategory, toggleCategory } from "@/lib/actions";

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
      <button className={`badge px-3 py-1 ${value ? "bg-emerald-100 text-emerald-800" : "bg-stone-100 text-stone-500 line-through"}`}
        aria-pressed={value}>{label}</button>
    </form>
  );

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{t.categories}</h1>
      <div className="card divide-y divide-stone-100 p-0">
        {cats.map((c) => (
          <div key={c.id} className="flex flex-wrap items-center gap-2 px-4 py-3">
            <span className={`flex-1 font-medium ${c.active ? "" : "text-stone-400"}`}>{c.name}</span>
            <Toggle id={c.id} field="receiptRequired" value={c.receiptRequired} label={t.receiptRequired} />
            <Toggle id={c.id} field="active" value={c.active} label={t.active} />
          </div>
        ))}
      </div>
      <form action={addCategory} className="card flex flex-wrap items-end gap-3">
        <div className="flex-1">
          <label className="label" htmlFor="name">{t.name}</label>
          <input id="name" name="name" maxLength={50} className="input" required />
        </div>
        <label className="flex items-center gap-2 py-2.5 text-sm">
          <input type="checkbox" name="receiptRequired" defaultChecked /> {t.receiptRequired}
        </label>
        <button className="btn-primary">{t.addCategory}</button>
      </form>
    </div>
  );
}
