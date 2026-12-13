import { Skeleton } from "@/components/ui/skeleton";
import { getT } from "@/lib/i18n";

// Loading placeholders shown by loading.tsx files while a page's data loads. Shapes follow the real pages.

async function Shell({ children }: { children: React.ReactNode }) {
  const t = await getT();
  return (
    <div role="status" aria-busy="true" className="space-y-5">
      <span className="sr-only">{t.loading}</span>
      {children}
    </div>
  );
}

const Title = () => <Skeleton className="h-8 w-48" />;

/** Most pages: a title, an action button and a card of rows. */
export function ListSkeleton() {
  return (
    <Shell>
      <div className="flex items-center justify-between gap-4"><Title /><Skeleton className="h-11 w-32" /></div>
      <div className="divide-y rounded-xl border bg-card">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-3 p-4">
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
            </div>
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
        ))}
      </div>
    </Shell>
  );
}

/** One record: a title and label/value lines (claim, leave, payslip, staff, payrun). */
export function DetailSkeleton() {
  return (
    <Shell>
      <Skeleton className="h-5 w-24" />
      <Title />
      <div className="space-y-4 rounded-xl border bg-card p-5">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex justify-between gap-4">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-4 w-24" />
          </div>
        ))}
      </div>
      <Skeleton className="h-11 w-full sm:w-48" />
    </Shell>
  );
}

/** New claim / apply leave: labelled fields and a submit button. */
export function FormSkeleton() {
  return (
    <Shell>
      <Title />
      <div className="space-y-5 rounded-xl border bg-card p-5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-11 w-full" />
          </div>
        ))}
        <Skeleton className="h-11 w-full" />
      </div>
    </Shell>
  );
}
