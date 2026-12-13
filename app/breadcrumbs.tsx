"use client";

import { Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";

/** Path segments that aren't pages themselves: link to the list they belong to. */
const PARENT: Record<string, string> = { "/claims": "/", "/payslips/ea": "/payslips" };

/**
 * Trail built from the URL. `labels` maps a path to its name ("*" = name for long ids).
 * Admin pages sit under Manage. Shown only on md+ (phones have BackLink) and only when there is a parent.
 */
export function Breadcrumbs({ labels }: { labels: Record<string, string> }) {
  const path = usePathname();
  const segs = path.split("/").filter(Boolean);
  const crumbs = segs.map((s, i) => {
    const href = "/" + segs.slice(0, i + 1).join("/");
    // Unknown segments: claim/leave numbers as "#12", months and EA years as-is, long user ids as "Details".
    const raw = decodeURIComponent(s), label = labels[href] ?? (/^\d+$/.test(raw) && !href.startsWith("/payslips/ea/") ? `#${raw}` : raw.length > 12 ? labels["*"] : raw);
    return { href: PARENT[href] ?? href, label };
  });
  // "/admin" is the All Claims page, not a parent of the other admin pages: those sit directly under Manage.
  if (segs[0] === "admin") crumbs.splice(0, segs.length > 1 ? 1 : 0, { href: "/manage", label: labels["/manage"] });
  if (crumbs.length < 2) return null;
  return (
    <Breadcrumb className="mb-4 hidden md:block print:hidden">
      <BreadcrumbList>
        {crumbs.map((c, i) => (
          <Fragment key={i}>
            {i > 0 && <BreadcrumbSeparator />}
            <BreadcrumbItem>
              {i === crumbs.length - 1 ? <BreadcrumbPage>{c.label}</BreadcrumbPage>
                : <BreadcrumbLink asChild><Link href={c.href}>{c.label}</Link></BreadcrumbLink>}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
