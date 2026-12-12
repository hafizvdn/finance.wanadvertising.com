import type { Metadata } from "next";
import Link from "next/link";
import { Geist } from "next/font/google";
import { getSession } from "@/lib/auth";
import { getLang, getT } from "@/lib/i18n";
import { logout, setLang } from "@/lib/actions";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Wan Advertising Finance",
  robots: { index: false }, // internal app
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [session, lang, t] = await Promise.all([getSession(), getLang(), getT()]);
  const isAdmin = session?.user.role === "admin";

  return (
    <html lang={lang} className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <header className="border-b border-stone-200 bg-white print:hidden">
          <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
            <Link href="/" className="font-bold text-emerald-800">{t.appName}</Link>
            {session && (
              <nav className="flex flex-wrap gap-3 text-sm text-stone-600">
                <Link href="/" className="hover:text-stone-900">{t.myClaims}</Link>
                <Link href="/leave" className="hover:text-stone-900">{t.myLeave}</Link>
                <Link href="/payslips" className="hover:text-stone-900">{t.myPayslips}</Link>
                {isAdmin && <>
                  <Link href="/admin" className="hover:text-stone-900">{t.allClaims}</Link>
                  <Link href="/admin/leave" className="hover:text-stone-900">{t.allLeave}</Link>
                  <Link href="/admin/payroll" className="hover:text-stone-900">{t.payroll}</Link>
                  <Link href="/admin/holidays" className="hover:text-stone-900">{t.holidays}</Link>
                  <Link href="/admin/staff" className="hover:text-stone-900">{t.staff}</Link>
                  <Link href="/admin/categories" className="hover:text-stone-900">{t.categories}</Link>
                </>}
              </nav>
            )}
            <div className="ml-auto flex items-center gap-3 text-sm">
              <form action={setLang}>
                <input type="hidden" name="lang" value={lang === "ms" ? "en" : "ms"} />
                <button className="text-stone-500 hover:text-stone-900">{lang === "ms" ? "EN" : "BM"}</button>
              </form>
              {session && (
                <form action={logout}>
                  <button className="text-stone-500 hover:text-stone-900">{t.logout}</button>
                </form>
              )}
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-3xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
