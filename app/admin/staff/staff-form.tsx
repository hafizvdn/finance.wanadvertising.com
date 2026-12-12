"use client";

import { useActionState } from "react";
import { createStaff } from "@/lib/actions";
import type { Dict } from "@/lib/i18n";

export function StaffForm({ t }: { t: Dict }) {
  const [state, action, pending] = useActionState(createStaff, undefined);
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <div>
        <label className="label" htmlFor="name">{t.name}</label>
        <input id="name" name="name" className="input" required />
      </div>
      <div>
        <label className="label" htmlFor="username">{t.username}</label>
        <input id="username" name="username" className="input" pattern="[a-zA-Z0-9._]{3,30}" autoCapitalize="none" required />
      </div>
      <div>
        <label className="label" htmlFor="password">{t.password}</label>
        <input id="password" name="password" type="password" minLength={8} className="input" autoComplete="new-password" required />
      </div>
      <div>
        <label className="label" htmlFor="role">{t.role}</label>
        <select id="role" name="role" className="input">
          <option value="user">{t.roleStaff}</option>
          <option value="admin">{t.roleAdmin}</option>
        </select>
      </div>
      {state?.error && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{state.error}</p>}
      {state?.ok && <p role="status" className="text-sm text-emerald-700 sm:col-span-2">{state.ok}</p>}
      <button className="btn-primary sm:col-span-2" disabled={pending}>{t.addStaff}</button>
    </form>
  );
}
