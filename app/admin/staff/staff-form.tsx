"use client";

import { useActionState } from "react";
import { createStaff } from "@/lib/actions";
import type { Dict } from "@/lib/i18n";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Button } from "@/components/ui/button";

export function StaffForm({ t }: { t: Dict }) {
  const [state, action, pending] = useActionState(createStaff, undefined);
  return (
    <form action={action} className="grid gap-3 @sm:grid-cols-2">
      <div>
        <Label className="mb-2" htmlFor="name">{t.name}</Label>
        <Input id="name" name="name"  required />
      </div>
      <div>
        <Label className="mb-2" htmlFor="username">{t.username}</Label>
        <Input id="username" name="username"  pattern="[a-zA-Z0-9._]{3,30}" autoCapitalize="none" required />
      </div>
      <div>
        <Label className="mb-2" htmlFor="password">{t.password}</Label>
        <Input id="password" name="password" type="password" minLength={8}  autoComplete="new-password" required />
      </div>
      <div>
        <Label className="mb-2" htmlFor="role">{t.role}</Label>
        <NativeSelect id="role" name="role" className="w-full">
          <NativeSelectOption value="user">{t.roleStaff}</NativeSelectOption>
          <NativeSelectOption value="admin">{t.roleAdmin}</NativeSelectOption>
        </NativeSelect>
      </div>
      {state?.error && <p role="alert" className="text-sm text-red-700 @sm:col-span-2">{state.error}</p>}
      {state?.ok && <p role="status" className="text-sm text-emerald-700 @sm:col-span-2">{state.ok}</p>}
      <Button className="@sm:col-span-2" disabled={pending}>{t.addStaff}</Button>
    </form>
  );
}
