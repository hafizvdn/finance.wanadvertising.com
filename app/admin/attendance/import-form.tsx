"use client";

import { useActionState, useState } from "react";
import { FileField } from "../../file-field";
import { putFiles } from "../../snap-button";
import { importAttendance } from "@/lib/attendance-actions";
import { cardDaysToCsv, parseCardReport } from "@/lib/card-report";
import type { Dict } from "@/lib/i18n";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

/**
 * The machine's Card Report (.xls/.xlsx) is read here in the browser and swapped for a small CSV
 * (machine ID, date, in, out) before upload, so the Excel library never runs on the server (Worker size and CPU limits).
 */
async function cardReportToCsv(file: File) {
  const XLSX = await import("xlsx");
  const wb = XLSX.read(await file.arrayBuffer());
  const grid = wb.SheetNames.flatMap((n) => XLSX.utils.sheet_to_json<string[]>(wb.Sheets[n], { header: 1, raw: false, defval: "" }));
  const { staff, days } = parseCardReport(grid);
  return { staff, days, csv: cardDaysToCsv(days) };
}

export function ImportForm({ t }: { t: Dict }) {
  const [state, action, pending] = useActionState(importAttendance, undefined);
  const [note, setNote] = useState<{ ok?: string; error?: string }>({});
  const [busy, setBusy] = useState(false);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget, file = input.files?.[0];
    setNote({});
    if (!file || !/\.xlsx?$/i.test(file.name)) return;
    setBusy(true);
    try {
      const { staff, days, csv } = await cardReportToCsv(file);
      if (!days.length) { input.value = ""; setNote({ error: t.attCardNone }); return; }
      const dt = new DataTransfer();
      dt.items.add(new File([csv], file.name.replace(/\.xlsx?$/i, ".csv"), { type: "text/csv" }));
      putFiles(input, dt.files);
      setNote({ ok: `${t.attCardFound.replace("{staff}", String(staff.length)).replace("{days}", String(days.length))} ${staff.map((s) => `${s.name} (${s.machineId})`).join(", ")}` });
    } catch {
      input.value = "";
      setNote({ error: t.attCardNone });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form action={action} className="grid gap-3">
      <h2 className="font-semibold">{t.attImport}</h2>
      <div>
        <Label className="mb-2" htmlFor="att-file">{t.attImport}</Label>
        <FileField chooseLabel={t.chooseFile} noneLabel={t.noFile} id="att-file" name="file" required aria-describedby="att-help"
          accept=".xls,.xlsx,.csv,.txt,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          onChange={onFile} />
        <p id="att-help" className="mt-2 text-sm text-stone-500">{busy ? t.attCardReading : t.attCsvHelp}</p>
      </div>
      {note.ok && <p role="status" className="text-sm text-stone-700">{note.ok}</p>}
      {note.error && <p role="alert" className="text-sm text-red-700">{note.error}</p>}
      {state?.ok && <p role="status" className="text-sm text-emerald-700">{state.ok}</p>}
      {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <Button disabled={pending || busy}>{t.attImportBtn}</Button>
    </form>
  );
}
