"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons";

type L = { href: string; label: string; icon: IconName };

function Item({ l, active }: { l: L; active: boolean }) {
  return (
    <li>
      <Link href={l.href} aria-current={active ? "page" : undefined} title={l.label}
        className={`flex min-h-10 items-center gap-3 overflow-hidden whitespace-nowrap rounded-lg px-3 text-sm font-medium transition-colors ${
          active ? "bg-emerald-50 text-emerald-700" : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"}`}>
        <Icon name={l.icon} className="size-4 shrink-0" />
        {/* Collapsed: the label fades and is clipped; icons never move (64px = icon centred). Screen readers still read it. */}
        <span className="truncate transition-opacity duration-200 sb-collapsed:opacity-0">{l.label}</span>
      </Link>
    </li>
  );
}

/** Left sidebar from md up (phones use the bottom tab bar in nav.tsx). Admins also get the admin sections. */
export function Sidebar({ main, admin, adminLabel, children }: { main: L[]; admin: L[]; adminLabel: string; children: React.ReactNode }) {
  const path = usePathname();
  const mainActive = (h: string) => (h === "/" ? path === "/" || path.startsWith("/claims") : path.startsWith(h));
  const adminActive = (h: string) => (h === "/admin" ? path === "/admin" : path.startsWith(h));
  // Only the menu scrolls; the profile/theme/language/log-out row below stays pinned to the bottom.
  return (
    <>
    <nav aria-label="Menu" className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto no-scrollbar px-3 py-4">
      <ul className="space-y-1">{main.map((l) => <Item key={l.href} l={l} active={mainActive(l.href)} />)}</ul>
      {admin.length > 0 && (
        <div>
          <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wide whitespace-nowrap text-stone-500 transition-opacity duration-200 sb-collapsed:opacity-0">{adminLabel}</p>
          <ul className="space-y-1">{admin.map((l) => <Item key={l.href} l={l} active={adminActive(l.href)} />)}</ul>
        </div>
      )}
    </nav>
    <div className="flex shrink-0 items-center gap-1 border-t border-stone-200 px-3 py-3">{children}</div>
    </>
  );
}
