// Pure year-end rules (no DB): Borang EA / CP8D totals. Money in sen.

// netSen: payslips only (manual year totals have no net); shown as YTD on the payslip.
export type Totals = { grossSen: number; epfSen: number; socsoSen: number; eisSen: number; pcbSen: number; netSen: number };
export const ZERO: Totals = { grossSen: 0, epfSen: 0, socsoSen: 0, eisSen: 0, pcbSen: 0, netSen: 0 };
const KEYS = Object.keys(ZERO) as (keyof Totals)[];

/** Field-by-field sum; missing parts count as zero. */
export function addTotals(...parts: (Partial<Totals> | null | undefined)[]): Totals {
  return Object.fromEntries(KEYS.map((k) => [k, parts.reduce((n, p) => n + (p?.[k] ?? 0), 0)])) as Totals;
}

/**
 * Year-to-date per staff: payslip sums plus manual totals (months outside the app).
 * shortcut: manual totals count whole, so they must cover months before the first app month; store per month if that changes.
 */
export function mergeYear(slips: (Partial<Totals> & { userId: string })[], manual: (Partial<Totals> & { userId: string })[]) {
  const ids = new Set([...slips.map((s) => s.userId), ...manual.map((m) => m.userId)]);
  return new Map([...ids].map((id) => {
    const fromSlips = addTotals(slips.find((s) => s.userId === id));
    const m = manual.find((x) => x.userId === id);
    const fromManual: Totals | null = m ? addTotals(m) : null;
    return [id, { fromSlips, manual: fromManual, total: addTotals(fromSlips, fromManual) }];
  }));
}

export const isEmpty = (t: Totals) => KEYS.every((k) => t[k] === 0);

/** Staff see their EA once the year is over (EA is due 28 Feb of the next year). Admins see it any time. */
export const staffCanSeeEa = (year: number, todayIso: string) => year < Number(todayIso.slice(0, 4));

/** Default year on the admin page: last year in Jan-Mar (EA and Borang E season), otherwise this year. */
export const defaultEaYear = (todayIso: string) => Number(todayIso.slice(0, 4)) - (Number(todayIso.slice(5, 7)) <= 3 ? 1 : 0);
