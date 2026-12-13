// Pure year-end rules (no DB): Borang EA / CP8D totals. Money in sen.

export type Totals = { grossSen: number; epfSen: number; socsoSen: number; eisSen: number; pcbSen: number };
export const ZERO: Totals = { grossSen: 0, epfSen: 0, socsoSen: 0, eisSen: 0, pcbSen: 0 };
const KEYS = Object.keys(ZERO) as (keyof Totals)[];

/** Field-by-field sum; missing parts count as zero. */
export function addTotals(...parts: (Partial<Totals> | null | undefined)[]): Totals {
  return Object.fromEntries(KEYS.map((k) => [k, parts.reduce((n, p) => n + (p?.[k] ?? 0), 0)])) as Totals;
}

export const isEmpty = (t: Totals) => KEYS.every((k) => t[k] === 0);

/** Staff see their EA once the year is over (EA is due 28 Feb of the next year). Admins see it any time. */
export const staffCanSeeEa = (year: number, todayIso: string) => year < Number(todayIso.slice(0, 4));

/** Default year on the admin page: last year in Jan-Mar (EA and Borang E season), otherwise this year. */
export const defaultEaYear = (todayIso: string) => Number(todayIso.slice(0, 4)) - (Number(todayIso.slice(5, 7)) <= 3 ? 1 : 0);
