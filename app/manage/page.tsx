import Link from "next/link";
import { count, eq } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { claim, leave, payrun } from "@/lib/schema";
import { lastMonth } from "@/lib/payroll-data";
import { Icon, type IconName } from "../icons";
import { Card } from "@/components/ui/card";
import { DeadlineBanner } from "../deadline-banner";
import { WhatsappForm } from "../whatsapp-form";
import { getAdminWhatsapp } from "@/lib/whatsapp-data";

export default async function ManagePage() {
  await requireAdmin();
  const db = getDb();
  const month = lastMonth();
  const [t, wa, [claims], [leaves], [run]] = await Promise.all([
    getT(),
    getAdminWhatsapp(),
    db.select({ n: count() }).from(claim).where(eq(claim.status, "pending")),
    db.select({ n: count() }).from(leave).where(eq(leave.status, "pending")),
    db.select({ status: payrun.status }).from(payrun).where(eq(payrun.month, month)),
  ]);

  const items: { href: string; label: string; icon: IconName; note?: string; alert?: boolean }[] = [
    { href: "/admin", label: t.allClaims, icon: "receipt", note: claims.n ? `${claims.n} ${t.pending.toLowerCase()}` : undefined, alert: claims.n > 0 },
    { href: "/admin/leave", label: t.allLeave, icon: "calendar", note: leaves.n ? `${leaves.n} ${t.pending.toLowerCase()}` : undefined, alert: leaves.n > 0 },
    { href: "/admin/attendance", label: t.attendance, icon: "clock" },
    { href: "/skylift", label: t.skylift, icon: "lift" },
    { href: "/admin/payroll", label: t.payroll, icon: "wallet", note: `${month}: ${run ? (run.status === "final" ? t.final : t.draft) : t.notStarted}`, alert: run?.status !== "final" },
    { href: "/admin/tax", label: t.taxTitle, icon: "percent" },
    { href: "/admin/ea", label: t.yearEnd, icon: "receipt" },
    { href: "/admin/staff", label: t.staff, icon: "users" },
    { href: "/admin/holidays", label: t.holidays, icon: "sun" },
    { href: "/admin/categories", label: t.categories, icon: "tag" },
  ];

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{t.tabManage}</h1>
      <DeadlineBanner />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((i) => (
          <li key={i.href}>
            <Card className="py-0 transition-shadow hover:ring-primary/40">
            <Link href={i.href} className="flex min-h-16 items-center gap-3 p-4 text-base">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-stone-100 text-stone-700"><Icon name={i.icon} /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{i.label}</span>
                {i.note && <span className={`block text-sm ${i.alert ? "font-medium text-amber-700" : "text-stone-500"}`}>{i.note}</span>}
              </span>
              <Icon name="chevronRight" className="size-4 text-stone-400" />
            </Link>
            </Card>
          </li>
        ))}
      </ul>
      <Card className="px-4 text-base"><WhatsappForm value={wa} t={t} /></Card>
    </div>
  );
}
