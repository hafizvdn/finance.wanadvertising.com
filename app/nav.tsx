"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons";

type Tab = { href: string; label: string; icon: IconName; match: (p: string) => boolean };

/** Bottom tab bar on phones (md+ uses the sidebar in sidebar.tsx). Admin pages live under "Urus"; skylift operators get a Skylift tab. */
export function Nav({ labels, isAdmin, skylift }: { labels: { claims: string; leave: string; pay: string; manage: string; skylift: string }; isAdmin: boolean; skylift: boolean }) {
  const path = usePathname();
  const tabs: Tab[] = [
    { href: "/", label: labels.claims, icon: "receipt", match: (p) => p === "/" || p.startsWith("/claims") },
    { href: "/leave", label: labels.leave, icon: "calendar", match: (p) => p.startsWith("/leave") },
    { href: "/payslips", label: labels.pay, icon: "wallet", match: (p) => p.startsWith("/payslips") },
    ...(skylift ? [{ href: "/skylift", label: labels.skylift, icon: "lift" as const, match: (p: string) => p.startsWith("/skylift") }] : []),
    ...(isAdmin ? [{ href: "/manage", label: labels.manage, icon: "grid" as const, match: (p: string) => p.startsWith("/manage") || p.startsWith("/admin") }] : []),
  ];
  return (
    <nav aria-label="Menu"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-stone-200 bg-card pb-[env(safe-area-inset-bottom)] md:static md:border-0 md:bg-transparent md:pb-0 print:hidden">
      <ul className="mx-auto flex max-w-3xl md:gap-1">
        {tabs.map((t) => {
          const active = t.match(path);
          return (
            <li key={t.href} className="flex-1 md:flex-none">
              <Link href={t.href} aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium transition-colors md:min-h-10 md:flex-row md:gap-2 md:rounded-lg md:px-3 md:text-sm ${
                  active ? "text-emerald-700 md:bg-emerald-50" : "text-stone-500 hover:text-stone-900 md:hover:bg-stone-100"}`}>
                <Icon name={t.icon} className="size-6 md:size-4" />
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
