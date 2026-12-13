import { requireAdmin } from "@/lib/auth";

/** Admin-only section; its pages are listed in the app sidebar. */
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireAdmin();
  return children;
}
