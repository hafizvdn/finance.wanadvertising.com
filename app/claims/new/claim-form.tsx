"use client";

import { useActionState, useState } from "react";
import { createClaim } from "@/lib/actions";
import type { Dict } from "@/lib/i18n";
import { shrinkPhotoInput } from "../../shrink-photo";

type Cat = { id: number; name: string; receiptRequired: boolean };

export function ClaimForm({ t, today, categories }: { t: Dict; today: string; categories: Cat[] }) {
  const [state, action, pending] = useActionState(createClaim, undefined);
  const [catId, setCatId] = useState(categories[0]?.id);
  const [busy, setBusy] = useState(false);
  const receiptRequired = categories.find((c) => c.id === catId)?.receiptRequired ?? true;

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    setBusy(true);
    await shrinkPhotoInput(e.currentTarget);
    setBusy(false);
  }

  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="categoryId">{t.category}</label>
        <select id="categoryId" name="categoryId" className="input" value={catId} onChange={(e) => setCatId(Number(e.target.value))}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="amount">{t.amount}</label>
          <input id="amount" name="amount" inputMode="decimal" placeholder="0.00" className="input tabular-nums" required />
        </div>
        <div>
          <label className="label" htmlFor="spentOn">{t.date}</label>
          <input id="spentOn" name="spentOn" type="date" defaultValue={today} max={today} className="input" required />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="description">{t.description}</label>
        <input id="description" name="description" placeholder={t.descriptionHint} maxLength={500} className="input" required />
      </div>
      <div>
        <label className="label" htmlFor="receipt">{receiptRequired ? t.receipt : t.receiptOptional}</label>
        <input id="receipt" name="receipt" type="file" accept="image/*,application/pdf" onChange={onFile}
          required={receiptRequired} className="input file:mr-3 file:rounded file:border-0 file:bg-stone-100 file:px-3 file:py-1" />
        <p className="mt-1 text-xs text-stone-500">{t.receiptHint}</p>
      </div>
      {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending || busy}>{pending ? t.submitting : t.submit}</button>
    </form>
  );
}
