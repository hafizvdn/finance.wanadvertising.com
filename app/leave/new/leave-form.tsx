"use client";

import { useActionState, useMemo, useState } from "react";
import { applyLeave } from "@/lib/leave-actions";
import { countHalfDays, halfDaysToText, LEAVE_TYPES, NEEDS_DOC, type LeaveType } from "@/lib/leave";
import type { Dict } from "@/lib/i18n";
import { shrinkPhotoInput } from "../../shrink-photo";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Button, buttonVariants } from "@/components/ui/button";

export function LeaveForm({ t, today, holidays }: { t: Dict; today: string; holidays: string[] }) {
  const [state, action, pending] = useActionState(applyLeave, undefined);
  const [type, setType] = useState<LeaveType>("annual");
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(today);
  const [half, setHalf] = useState<"" | "am" | "pm">("");
  const [busy, setBusy] = useState(false);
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
        <NativeSelect id="type" name="type" className="w-full" value={type} onChange={(e) => setType(e.target.value as LeaveType)}>
          {LEAVE_TYPES.map((x) => <NativeSelectOption key={x} value={x}>{t[`lt_${x}`]}</NativeSelectOption>)}
        </NativeSelect>
        {type === "emergency" && <p className="mt-1 text-xs text-stone-500">{t.emergencyHint}</p>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="mb-2" htmlFor="start">{t.from}</Label>
          <Input id="start" name="start" type="date"  value={start} required
            onChange={(e) => { setStart(e.target.value); if (e.target.value > end) setEnd(e.target.value); }} />
        </div>
        <div>
          <Label className="mb-2" htmlFor="end">{t.to}</Label>
          <Input id="end" name="end" type="date"  value={end} min={start} required onChange={(e) => setEnd(e.target.value)} />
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
        <Input id="doc" name="doc" type="file" accept="image/*,application/pdf" required={needsDoc}
          onChange={async (e) => { setBusy(true); await shrinkPhotoInput(e.currentTarget); setBusy(false); }}
          className="file:mr-3 file:rounded file:border-0 file:bg-stone-100 file:px-3 file:py-1" />
      </div>
      <p className="text-sm lg:col-span-2" aria-live="polite">
        {t.days}: <strong className="tabular-nums">{halfDaysToText(days)}</strong>
      </p>
      {state?.error && <p role="alert" className="text-sm text-red-700 lg:col-span-2">{state.error}</p>}
      <Button className="w-full lg:col-span-2" disabled={pending || busy || days === 0}>{pending ? t.submitting : t.submit}</Button>
    </form>
  );
}
