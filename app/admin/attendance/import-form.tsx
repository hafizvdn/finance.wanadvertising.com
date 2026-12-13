"use client";

import { useActionState } from "react";
import { FileField } from "../../file-field";
import { importAttendance } from "@/lib/attendance-actions";
import type { Dict } from "@/lib/i18n";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

export function ImportForm({ t }: { t: Dict }) {
  const [state, action, pending] = useActionState(importAttendance, undefined);
  return (
    <form action={action} className="grid gap-3">
      <h2 className="font-semibold">{t.attImport}</h2>
      <div>
        <Label className="mb-2" htmlFor="att-file">{t.attImport}</Label>
        <FileField chooseLabel={t.chooseFile} noneLabel={t.noFile} id="att-file" name="file" accept=".csv,.txt,text/csv" required aria-describedby="att-help" />
        <p id="att-help" className="mt-2 text-sm text-stone-500">{t.attCsvHelp}</p>
      </div>
      {state?.ok && <p role="status" className="text-sm text-emerald-700">{state.ok}</p>}
      {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <Button disabled={pending}>{t.attImportBtn}</Button>
    </form>
  );
}
