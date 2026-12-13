import type { Lang } from "@/lib/i18n";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

/** "2026-11" → "November 2026" in the app language (the native month picker follows the browser instead). */
export function monthLabel(month: string, lang: Lang) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString(lang === "ms" ? "ms-MY" : "en-MY", { month: "long", year: "numeric", timeZone: "UTC" });
}

/** Month dropdown, newest first: from `ahead` months after today back over `back` months. Keeps `value` if older. */
export function MonthSelect({ id, name, value, lang, back = 24, ahead = 1, empty, required }: {
  id: string; name: string; value?: string; lang: Lang; back?: number; ahead?: number; empty?: string; required?: boolean;
}) {
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Kuala_Lumpur" }));
  const months: string[] = [];
  for (let i = -ahead; i <= back; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  if (value && !months.includes(value)) months.push(value);
  return (
    <NativeSelect id={id} name={name} defaultValue={value ?? ""} required={required} className="min-w-44">
      {empty !== undefined && <NativeSelectOption value="">{empty}</NativeSelectOption>}
      {months.map((m) => <NativeSelectOption key={m} value={m}>{monthLabel(m, lang)}</NativeSelectOption>)}
    </NativeSelect>
  );
}
