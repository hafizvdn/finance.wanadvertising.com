import Image from "next/image";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { LoginForm } from "./login-form";
import { Logo } from "../logo";
import { Icon, type IconName } from "../icons";

export default async function LoginPage() {
  if (await getSession()) redirect("/");
  const t = await getT();
  const features: [IconName, string][] = [["receipt", t.tabClaims], ["calendar", t.tabLeave], ["wallet", t.tabPay]];
  return (
    <div className="grid min-h-[calc(100dvh-8rem)] place-items-center">
      <div className="grid w-full max-w-sm overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-sm md:max-w-3xl md:grid-cols-2">
        {/* Brand panel, desktop only: always the dark-ink logo, it sits on brand yellow in every theme. */}
        <div className="hidden flex-col justify-between gap-10 bg-[#fcbd15] p-8 text-[#1c1917] md:flex">
          {/* White tile: the logo's yellow half would vanish on the yellow panel. */}
          <span className="self-start rounded-xl bg-white p-3 shadow-sm">
            <Image src="/logo.png" alt="" width={200} height={126} unoptimized priority className="h-10 w-auto" />
          </span>
          <div>
            <p className="text-2xl font-bold leading-tight">{t.appName}</p>
            <ul className="mt-5 space-y-3">
              {features.map(([icon, label]) => (
                <li key={icon} className="flex items-center gap-3 font-medium">
                  <span className="grid size-9 place-items-center rounded-full bg-black/10"><Icon name={icon} className="size-4" /></span>
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <div className="mb-6 flex flex-col items-center text-center md:items-start md:text-left">
            {/* Wrapper hides it: Logo's own dark:block would beat md:hidden on the img. */}
            <div className="mb-4 md:hidden"><Logo className="h-14 w-auto" /></div>
            <h1 className="text-2xl font-bold">{t.loginWelcome}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{t.loginSub}</p>
          </div>
          <LoginForm t={{
            username: t.username, password: t.password, login: t.login, loggingIn: t.loggingIn,
            showPassword: t.showPassword, hidePassword: t.hidePassword,
          }} />
          <p className="mt-6 text-center text-sm text-muted-foreground">{t.forgotHint}</p>
        </div>
      </div>
    </div>
  );
}
