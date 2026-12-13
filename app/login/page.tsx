import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { LoginForm } from "./login-form";
import { Card } from "@/components/ui/card";

export default async function LoginPage() {
  if (await getSession()) redirect("/");
  const t = await getT();
  return (
    <Card className="mx-auto mt-10 max-w-sm px-4 text-base">
      <h1 className="text-xl font-bold">{t.login}</h1>
      <LoginForm t={{ username: t.username, password: t.password, login: t.login }} />
    </Card>
  );
}
