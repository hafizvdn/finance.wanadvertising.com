"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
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
  const router = useRouter();
  const navRef = useRef<HTMLElement>(null);
  const hold = useRef<{ x0: number; x: number; timer: number } | null>(null);
  // drag: where the circle is while held, as a fraction of the bar's width. drop: the tab it was let go on,
  // shown until the new page loads. quiet: skip the pop-up animation when the circle arrives by dragging.
  const [drag, setDrag] = useState<number | null>(null);
  const [drop, setDrop] = useState<number | null>(null);
  const [quiet, setQuiet] = useState(false);
  const [seen, setSeen] = useState(path);
  if (seen !== path) { setSeen(path); setDrop(null); }

  const n = tabs.length;
  const found = tabs.findIndex((t) => t.match(path));
  const nearest = (f: number) => Math.min(n - 1, Math.max(0, Math.floor(f * n)));
  const at = drag !== null ? nearest(drag) : drop ?? found;
  const current = at >= 0 ? tabs[at] : null;
  const page = found >= 0 ? tabs[found] : null;

  const fraction = (clientX: number) => {
    const r = navRef.current?.getBoundingClientRect();
    if (!r) return 0.5;
    return Math.min((n - 0.5) / n, Math.max(0.5 / n, (clientX - r.left) / r.width));
  };
  const pickUp = () => {
    if (!hold.current) return;
    setDrag(fraction(hold.current.x));
    navigator.vibrate?.(8);
  };
  // Press and hold the circle (or start sliding it) to drag it along the bar; let go to open the nearest tab.
  const onDown = (e: PointerEvent<HTMLSpanElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    hold.current = { x0: e.clientX, x: e.clientX, timer: window.setTimeout(pickUp, 180) };
  };
  const onMove = (e: PointerEvent<HTMLSpanElement>) => {
    const h = hold.current;
    if (!h) return;
    h.x = e.clientX;
    if (drag !== null) setDrag(fraction(e.clientX));
    else if (Math.abs(e.clientX - h.x0) > 6) { window.clearTimeout(h.timer); pickUp(); }
  };
  const onUp = (e: PointerEvent<HTMLSpanElement>, cancelled = false) => {
    const h = hold.current;
    hold.current = null;
    if (h) window.clearTimeout(h.timer);
    if (drag === null) return;
    setDrag(null);
    const i = nearest(fraction(e.clientX));
    if (cancelled || i === found) return;
    setDrop(i);
    setQuiet(true);
    router.push(tabs[i].href);
  };

  // The bar has a round notch cut into its top edge above the active tab; a filled circle with that tab's icon
  // pops up into the notch. --notch-x / --notch-r (registered in globals.css) slide and close the notch smoothly.
  const x = drag ?? (Math.max(at, 0) + 0.5) / n;
  const notch = { "--notch-x": `${x * 100}%`, "--notch-r": current ? "2rem" : "0rem" } as CSSProperties;
  return (
    <nav ref={navRef} aria-label="Menu" style={notch}
      className={`nav-float ${drag !== null ? "nav-dragging" : ""} fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 mx-auto h-16 max-w-md print:hidden`}>
      <div aria-hidden="true" className="nav-bar absolute inset-0 rounded-[1.75rem]" />
      {current && page && (
        <span key={page.href} aria-hidden="true"
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={(e) => onUp(e)} onPointerCancel={(e) => onUp(e, true)}
          onContextMenu={(e) => e.preventDefault()}
          className={`nav-bubble ${quiet ? "" : "nav-pop"} absolute top-0 z-10 grid size-12 cursor-grab touch-none place-items-center rounded-full bg-primary text-primary-foreground shadow-md select-none [-webkit-touch-callout:none]`}>
          <span className="absolute inset-1 rounded-full border border-dashed border-current opacity-60" />
          <Icon name={current.icon} className="size-5" />
        </span>
      )}
      <ul className="relative flex h-full">
        {tabs.map((t) => {
          const active = t === current;
          return (
            <li key={t.href} className="flex-1">
              <Link href={t.href} aria-current={t === page ? "page" : undefined} onClick={() => setQuiet(false)}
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
