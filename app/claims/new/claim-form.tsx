"use client";

import { useActionState, useState } from "react";
import { createClaim } from "@/lib/actions";
import type { Dict } from "@/lib/i18n";
import { shrinkPhotoInput } from "../../shrink-photo";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";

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
    <form action={action} className="grid gap-4 lg:grid-cols-2">
      <div>
        <Label className="mb-2" htmlFor="categoryId">{t.category}</Label>
        <NativeSelect id="categoryId" name="categoryId" className="w-full" value={catId} onChange={(e) => setCatId(Number(e.target.value))}>
          {categories.map((c) => <NativeSelectOption key={c.id} value={c.id}>{c.name}</NativeSelectOption>)}
        </NativeSelect>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="mb-2" htmlFor="amount">{t.amount}</Label>
          <Input id="amount" name="amount" inputMode="decimal" placeholder="0.00" className="tabular-nums" required />
        </div>
        <div>
          <Label className="mb-2" htmlFor="spentOn">{t.date}</Label>
          <Input id="spentOn" name="spentOn" type="date" defaultValue={today} max={today}  required />
        </div>
      </div>
      <div>
        <Label className="mb-2" htmlFor="description">{t.description}</Label>
        <Input id="description" name="description" placeholder={t.descriptionHint} maxLength={500}  required />
      </div>
      <div>
        <Label className="mb-2" htmlFor="receipt">{receiptRequired ? t.receipt : t.receiptOptional}</Label>
        <Input id="receipt" name="receipt" type="file" accept="image/*,application/pdf" onChange={onFile}
          required={receiptRequired} className="file:mr-3 file:rounded file:border-0 file:bg-stone-100 file:px-3 file:py-1" />
        <p className="mt-1 text-xs text-stone-500">{t.receiptHint}</p>
      </div>
      {state?.error && <p role="alert" className="text-sm text-red-700 lg:col-span-2">{state.error}</p>}
      <Button className="w-full lg:col-span-2" disabled={pending || busy}>{pending ? t.submitting : t.submit}</Button>
    </form>
  );
}
