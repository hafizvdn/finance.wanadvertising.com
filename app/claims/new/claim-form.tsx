"use client";

import { useActionState, useRef, useState } from "react";
import { FileField } from "../../file-field";
import { createClaim } from "@/lib/actions";
import type { Dict } from "@/lib/i18n";
import { shrinkPhotoInput } from "../../shrink-photo";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";
import { Icon } from "../../icons";

type Cat = { id: number; name: string; receiptRequired: boolean };

export function ClaimForm({ t, today, categories }: { t: Dict; today: string; categories: Cat[] }) {
  const [state, action, pending] = useActionState(createClaim, undefined);
  const [catId, setCatId] = useState(categories[0]?.id);
  const [busy, setBusy] = useState(false);
  const receiptRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const receiptRequired = categories.find((c) => c.id === catId)?.receiptRequired ?? true;

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    setBusy(true);
    await shrinkPhotoInput(e.currentTarget);
    setBusy(false);
  }

  // The camera input has no name, so it isn't submitted: its shrunk photo is moved into the real receipt field.
  async function onSnap(e: React.ChangeEvent<HTMLInputElement>) {
    const cam = e.currentTarget;
    if (!cam.files?.length || !receiptRef.current) return;
    setBusy(true);
    await shrinkPhotoInput(cam);
    // Copy into a fresh list: sharing cam.files would be emptied by the reset below.
    const dt = new DataTransfer();
    for (const f of cam.files) dt.items.add(f);
    receiptRef.current.files = dt.files;
    // Non-bubbling: tells FileField to show the name without re-running onFile (the photo is already shrunk).
    receiptRef.current.dispatchEvent(new Event("change"));
    cam.value = "";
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
        {/* capture opens the rear camera straight away on phones; desktops just show a file picker. */}
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} aria-hidden onChange={onSnap} />
        <Button type="button" variant="outline" className="mb-2 w-full" onClick={() => cameraRef.current?.click()} disabled={busy}>
          <Icon name="camera" /> {t.snapReceipt}
        </Button>
        <FileField chooseLabel={t.chooseFile} noneLabel={t.noFile} ref={receiptRef} id="receipt" name="receipt" accept="image/*,application/pdf" onChange={onFile}
          required={receiptRequired} />
        <p className="mt-1 text-xs text-stone-500">{t.receiptHint}</p>
      </div>
      {state?.error && <p role="alert" className="text-sm text-red-700 lg:col-span-2">{state.error}</p>}
      <Button className="w-full lg:col-span-2" disabled={pending || busy}>{pending ? t.submitting : t.submit}</Button>
    </form>
  );
}
