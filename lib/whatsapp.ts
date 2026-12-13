/** Pure: turns what an admin types into the digits wa.me wants (country code, no +). Null = not a usable number. */
export function cleanWhatsapp(input: string): string | null {
  let d = input.replace(/[\s\-()+.]/g, "");
  if (!/^\d+$/.test(d)) return null;
  if (d.startsWith("0")) d = "60" + d.slice(1); // Malaysian local format 012-345 6789
  return d.length >= 9 && d.length <= 15 ? d : null;
}
