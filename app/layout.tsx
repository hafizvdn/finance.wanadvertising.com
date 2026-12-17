import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Geist } from "next/font/google";
import { getSession } from "@/lib/auth";
import { getLang, getT, getTheme, THEMES, type Theme } from "@/lib/i18n";
import { logout, setLang, setTheme } from "@/lib/actions";
import { Nav } from "./nav";
import { Logo } from "./logo";
import { Sidebar } from "./sidebar";
import { SidebarToggle } from "./sidebar-toggle";
import { cookies } from "next/headers";
import { Breadcrumbs } from "./breadcrumbs";
import { UserAvatar } from "./avatar";
import { Icon } from "./icons";
import { Button } from "@/components/ui/button";
import { SubmitLabels } from "./submit-button";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Wan Advertising Finance",
  robots: { index: false }, // internal app
};

const BAR: Record<Theme, string> = { light: "#ffffff", dark: "#1c1917", grass: "#141414", meadow: "#ffffff", brutal: "#ffffff" }; // phone browser bar = header colour

export async function generateViewport(): Promise<Viewport> {
  return { themeColor: BAR[await getTheme()], viewportFit: "cover" };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [session, lang, t, theme, jar] = await Promise.all([getSession(), getLang(), getT(), getTheme(), cookies()]);
  const collapsed = jar.get("sidebar")?.value === "collapsed";
  const nextTheme = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
  const isAdmin = session?.user.role === "admin";
  const isOperator = !!session?.user.skyliftOperator;

  const brand = (
    <Link href="/" aria-label={t.appName} className="flex min-h-11 min-w-0 items-center gap-2 font-bold text-stone-900">
      <Logo className="h-7 w-auto shrink-0" />
      {/* Below sm the header has room for the mark only, next to four 44px controls. */}
      <span className="hidden min-w-0 leading-tight sm:block">
        <span className="block truncate text-sm">Wan Advertising</span>
        <span className="block text-xs font-medium text-stone-500">{t.appTagline}</span>
      </span>
    </Link>
  );
  const controls = (
    <>
      {session && (
        <Link href="/profile" aria-label={t.myProfile} title={t.myProfile} className="grid size-11 place-items-center rounded-full">
          <UserAvatar user={session.user} />
        </Link>
      )}
      <form action={setTheme} className="transition-[opacity,visibility] duration-200 sb-collapsed:md:invisible sb-collapsed:md:opacity-0">
        <input type="hidden" name="theme" value={nextTheme} />
        <Button variant="ghost" size="icon" className="text-muted-foreground"
          aria-label={`${t.switchTheme}: ${t[`theme_${nextTheme}`]}`} title={`${t.switchTheme}: ${t[`theme_${nextTheme}`]}`}>
          <Icon name="palette" className="size-5" />
        </Button>
      </form>
      <form action={setLang} className="transition-[opacity,visibility] duration-200 sb-collapsed:md:invisible sb-collapsed:md:opacity-0">
        <input type="hidden" name="lang" value={lang === "ms" ? "en" : "ms"} />
        <Button variant="ghost" className="gap-1 px-2 text-muted-foreground" aria-label={lang === "ms" ? "Switch to English" : "Tukar ke Bahasa Melayu"}>
          <Icon name="globe" className="size-4" />
          <span className="text-xs font-semibold">{lang === "ms" ? "EN" : "BM"}</span>
        </Button>
      </form>
      {session && (
        <form action={logout} className="ml-auto transition-[opacity,visibility] duration-200 sb-collapsed:md:invisible sb-collapsed:md:opacity-0">
          <Button variant="ghost" size="icon" className="text-muted-foreground" aria-label={t.logout} title={t.logout}>
            <Icon name="logout" className="size-5" />
          </Button>
        </form>
      )}
    </>
  );

  return (
    <html lang={lang} data-theme={theme} data-sidebar={collapsed ? "collapsed" : undefined} className={`${geistSans.variable} h-full antialiased ${theme === "light" || theme === "meadow" || theme === "brutal" ? "" : "dark"}`}>
      <body className="min-h-full font-sans">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-card focus:px-3 focus:py-2">
          {t.skipToContent}
        </a>
        {session && (
          <aside id="app-sidebar" className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col overflow-hidden transition-[width] duration-200 ease-out sb-collapsed:w-16 border-r border-stone-200 bg-card md:flex print:hidden">
            <div className="flex items-center gap-1 border-b border-stone-200 py-2 pr-1 pl-3">
              {/* Collapsed: the brand link hides and the toggle itself shows the logo, so clicking the logo opens the menu. */}
              <div className="min-w-0 flex-1 sb-collapsed:hidden">{brand}</div>
              <SidebarToggle collapsed={collapsed} labels={{ collapse: t.collapseMenu, expand: t.expandMenu }}
                logo={<Logo className="h-6 w-auto" />} />
            </div>
            <Sidebar adminLabel={t.tabManage} main={[
              { href: "/", label: t.tabClaims, icon: "receipt" },
              { href: "/leave", label: t.tabLeave, icon: "calendar" },
              { href: "/payslips", label: t.tabPay, icon: "wallet" },
              ...(isOperator ? [{ href: "/skylift", label: t.skylift, icon: "lift" as const }] : []),
              { href: "/guide", label: t.guide, icon: "book" },
            ]} admin={isAdmin ? [
              { href: "/manage", label: t.tabManage, icon: "grid" },
              { href: "/admin", label: t.allClaims, icon: "receipt" },
              { href: "/admin/leave", label: t.allLeave, icon: "calendar" },
              { href: "/admin/attendance", label: t.attendance, icon: "clock" },
              ...(isOperator ? [] : [{ href: "/skylift", label: t.skylift, icon: "lift" as const }]),
              { href: "/admin/payroll", label: t.payroll, icon: "wallet" },
              { href: "/admin/tax", label: t.taxTitle, icon: "percent" },
              { href: "/admin/ea", label: t.yearEnd, icon: "receipt" },
              { href: "/admin/staff", label: t.staff, icon: "users" },
              { href: "/admin/holidays", label: t.holidays, icon: "sun" },
              { href: "/admin/categories", label: t.categories, icon: "tag" },
            ] : []}>
              {controls}
            </Sidebar>
          </aside>
        )}
        <div className={session ? "transition-[padding] duration-200 ease-out md:pl-60 sb-collapsed:md:pl-16" : ""}>
          {/* With a session the header is phone-only; the sidebar carries brand and controls from md up. */}
          <header className={`sticky top-0 z-10 border-b border-stone-200 bg-card/95 backdrop-blur print:hidden ${session ? "md:hidden" : ""}`}>
            <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-2">
              <div className="mr-auto min-w-0">{session && brand}</div>
              {controls}
            </div>
          </header>
          {session && (
            <div className="md:hidden">
              <Nav isAdmin={isAdmin} skylift={isOperator} labels={{ claims: t.tabClaims, leave: t.tabLeave, pay: t.tabPay, manage: t.tabManage, skylift: t.skylift }} />
            </div>
          )}
          {/* Bottom padding keeps content clear of the floating phone tab bar. */}
          {/* Signed in: pages fill the space beside the sidebar from md up (phones stay one narrow column). */}
          <main id="main" className={`mx-auto max-w-3xl px-4 py-5 md:px-8 md:py-8 ${session ? "pb-[calc(8rem+env(safe-area-inset-bottom))] md:max-w-none md:pb-8" : ""}`}>
            {session && <Breadcrumbs labels={{
              "/claims": t.tabClaims, "/claims/new": t.newClaim, "/leave": t.tabLeave, "/leave/new": t.applyLeave,
              "/payslips": t.tabPay, "/manage": t.tabManage, "/admin": t.allClaims, "/admin/leave": t.allLeave,
              "/admin/payroll": t.payroll, "/admin/staff": t.staff, "/admin/holidays": t.holidays,
              "/admin/categories": t.categories, "/admin/attendance": t.attendance, "/admin/attendance/reconcile": t.recTitle, "/skylift": t.skylift, "/profile": t.myProfile, "/guide": t.guide, "/admin/ea": t.yearEnd, "/admin/tax": t.taxTitle, "/payslips/ea": t.borangEa, "*": t.crumbDetail,
            }} />}
            <SubmitLabels saving={t.saving} saved={t.saved}>{children}</SubmitLabels>
          </main>
        </div>
      </body>
    </html>
  );
}
