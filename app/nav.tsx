"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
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
  // While the circle is held, the finger position goes straight onto the nav's --notch-x in an animation frame,
  // so React doesn't re-render on every move. React only hears about it when the nearest tab changes.
  const hold = useRef<{ x0: number; x: number; timer: number; frame: number; left: number; width: number; hover: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [hover, setHover] = useState(0);
  // drop: the tab it was let go on, shown until the new page loads. quiet: skip the pop-up animation when the
  // circle arrives by dragging.
  const [drop, setDrop] = useState<number | null>(null);
  const [quiet, setQuiet] = useState(false);
  const [seen, setSeen] = useState(path);
  if (seen !== path) { setSeen(path); setDrop(null); }

  const n = tabs.length;
  const found = tabs.findIndex((t) => t.match(path));
  const nearest = (f: number) => Math.min(n - 1, Math.max(0, Math.floor(f * n)));
  const at = dragging ? hover : drop ?? found;
  const current = at >= 0 ? tabs[at] : null;
  const page = found >= 0 ? tabs[found] : null;
  // Resting spot for the circle. Not tied to `hover`, so React leaves --notch-x alone while a drag is on.
  const rest = `${((Math.max(drop ?? found, 0) + 0.5) / n) * 100}%`;

  // React only rewrites --notch-x when its own value changes, so after a drag put the resting spot back by hand.
  // Done in the same commit that drops .nav-dragging, so the spring transition carries the circle there.
  useLayoutEffect(() => {
    if (!dragging) navRef.current?.style.setProperty("--notch-x", rest);
  }, [dragging, rest]);

  const fraction = (h: { x: number; left: number; width: number }) =>
    Math.min((n - 0.5) / n, Math.max(0.5 / n, (h.x - h.left) / h.width));
  const follow = () => {
    const h = hold.current;
    if (!h) return;
    h.frame = 0;
    const f = fraction(h);
    navRef.current?.style.setProperty("--notch-x", `${f * 100}%`);
    const i = nearest(f);
    if (i !== h.hover) { h.hover = i; setHover(i); }
  };
  const pickUp = () => {
    const h = hold.current;
    const r = navRef.current?.getBoundingClientRect();
    if (!h || !r) return;
    h.timer = 0;
    h.left = r.left;
    h.width = r.width;
    h.hover = nearest(fraction(h));
    setHover(h.hover);
    setDragging(true);
    follow();
    navigator.vibrate?.(8);
  };
  // Press and hold the circle (or start sliding it) to drag it along the bar; let go to open the nearest tab.
  const onDown = (e: PointerEvent<HTMLSpanElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    hold.current = { x0: e.clientX, x: e.clientX, timer: window.setTimeout(pickUp, 180), frame: 0, left: 0, width: 1, hover: -1 };
  };
  const onMove = (e: PointerEvent<HTMLSpanElement>) => {
    const h = hold.current;
    if (!h) return;
    h.x = e.clientX;
    if (h.timer) {
      if (Math.abs(h.x - h.x0) > 6) { window.clearTimeout(h.timer); pickUp(); }
    } else if (!h.frame) {
      h.frame = requestAnimationFrame(follow);
    }
  };
  const onUp = (e: PointerEvent<HTMLSpanElement>, cancelled = false) => {
    const h = hold.current;
    hold.current = null;
    if (!h) return;
    if (h.timer) { window.clearTimeout(h.timer); return; }
    if (h.frame) cancelAnimationFrame(h.frame);
    h.x = e.clientX;
    const i = nearest(fraction(h));
    setDragging(false);
    if (cancelled || i === found) return;
    setDrop(i);
    setQuiet(true);
    router.push(tabs[i].href);
  };

  // The bar has a round notch cut into its top edge above the active tab; a filled circle with that tab's icon
  // pops up into the notch. --notch-x / --notch-r (registered in globals.css) slide and close the notch smoothly.
  const notch = { "--notch-x": rest, "--notch-r": current ? "2rem" : "0rem" } as CSSProperties;
  return (
    <nav ref={navRef} aria-label="Menu" style={notch}
      className={`nav-float ${dragging ? "nav-dragging" : ""} fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 mx-auto h-16 max-w-md print:hidden`}>
      <div aria-hidden="true" className="nav-bar absolute inset-0 rounded-[1.75rem]" />
      {current && page && (
        <span aria-hidden="true" className="nav-track pointer-events-none absolute inset-x-0 top-0 z-10 h-0">
          <span key={page.href}
            onPointerDown={onDown} onPointerMove={onMove} onPointerUp={(e) => onUp(e)} onPointerCancel={(e) => onUp(e, true)}
            onContextMenu={(e) => e.preventDefault()}
            className={`nav-bubble ${quiet ? "" : "nav-pop"} pointer-events-auto absolute top-0 left-0 grid size-12 cursor-grab touch-none place-items-center rounded-full bg-primary text-primary-foreground shadow-md select-none [-webkit-touch-callout:none]`}>
            <span className="absolute inset-1 rounded-full border border-dashed border-current opacity-60" />
            <Icon name={current.icon} className="size-5" />
          </span>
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
