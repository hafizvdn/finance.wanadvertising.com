"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "../icons";

export function AdminSidebar({ links, label }: { links: readonly { href: string; label: string; icon: IconName }[]; label: string }) {
  const path = usePathname();
  return (
    <nav aria-label={label} className="sticky top-20 hidden lg:block print:hidden">
      <ul className="space-y-1">
        {links.map((l) => {
          const active = l.href === "/admin" ? path === "/admin" : path.startsWith(l.href);
          return (
            <li key={l.href}>
              <Link href={l.href} aria-current={active ? "page" : undefined}
                className={`flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                  active ? "bg-emerald-50 text-emerald-700" : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"}`}>
                <Icon name={l.icon} className="size-4" />{l.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
