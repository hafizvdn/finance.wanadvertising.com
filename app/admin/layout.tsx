import { requireAdmin } from "@/lib/auth";

/** Admin works on desktop too: data-wide widens the page (see app/layout.tsx); its sections are in the app sidebar. */
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  return <div data-wide>{children}</div>;
}
