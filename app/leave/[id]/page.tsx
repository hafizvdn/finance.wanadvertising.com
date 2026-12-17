import { BackLink } from "../../ui";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { getT, msDict } from "@/lib/i18n";
import { getAdminWhatsapp } from "@/lib/whatsapp-data";
import { leave } from "@/lib/schema";
import { halfDaysToText } from "@/lib/leave";
import { cancelLeave, reviewLeave } from "@/lib/leave-actions";
import { dateRange, LeaveBadge, selectLeave, typeLabel } from "../leave-list";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SubmitButton } from "../../submit-button";

export default async function LeavePage({ params, searchParams }: PageProps<"/leave/[id]">) {
  const me = await requireUser();
  const id = Number((await params).id);
  const isNew = (await searchParams).new === "1";
  const t = await getT();
  const [l] = Number.isInteger(id) ? await selectLeave(eq(leave.id, id)) : [];
  const isAdmin = me.role === "admin";
  if (!l || (l.userId !== me.id && !isAdmin)) notFound();
  const isOwner = l.userId === me.id;
  const halfText = l.half ? ` (${l.half === "am" ? t.halfAm : t.halfPm})` : "";

  // WhatsApp text always in BM: it goes to the approver.
  const waText =
    `Salam, saya ${l.staffName} memohon ${typeLabel(msDict, l.type)} ` +
    `${dateRange(l)}${l.half ? (l.half === "am" ? " (pagi)" : " (petang)") : ""}, ${halfDaysToText(l.halfDays)} hari. ` +
    `Sebab: ${l.reason}. Sila semak: ${process.env.BETTER_AUTH_URL ?? ""}/leave/${l.id}`;
  const waLink = `https://wa.me/${await getAdminWhatsapp()}?text=${encodeURIComponent(waText)}`;

  return (
    <div className="space-y-4">
      <BackLink href={isAdmin && !isOwner ? "/admin/leave" : "/leave"} label={t.back} />

      {isOwner && l.status === "pending" && (
        <Card className={`gap-3 px-4 text-base ${isNew ? "bg-emerald-50 ring-emerald-300" : ""}`}>
          {isNew && <p className="text-sm text-emerald-900">{t.leaveSubmittedOk}</p>}
          <Button asChild className="w-full bg-[#25D366] text-white hover:bg-[#1ebe5a]"><a href={waLink} target="_blank" rel="noopener noreferrer">
            {t.sendWhatsApp}
          </a></Button>
        </Card>
      )}

      <Card className="px-4 text-base gap-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-sm text-stone-500">#{l.id} · {typeLabel(t, l.type)}</div>
            <div className="text-2xl font-bold tabular-nums">{halfDaysToText(l.halfDays)} {t.days.toLowerCase()}</div>
          </div>
          <LeaveBadge status={l.status} t={t} />
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-stone-500">{t.submittedBy}</dt><dd>{l.staffName}</dd>
          <dt className="text-stone-500">{t.date}</dt><dd>{dateRange(l)}{halfText}</dd>
          <dt className="text-stone-500">{t.reason}</dt><dd>{l.reason}</dd>
          {l.reviewNote && <><dt className="text-stone-500">{t.note}</dt><dd>{l.reviewNote}</dd></>}
        </dl>
        {l.docKey && (
          <div>
            {l.docType?.startsWith("image/") && (
              // eslint-disable-next-line @next/next/no-img-element -- private, auth-checked file
              <img src={`/leave/${l.id}/doc`} alt={t.mcDoc} className="mb-2 max-h-96 rounded-lg border border-stone-200" />
            )}
            <a href={`/leave/${l.id}/doc`} target="_blank" className="text-sm font-medium text-emerald-700 underline">{t.viewDoc}</a>
          </div>
        )}
      </Card>

      {isAdmin && l.status === "pending" && (
        <Card className="px-4 text-base"><form action={reviewLeave} className="space-y-3">
          <input type="hidden" name="id" value={l.id} />
          <Label className="mb-2" htmlFor="note">{t.note}</Label>
          <Textarea id="note" name="note" rows={2} placeholder={t.rejectNoteHint} />
          <div className="flex gap-2">
            <SubmitButton name="action" value="approve" className="flex-1">{t.approve}</SubmitButton>
            <SubmitButton name="action" value="reject" variant="destructive" className="flex-1">{t.reject}</SubmitButton>
          </div>
        </form></Card>
      )}

      {isOwner && l.status === "pending" && (
        <form action={cancelLeave}>
          <input type="hidden" name="id" value={l.id} />
          <SubmitButton variant="destructive" className="w-full">{t.cancelLeave}</SubmitButton>
        </form>
      )}
    </div>
  );
}
