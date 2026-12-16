"use client";

import { useActionState } from "react";
import { addJob, finishJob, startJob } from "@/lib/skylift-actions";
import type { Dict, Lang } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DateField } from "../date-field";
import { FormSelect } from "../form-select";
import { Icon } from "../icons";

function Status({ state }: { state: { ok?: string; error?: string } | undefined }) {
  return <>
    {state?.ok && <p role="status" className="text-sm text-emerald-700">{state.ok}</p>}
    {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
  </>;
}

/** Big Mula / Tamat button for the operator's own job; the note is optional. */
export function StartFinish({ running, t }: { running: boolean; t: Dict }) {
  const [state, action, pending] = useActionState(running ? finishJob : startJob, undefined);
  return (
    <form action={action} className="space-y-3">
      <div>
        <Label className="mb-2" htmlFor="sky-note">{running ? t.skyNoteFinish : t.skyNote}</Label>
        <Input id="sky-note" name="note" maxLength={200} autoComplete="off" placeholder={running ? "" : t.skyNotePlaceholder} />
      </div>
      <Button size="lg" variant={running ? "destructive" : "default"} disabled={pending} className="h-14 w-full text-base">
        <Icon name="clock" className="size-5" />{running ? t.skyFinish : t.skyStart}
      </Button>
      <Status state={state} />
    </form>
  );
}

/** Admin ends another operator's running job (they forgot to tap Tamat). */
export function FinishFor({ userId, t }: { userId: string; t: Dict }) {
  const [state, action, pending] = useActionState(finishJob, undefined);
  return (
    <form action={action} className="flex flex-col items-end gap-1">
      <input type="hidden" name="userId" value={userId} />
      <Button variant="outline" disabled={pending}>{t.skyFinishFor}</Button>
      <Status state={state} />
    </form>
  );
}

/** A job typed in afterwards. Admin picks the operator; an operator always logs for themself. */
export function AddJob({ t, lang, today, operators, me }: {
  t: Dict; lang: Lang; today: string; operators?: { id: string; name: string }[]; me: string;
}) {
  const [state, action, pending] = useActionState(addJob, undefined);
  return (
    <form action={action} className="grid gap-3 @sm:grid-cols-2">
      {operators && (
        <div className="@sm:col-span-2">
          <Label className="mb-2" htmlFor="sky-op">{t.skyOperator}</Label>
          <FormSelect id="sky-op" name="userId" defaultValue={operators.some((o) => o.id === me) ? me : operators[0]?.id}
            options={operators.map((o) => ({ value: o.id, label: o.name }))} />
        </div>
      )}
      <div className="@sm:col-span-2">
        <Label className="mb-2" htmlFor="sky-date">{t.date}</Label>
        <DateField id="sky-date" name="date" lang={lang} placeholder={t.pickDate} max={today} required />
      </div>
      <div>
        <Label className="mb-2" htmlFor="sky-start">{t.skyStartTime}</Label>
        <Input id="sky-start" name="start" type="time" required />
      </div>
      <div>
        <Label className="mb-2" htmlFor="sky-end">{t.skyEndTime}</Label>
        <Input id="sky-end" name="end" type="time" required />
      </div>
      <p className="text-xs text-stone-500 @sm:col-span-2">{t.skyEndHint}</p>
      <div className="@sm:col-span-2">
        <Label className="mb-2" htmlFor="sky-late-note">{t.skyNote}</Label>
        <Input id="sky-late-note" name="note" maxLength={200} autoComplete="off" />
      </div>
      <Button variant="outline" disabled={pending} className="@sm:col-span-2">{t.skyAdd}</Button>
      <div className="@sm:col-span-2"><Status state={state} /></div>
    </form>
  );
}
