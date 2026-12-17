import { asc } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { user } from "@/lib/schema";
import { resetPassword, toggleStaff } from "@/lib/actions";
import Link from "next/link";
import { StaffForm } from "./staff-form";
import { UserAvatar } from "../../avatar";
import { Split } from "../../ui";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { SubmitButton } from "../../submit-button";

export default async function StaffPage() {
  const me = await requireAdmin();
  const [t, staff] = await Promise.all([
    getT(),
    getDb().select().from(user).orderBy(asc(user.name)),
  ]);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{t.staff}</h1>
      <Split aside={
        <Card className="px-4 text-base">
          <h2 className="mb-3 font-semibold">{t.addStaff}</h2>
          <StaffForm t={t} />
        </Card>
      }>
      <Card className="py-0 text-base gap-0 divide-y divide-border">
        {staff.map((s) => (
          <div key={s.id} className="space-y-2 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-auto flex flex-wrap items-center gap-2">
                <UserAvatar user={s} className="size-9" />
                <span className="font-medium">{s.name}</span>
                <span className="text-sm text-stone-500">@{s.username}</span>
                {s.role === "admin" && <Badge className="bg-sky-100 text-sky-800">{t.roleAdmin}</Badge>}
                {s.banned && <Badge variant="secondary">{t.disabled}</Badge>}
              </span>
              <Button asChild variant="outline"><Link href={`/admin/staff/${s.id}`}>{t.payProfile}</Link></Button>
              {s.id !== me.id && (
                <form action={toggleStaff}>
                  <input type="hidden" name="userId" value={s.id} />
                  <input type="hidden" name="banned" value={String(!!s.banned)} />
                  <SubmitButton variant={s.banned ? "outline" : "destructive"}>{s.banned ? t.enable : t.disable}</SubmitButton>
                </form>
              )}
            </div>
            <form action={resetPassword} className="flex gap-2">
              <input type="hidden" name="userId" value={s.id} />
              <Input name="password" type="password" minLength={8} required placeholder={t.newPassword}
                aria-label={`${t.resetPassword}: ${s.name}`} className="min-w-0 flex-1 sm:w-48 sm:flex-none" autoComplete="new-password" />
              <SubmitButton variant="outline">{t.resetPassword}</SubmitButton>
            </form>
          </div>
        ))}
      </Card>
      </Split>
    </div>
  );
}
