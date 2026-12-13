"use client";

import { useActionState, useState } from "react";
import { login } from "@/lib/actions";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Icon } from "../icons";

type Labels = { username: string; password: string; login: string; loggingIn: string; showPassword: string; hidePassword: string };

export function LoginForm({ t }: { t: Labels }) {
  const [state, action, pending] = useActionState(login, undefined);
  const [show, setShow] = useState(false);
  return (
    <form action={action} className="space-y-4">
      <div>
        <Label className="mb-2" htmlFor="username">{t.username}</Label>
        <div className="relative">
          <Icon name="user" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input id="username" name="username" className="pl-10" autoComplete="username" autoCapitalize="none"
            autoCorrect="off" spellCheck={false} autoFocus required />
        </div>
      </div>
      <div>
        <Label className="mb-2" htmlFor="password">{t.password}</Label>
        <div className="relative">
          <Icon name="lock" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input id="password" name="password" type={show ? "text" : "password"} className="px-10 pr-12"
            autoComplete="current-password" required />
          <Button type="button" variant="ghost" size="icon" className="absolute top-0 right-0 text-muted-foreground"
            aria-label={show ? t.hidePassword : t.showPassword} aria-pressed={show} onClick={() => setShow(!show)}>
            <Icon name={show ? "eyeOff" : "eye"} className="size-4" />
          </Button>
        </div>
      </div>
      {state?.error && <Alert variant="destructive">{state.error}</Alert>}
      <Button className="w-full" disabled={pending}>{pending ? t.loggingIn : t.login}</Button>
    </form>
  );
}
