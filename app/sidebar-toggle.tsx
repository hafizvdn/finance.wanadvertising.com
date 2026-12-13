"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "./icons";

/**
 * Collapses the desktop sidebar to icons only. The state lives in the `sidebar` cookie, so the server renders
 * <html data-sidebar="collapsed"> on the next page load and there is no flash; the `sb-collapsed:` variant
 * (globals.css) styles everything off that attribute.
 */
export function SidebarToggle({ collapsed: initial, labels, logo }: {
  collapsed: boolean; labels: { collapse: string; expand: string }; logo: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(initial);
  function toggle() {
    const next = !collapsed;
    setCollapsed(next);
    if (next) document.documentElement.dataset.sidebar = "collapsed";
    else delete document.documentElement.dataset.sidebar;
    document.cookie = `sidebar=${next ? "collapsed" : "open"}; path=/; max-age=31536000; samesite=lax`;
  }
  const label = collapsed ? labels.expand : labels.collapse;
  return (
    <Button variant="ghost" size="icon" className="shrink-0 text-muted-foreground" onClick={toggle}
      aria-label={label} title={label} aria-expanded={!collapsed} aria-controls="app-sidebar">
      {/* Open: panel icon. Collapsed: the logo, so clicking the logo opens the menu again. CSS-driven, no flash on load. */}
      <Icon name="panelLeft" className="size-5 sb-collapsed:hidden" />
      <span className="hidden sb-collapsed:block">{logo}</span>
    </Button>
  );
}
