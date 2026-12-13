"use client";

import { useActionState, useMemo, useRef, useState } from "react";
import { FileField } from "../../file-field";
import { applyLeave } from "@/lib/leave-actions";
import { countHalfDays, halfDaysToText, LEAVE_TYPES, NEEDS_DOC, type LeaveType } from "@/lib/leave";
import type { Dict, Lang } from "@/lib/i18n";
import { shrinkPhotoInput } from "../../shrink-photo";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button, buttonVariants } from "@/components/ui/button";
import { FormSelect } from "../../form-select";
import { DateField } from "../../date-field";
import { putFiles, SnapButton } from "../../snap-button";

export function LeaveForm({ t, lang, today, holidays }: { t: Dict; lang: Lang; today: string; holidays: string[] }) {
  const [state, action, pending] = useActionState(applyLeave, undefined);
  const [type, setType] = useState<LeaveType>("annual");
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(today);
  const [half, setHalf] = useState<"" | "am" | "pm">("");
  const [busy, setBusy] = useState(false);
  const docRef = useRef<HTMLInputElement>(null);
  const single = start === end;
  // Same rule the server uses, shown live so staff see the day count before submitting.
  const days = useMemo(
    () => countHalfDays(type, start, end || start, single && half ? half : null, new Set(holidays)),
    [type, start, end, half, single, holidays],
  );
  const needsDoc = NEEDS_DOC.includes(type);

  return (
    <form action={action} className="grid gap-4 lg:grid-cols-2">
      <div>
        <Label className="mb-2" htmlFor="type">{t.leaveType}</Label>
        <FormSelect id="type" name="type" value={type} onValueChange={(v) => setType(v as LeaveType)}
          options={LEAVE_TYPES.map((x) => ({ value: x, label: t[`lt_${x}`] }))} />
        {type === "emergency" && <p className="mt-1 text-xs text-stone-500">{t.emergencyHint}</p>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="mb-2" htmlFor="start">{t.from}</Label>
          <DateField id="start" name="start" lang={lang} placeholder={t.pickDate} value={start} required
            onChange={(v) => { setStart(v); if (v > end) setEnd(v); }} />
        </div>
        <div>
          <Label className="mb-2" htmlFor="end">{t.to}</Label>
          <DateField id="end" name="end" lang={lang} placeholder={t.pickDate} value={end} min={start} required onChange={setEnd} />
        </div>
      </div>
      {single && (
        <fieldset>
          <legend className="mb-2 text-sm font-medium">{t.halfDay}</legend>
          <div className="flex gap-2">
            {([["", t.halfNone], ["am", t.halfAm], ["pm", t.halfPm]] as const).map(([v, label]) => (
              // Radio styled as a button; the ring shows keyboard focus on the hidden input.
              <label key={v} className={buttonVariants({ variant: half === v ? "default" : "outline", className: "flex-1 has-focus-visible:ring-3 has-focus-visible:ring-ring/50" })}>
                <input type="radio" name="half" value={v} checked={half === v} onChange={() => setHalf(v)} className="sr-only" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div>
        <Label className="mb-2" htmlFor="reason">{t.reason}</Label>
        <Input id="reason" name="reason" maxLength={500}  required />
      </div>
      <div>
        <Label className="mb-2" htmlFor="doc">{t.mcDoc}{needsDoc ? "" : ` (${t.optional})`}</Label>
        <SnapButton onPhoto={(f) => putFiles(docRef.current, f)} label={t.snapMc} disabled={busy} onBusy={setBusy} />
        <FileField chooseLabel={t.chooseFile} noneLabel={t.noFile} ref={docRef} id="doc" name="doc" accept="image/*,application/pdf" required={needsDoc}
          onChange={async (e) => { setBusy(true); await shrinkPhotoInput(e.currentTarget); setBusy(false); }} />
      </div>
      <p className="text-sm lg:col-span-2" aria-live="polite">
        {t.days}: <strong className="tabular-nums">{halfDaysToText(days)}</strong>
      </p>
      {state?.error && <p role="alert" className="text-sm text-red-700 lg:col-span-2">{state.error}</p>}
      <Button className="w-full lg:col-span-2" disabled={pending || busy || days === 0}>{pending ? t.submitting : t.submit}</Button>
    </form>
  );
}
