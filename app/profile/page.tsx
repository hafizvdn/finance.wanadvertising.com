import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { user } from "@/lib/schema";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AvatarForm } from "../avatar-form";

export default async function ProfilePage() {
  const me = await requireUser();
  const [t, [u]] = await Promise.all([
    getT(),
    getDb().select({ id: user.id, name: user.name, username: user.username, position: user.position, image: user.image }).from(user).where(eq(user.id, me.id)),
  ]);
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{t.myProfile}</h1>
      <Card className="px-4 text-base">
        <div>
          <p className="text-lg font-semibold">{u.name}</p>
          <p className="text-sm text-stone-500">@{u.username}{u.position ? ` · ${u.position}` : ""}</p>
        </div>
        <AvatarForm user={u} t={t} />
      </Card>
      <Button asChild variant="outline" className="w-full sm:w-auto"><Link href="/guide">{t.guide}</Link></Button>
    </div>
  );
}
