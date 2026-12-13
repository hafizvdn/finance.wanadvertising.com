"use client";

import { useActionState } from "react";
import { saveWhatsapp } from "@/lib/actions";
import type { Dict } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Admin sets the approver's WhatsApp number shown behind the "notify" buttons. */
export function WhatsappForm({ value, t }: { value: string; t: Dict }) {
  const [state, action, pending] = useActionState(saveWhatsapp, undefined);
  return (
    <form action={action} className="space-y-2">
      <Label htmlFor="whatsapp" className="font-semibold">{t.whatsappTitle}</Label>
      <p id="whatsapp-hint" className="text-sm text-stone-500">{t.whatsappHint}</p>
      <div className="flex flex-wrap gap-2">
        <Input id="whatsapp" name="whatsapp" type="tel" inputMode="tel" autoComplete="off" maxLength={30}
          defaultValue={value} placeholder="012-345 6789" aria-describedby="whatsapp-hint" className="min-w-0 flex-1 sm:max-w-xs" />
        <Button variant="outline" disabled={pending}>{t.save}</Button>
      </div>
      {state?.ok && <p role="status" className="text-sm text-emerald-700">{state.ok}</p>}
      {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
    </form>
  );
}
