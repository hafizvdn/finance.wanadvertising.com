import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon, type IconName } from "./icons";

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Button asChild variant="ghost" className="-ml-3 text-muted-foreground">
      <Link href={href}><Icon name="chevronLeft" className="size-4" />{label}</Link>
    </Button>
  );
}

/** Empty list: say what's missing and, when there is one, offer the next step. */
export function EmptyState({ icon = "inbox", text, action }: { icon?: IconName; text: string; action?: { href: string; label: string } }) {
  return (
    <Card className="items-center gap-3 px-4 py-10 text-center text-base text-muted-foreground">
      <span className="grid size-12 place-items-center rounded-full bg-muted text-stone-400"><Icon name={icon} className="size-6" /></span>
      <p>{text}</p>
      {action && (
        <Button asChild>
          <Link href={action.href}><Icon name="plus" className="size-4" />{action.label}</Link>
        </Button>
      )}
    </Card>
  );
}

/** Main column + side column from lg up (admin desktop); stacked on phones. Side forms use @sm: so they size to the column. */
export function Split({ children, aside }: { children: React.ReactNode; aside: React.ReactNode }) {
  return (
    <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-6 lg:space-y-0">
      <div className="min-w-0 space-y-4">{children}</div>
      <aside className="@container min-w-0 space-y-4">{aside}</aside>
    </div>
  );
}
