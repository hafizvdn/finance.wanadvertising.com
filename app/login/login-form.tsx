"use client";

import { useActionState } from "react";
import { login } from "@/lib/actions";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function LoginForm({ t }: { t: { username: string; password: string; login: string } }) {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="space-y-4">
      <div>
        <Label className="mb-2" htmlFor="username">{t.username}</Label>
        <Input id="username" name="username"  autoComplete="username" autoCapitalize="none" required />
      </div>
      <div>
        <Label className="mb-2" htmlFor="password">{t.password}</Label>
        <Input id="password" name="password" type="password"  autoComplete="current-password" required />
      </div>
      {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <Button className="w-full" disabled={pending}>{t.login}</Button>
    </form>
  );
}
