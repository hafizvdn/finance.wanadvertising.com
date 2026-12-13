"use client";

import { useActionState, useRef, useState } from "react";
import { FileField } from "../../file-field";
import { createClaim } from "@/lib/actions";
import type { Dict, Lang } from "@/lib/i18n";
import { shrinkPhotoInput } from "../../shrink-photo";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FormSelect } from "../../form-select";
import { DateField } from "../../date-field";
import { putFiles, SnapButton } from "../../snap-button";

type Cat = { id: number; name: string; receiptRequired: boolean };

export function ClaimForm({ t, lang, today, categories }: { t: Dict; lang: Lang; today: string; categories: Cat[] }) {
  const [state, action, pending] = useActionState(createClaim, undefined);
  const [catId, setCatId] = useState(categories[0]?.id);
  const [busy, setBusy] = useState(false);
  const receiptRef = useRef<HTMLInputElement>(null);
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
        <FormSelect id="categoryId" name="categoryId" value={String(catId)} onValueChange={(v) => setCatId(Number(v))}
          options={categories.map((c) => ({ value: String(c.id), label: c.name }))} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="mb-2" htmlFor="amount">{t.amount}</Label>
          <Input id="amount" name="amount" inputMode="decimal" placeholder="0.00" className="tabular-nums" required />
        </div>
        <div>
          <Label className="mb-2" htmlFor="spentOn">{t.date}</Label>
          <DateField id="spentOn" name="spentOn" lang={lang} placeholder={t.pickDate} defaultValue={today} max={today} required />
        </div>
      </div>
      <div>
        <Label className="mb-2" htmlFor="description">{t.description}</Label>
        <Input id="description" name="description" placeholder={t.descriptionHint} maxLength={500}  required />
      </div>
      <div>
        <Label className="mb-2" htmlFor="receipt">{receiptRequired ? t.receipt : t.receiptOptional}</Label>
        <SnapButton onPhoto={(f) => putFiles(receiptRef.current, f)} label={t.snapReceipt} disabled={busy} onBusy={setBusy} />
        <FileField chooseLabel={t.chooseFile} noneLabel={t.noFile} ref={receiptRef} id="receipt" name="receipt" accept="image/*,application/pdf" onChange={onFile}
          required={receiptRequired} />
        <p className="mt-1 text-xs text-stone-500">{t.receiptHint}</p>
      </div>
      {state?.error && <p role="alert" className="text-sm text-red-700 lg:col-span-2">{state.error}</p>}
      <Button className="w-full lg:col-span-2" disabled={pending || busy}>{pending ? t.submitting : t.submit}</Button>
    </form>
  );
}
