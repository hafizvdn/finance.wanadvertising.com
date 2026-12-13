import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { LoginForm } from "./login-form";
import { Card } from "@/components/ui/card";
import { Logo } from "../logo";

export default async function LoginPage() {
  if (await getSession()) redirect("/");
  const t = await getT();
  return (
    <Card className="mx-auto mt-10 max-w-sm px-4 text-base">
      <div className="flex flex-col items-center gap-2 pb-2 text-center">
        <Logo className="h-14 w-auto" />
        <p className="font-bold">{t.appName}</p>
      </div>
      <h1 className="text-xl font-bold">{t.login}</h1>
      <LoginForm t={{ username: t.username, password: t.password, login: t.login }} />
    </Card>
  );
}
