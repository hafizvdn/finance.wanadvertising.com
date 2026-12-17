"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons";

type Tab = { href: string; label: string; icon: IconName; match: (p: string) => boolean };

/** Floating bottom tab bar on phones (md+ uses the sidebar in sidebar.tsx). Admin pages live under "Urus"; skylift operators get a Skylift tab. */
export function Nav({ labels, isAdmin, skylift }: { labels: { claims: string; leave: string; pay: string; manage: string; skylift: string }; isAdmin: boolean; skylift: boolean }) {
  const path = usePathname();
  const tabs: Tab[] = [
    { href: "/", label: labels.claims, icon: "receipt", match: (p) => p === "/" || p.startsWith("/claims") },
    { href: "/leave", label: labels.leave, icon: "calendar", match: (p) => p.startsWith("/leave") },
    { href: "/payslips", label: labels.pay, icon: "wallet", match: (p) => p.startsWith("/payslips") },
    ...(skylift ? [{ href: "/skylift", label: labels.skylift, icon: "lift" as const, match: (p: string) => p.startsWith("/skylift") }] : []),
    ...(isAdmin ? [{ href: "/manage", label: labels.manage, icon: "grid" as const, match: (p: string) => p.startsWith("/manage") || p.startsWith("/admin") }] : []),
  ];
  // Floating pill above the bottom edge; clears the iPhone home bar (viewportFit "cover" in layout).
  // The active tab sits a notch higher and hops up when it becomes active (nav-hop in globals.css).
  return (
    <nav aria-label="Menu"
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 mx-auto max-w-md rounded-full border border-stone-200 bg-card/90 p-1.5 shadow-lg shadow-stone-900/10 backdrop-blur print:hidden">
      <ul className="flex gap-1">
        {tabs.map((t) => {
          const active = t.match(path);
          return (
            <li key={t.href} className="flex-1">
              <Link href={t.href} aria-current={active ? "page" : undefined}
                className={`flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-medium leading-tight transition-[color,background-color,scale] active:scale-95 ${
                  active ? "nav-hop -translate-y-1 bg-emerald-50 text-emerald-700 shadow-md shadow-emerald-900/15" : "text-stone-500 hover:text-stone-900 active:bg-stone-100"}`}>
                <Icon name={t.icon} className="size-5" />
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
