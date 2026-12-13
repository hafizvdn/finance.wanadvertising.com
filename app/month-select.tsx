import type { Lang } from "@/lib/i18n";
import { FormSelect } from "./form-select";

/** "2026-11" → "November 2026" in the app language (the native month picker follows the browser instead). */
export function monthLabel(month: string, lang: Lang) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString(lang === "ms" ? "ms-MY" : "en-MY", { month: "long", year: "numeric", timeZone: "UTC" });
}

/** Month dropdown, newest first: from `ahead` months after today back over `back` months. Keeps `value` if older. */
export function MonthSelect({ id, name, value, lang, back = 24, ahead = 1, empty }: {
  id: string; name: string; value?: string; lang: Lang; back?: number; ahead?: number; empty?: string;
  /** Kept for callers; always satisfied, since without `empty` a month is always selected. */
  required?: boolean;
}) {
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kuala_Lumpur" }));
  const months: string[] = [];
  for (let i = -ahead; i <= back; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  if (value && !months.includes(value)) months.push(value);
  return (
    // No value: the empty option if there is one, else the first month (as a native select would).
    <FormSelect id={id} name={name} defaultValue={value ?? (empty !== undefined ? "" : undefined)} className="min-w-44"
      options={[...(empty !== undefined ? [{ value: "", label: empty }] : []), ...months.map((m) => ({ value: m, label: monthLabel(m, lang) }))]} />
  );
}
