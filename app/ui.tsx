import Link from "next/link";
import { Icon, type IconName } from "./icons";

export function BackLink({ href, label }: { href: string; label: string }) {
  return <Link href={href} className="back-link"><Icon name="chevronLeft" className="size-4" />{label}</Link>;
}

/** Empty list: say what's missing and, when there is one, offer the next step. */
export function EmptyState({ icon = "inbox", text, action }: { icon?: IconName; text: string; action?: { href: string; label: string } }) {
  return (
    <div className="card flex flex-col items-center gap-3 py-10 text-center text-stone-500">
      <span className="grid size-12 place-items-center rounded-full bg-stone-100 text-stone-400"><Icon name={icon} className="size-6" /></span>
      <p>{text}</p>
      {action && <Link href={action.href} className="btn-primary"><Icon name="plus" className="size-4" />{action.label}</Link>}
    </div>
  );
}
