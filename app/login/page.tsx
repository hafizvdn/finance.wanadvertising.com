import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  if (await getSession()) redirect("/");
  const t = await getT();
  return (
    <div className="mx-auto mt-10 max-w-sm card">
      <h1 className="mb-4 text-xl font-bold">{t.login}</h1>
      <LoginForm t={{ username: t.username, password: t.password, login: t.login }} />
    </div>
  );
}
