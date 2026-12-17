"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CSSProperties } from "react";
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
  const at = tabs.findIndex((t) => t.match(path));
  const current = at >= 0 ? tabs[at] : null;
  // The bar has a round notch cut into its top edge above the active tab; a filled circle with that tab's icon
  // pops up into the notch. --notch-x / --notch-r (registered in globals.css) slide and close the notch smoothly.
  const notch = { "--notch-x": `${((Math.max(at, 0) + 0.5) / tabs.length) * 100}%`, "--notch-r": current ? "1.875rem" : "0rem" } as CSSProperties;
  return (
    <nav aria-label="Menu" style={notch}
      className="nav-float fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 mx-auto h-16 max-w-md print:hidden">
      <div aria-hidden="true" className="nav-bar absolute inset-0 rounded-[1.75rem] bg-card" />
      {current && (
        <span key={current.href} aria-hidden="true"
          className="nav-bubble pointer-events-none absolute top-0 z-10 grid size-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-md">
          <span className="absolute inset-1 rounded-full border border-dashed border-current opacity-60" />
          <Icon name={current.icon} className="size-5" />
        </span>
      )}
      <ul className="relative flex h-full">
        {tabs.map((t) => {
          const active = t === current;
          return (
            <li key={t.href} className="flex-1">
              <Link href={t.href} aria-current={active ? "page" : undefined}
                className={`flex h-full flex-col items-center justify-center transition-colors active:scale-95 ${
                  active ? "justify-end pb-2.5 text-stone-900" : "text-stone-500 hover:text-stone-900"}`}>
                {active ? (
                  <span className="text-[10px] font-semibold tracking-[0.15em] uppercase">{t.label}</span>
                ) : (
                  <>
                    <Icon name={t.icon} className="size-6" />
                    <span className="sr-only">{t.label}</span>
                  </>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
