"use client";

import { useActionState, useMemo, useState } from "react";
import { applyLeave } from "@/lib/leave-actions";
import { countHalfDays, halfDaysToText, LEAVE_TYPES, NEEDS_DOC, type LeaveType } from "@/lib/leave";
import type { Dict } from "@/lib/i18n";
import { shrinkPhotoInput } from "../../shrink-photo";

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
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="type">{t.leaveType}</label>
        <select id="type" name="type" className="input" value={type} onChange={(e) => setType(e.target.value as LeaveType)}>
          {LEAVE_TYPES.map((x) => <option key={x} value={x}>{t[`lt_${x}`]}</option>)}
        </select>
        {type === "emergency" && <p className="mt-1 text-xs text-stone-500">{t.emergencyHint}</p>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="start">{t.from}</label>
          <input id="start" name="start" type="date" className="input" value={start} required
            onChange={(e) => { setStart(e.target.value); if (e.target.value > end) setEnd(e.target.value); }} />
        </div>
        <div>
          <label className="label" htmlFor="end">{t.to}</label>
          <input id="end" name="end" type="date" className="input" value={end} min={start} required onChange={(e) => setEnd(e.target.value)} />
        </div>
      </div>
      {single && (
        <fieldset>
          <legend className="label">{t.halfDay}</legend>
          <div className="flex gap-2">
            {([["", t.halfNone], ["am", t.halfAm], ["pm", t.halfPm]] as const).map(([v, label]) => (
              <label key={v} className={`btn-ghost flex-1 cursor-pointer ${half === v ? "border-emerald-600 bg-emerald-50" : ""}`}>
                <input type="radio" name="half" value={v} checked={half === v} onChange={() => setHalf(v)} className="sr-only" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <div>
        <label className="label" htmlFor="reason">{t.reason}</label>
        <input id="reason" name="reason" maxLength={500} className="input" required />
      </div>
      <div>
        <label className="label" htmlFor="doc">{t.mcDoc}{needsDoc ? "" : ` (${t.optional})`}</label>
        <input id="doc" name="doc" type="file" accept="image/*,application/pdf" required={needsDoc}
          onChange={async (e) => { setBusy(true); await shrinkPhotoInput(e.currentTarget); setBusy(false); }}
          className="input file:mr-3 file:rounded file:border-0 file:bg-stone-100 file:px-3 file:py-1" />
      </div>
      <p className="text-sm" aria-live="polite">
        {t.days}: <strong className="tabular-nums">{halfDaysToText(days)}</strong>
      </p>
      {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending || busy || days === 0}>{pending ? t.submitting : t.submit}</button>
    </form>
  );
}
