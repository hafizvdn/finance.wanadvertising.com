"use client";

import { useActionState, useState } from "react";
import { FileField } from "./file-field";
import { setAvatar } from "@/lib/actions";
import type { Dict } from "@/lib/i18n";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { shrinkPhotoInput } from "./shrink-photo";
import { UserAvatar } from "./avatar";

/** Upload or remove a profile picture. `user.id` is sent so admins can set someone else's. */
export function AvatarForm({ user, t }: { user: { id: string; name: string; image: string | null }; t: Dict }) {
  const [state, action, pending] = useActionState(setAvatar, undefined);
  const [busy, setBusy] = useState(false);
  return (
    <form action={action} className="flex flex-wrap items-center gap-4">
      <input type="hidden" name="userId" value={user.id} />
      <UserAvatar user={user} className="size-20 text-xl" />
      <div className="min-w-0 flex-1 space-y-2">
        <Label htmlFor={`photo-${user.id}`}>{t.profilePhoto}</Label>
        <FileField chooseLabel={t.chooseFile} noneLabel={t.noFile} id={`photo-${user.id}`} name="photo" accept="image/jpeg,image/png,image/webp" aria-describedby={`photo-hint-${user.id}`}
          onChange={async (e) => { setBusy(true); await shrinkPhotoInput(e.currentTarget, 400); setBusy(false); }} />
        <p id={`photo-hint-${user.id}`} className="text-sm text-stone-500">{t.photoHint}</p>
        {state?.ok && <p role="status" className="text-sm text-emerald-700">{state.ok}</p>}
        {state?.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
        <div className="flex flex-wrap gap-2">
          <Button disabled={pending || busy}>{t.uploadPhoto}</Button>
          {user.image && <Button variant="outline" name="remove" value="1" disabled={pending}>{t.removePhoto}</Button>}
        </div>
      </div>
    </form>
  );
}
