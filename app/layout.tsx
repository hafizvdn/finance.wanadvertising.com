import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Geist } from "next/font/google";
import { getSession } from "@/lib/auth";
import { getLang, getT, getTheme, THEMES, type Theme } from "@/lib/i18n";
import { logout, setLang, setTheme } from "@/lib/actions";
import { Nav } from "./nav";
import { Icon } from "./icons";
import { Button } from "@/components/ui/button";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Wan Advertising Finance",
  robots: { index: false }, // internal app
};

const BAR: Record<Theme, string> = { light: "#ffffff", dark: "#1c1917", grass: "#141414" }; // phone browser bar = header colour

export async function generateViewport(): Promise<Viewport> {
  return { themeColor: BAR[await getTheme()], viewportFit: "cover" };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [session, lang, t, theme] = await Promise.all([getSession(), getLang(), getT(), getTheme()]);
  const nextTheme = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];
  const isAdmin = session?.user.role === "admin";

  return (
    <html lang={lang} data-theme={theme} className={`${geistSans.variable} h-full antialiased ${theme === "light" ? "" : "dark"}`}>
      <body className="group/body min-h-full font-sans">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-card focus:px-3 focus:py-2">
          {t.skipToContent}
        </a>
        <header className="sticky top-0 z-10 border-b border-stone-200 bg-card/95 backdrop-blur print:hidden">
          <div className="mx-auto flex max-w-3xl items-center group-has-[[data-wide]]/body:max-w-6xl gap-2 px-4 py-2">
            <Link href="/" className="mr-auto flex min-h-11 items-center gap-2 font-bold text-stone-900">
              <span className="grid size-8 place-items-center rounded-lg bg-primary text-sm text-primary-foreground" aria-hidden="true">W</span>
              <span className="leading-tight">{t.appName}</span>
            </Link>
            {session && (
              <div className="hidden md:block">
                <Nav isAdmin={isAdmin} labels={{ claims: t.tabClaims, leave: t.tabLeave, pay: t.tabPay, manage: t.tabManage }} />
              </div>
            )}
            <form action={setTheme}>
              <input type="hidden" name="theme" value={nextTheme} />
              <Button variant="ghost" size="icon" className="text-muted-foreground"
                aria-label={`${t.switchTheme}: ${t[`theme_${nextTheme}`]}`} title={`${t.switchTheme}: ${t[`theme_${nextTheme}`]}`}>
                <Icon name="palette" className="size-5" />
              </Button>
            </form>
            <form action={setLang}>
              <input type="hidden" name="lang" value={lang === "ms" ? "en" : "ms"} />
              <Button variant="ghost" className="gap-1 px-2 text-muted-foreground" aria-label={lang === "ms" ? "Switch to English" : "Tukar ke Bahasa Melayu"}>
                <Icon name="globe" className="size-4" />
                <span className="text-xs font-semibold">{lang === "ms" ? "EN" : "BM"}</span>
              </Button>
            </form>
            {session && (
              <form action={logout}>
                <Button variant="ghost" size="icon" className="text-muted-foreground" aria-label={t.logout} title={t.logout}>
                  <Icon name="logout" className="size-5" />
                </Button>
              </form>
            )}
          </div>
        </header>
        {session && (
          <div className="md:hidden">
            <Nav isAdmin={isAdmin} labels={{ claims: t.tabClaims, leave: t.tabLeave, pay: t.tabPay, manage: t.tabManage }} />
          </div>
        )}
        {/* Bottom padding keeps content clear of the phone tab bar. */}
        <main id="main" className={`mx-auto max-w-3xl px-4 py-5 group-has-[[data-wide]]/body:max-w-6xl ${session ? "pb-28 md:pb-8" : ""}`}>{children}</main>
      </body>
    </html>
  );
}
