import { requireAdmin } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { AdminSidebar } from "./sidebar";

/** Admin works on desktop too: data-wide widens the page (see app/layout.tsx) and a section sidebar shows from lg up. */
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  const t = await getT();
  const links = [
    { href: "/admin", label: t.allClaims, icon: "receipt" },
    { href: "/admin/leave", label: t.allLeave, icon: "calendar" },
    { href: "/admin/payroll", label: t.payroll, icon: "wallet" },
    { href: "/admin/staff", label: t.staff, icon: "users" },
    { href: "/admin/holidays", label: t.holidays, icon: "sun" },
    { href: "/admin/categories", label: t.categories, icon: "tag" },
  ] as const;
  return (
    <div data-wide className="lg:grid lg:grid-cols-[13rem_minmax(0,1fr)] lg:items-start lg:gap-8">
      <AdminSidebar links={links} label={t.tabManage} />
      {children}
    </div>
  );
}
