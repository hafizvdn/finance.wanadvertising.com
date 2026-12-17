import { BackLink } from "../../ui";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { getAdminWhatsapp } from "@/lib/whatsapp-data";
import { claim } from "@/lib/schema";
import { formatRM } from "@/lib/money";
import { cancelClaim, reviewClaim } from "@/lib/actions";
import { selectClaims, StatusBadge } from "../../claim-list";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SubmitButton } from "../../submit-button";

export default async function ClaimPage({ params, searchParams }: PageProps<"/claims/[id]">) {
  const me = await requireUser();
  const id = Number((await params).id);
  const isNew = (await searchParams).new === "1";
  const t = await getT();
  const [c] = Number.isInteger(id) ? await selectClaims(eq(claim.id, id)) : [];
  const isAdmin = me.role === "admin";
  if (!c || (c.userId !== me.id && !isAdmin)) notFound();
  const isOwner = c.userId === me.id;

  const appUrl = process.env.BETTER_AUTH_URL ?? "";
  const waText =
    `Salam, saya ${c.staffName} telah hantar tuntutan #${c.id}: ` +
    `${c.category} ${formatRM(c.amountSen)} (${c.spentOn}) - ${c.description}. ` +
    `Sila semak: ${appUrl}/claims/${c.id}`;
  const waLink = `https://wa.me/${await getAdminWhatsapp()}?text=${encodeURIComponent(waText)}`;

  return (
    <div className="space-y-4">
      <BackLink href={isAdmin && !isOwner ? "/admin" : "/"} label={t.back} />

      {isOwner && c.status === "pending" && (
        <Card className={`gap-3 px-4 text-base ${isNew ? "bg-emerald-50 ring-emerald-300" : ""}`}>
          {isNew && <p className="text-sm text-emerald-900">{t.submittedOk}</p>}
          <Button asChild className="w-full bg-[#25D366] text-white hover:bg-[#1ebe5a]"><a href={waLink} target="_blank" rel="noopener noreferrer">
            {t.sendWhatsApp}
          </a></Button>
        </Card>
      )}

      <Card className="px-4 text-base gap-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-sm text-stone-500">#{c.id} · {c.category}</div>
            <div className="text-2xl font-bold tabular-nums">{formatRM(c.amountSen)}</div>
          </div>
          <StatusBadge status={c.status} t={t} />
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-stone-500">{t.submittedBy}</dt><dd>{c.staffName}</dd>
          <dt className="text-stone-500">{t.date}</dt><dd>{c.spentOn}</dd>
          <dt className="text-stone-500">{t.description}</dt><dd>{c.description}</dd>
          {c.reviewNote && <><dt className="text-stone-500">{t.note}</dt><dd>{c.reviewNote}</dd></>}
        </dl>
        {c.receiptKey && (
          <div>
            {c.receiptType?.startsWith("image/") && (
              // eslint-disable-next-line @next/next/no-img-element -- private, auth-checked file; next/image would cache it
              <img src={`/receipts/${c.id}`} alt={t.receipt} className="mb-2 max-h-96 rounded-lg border border-stone-200" />
            )}
            <a href={`/receipts/${c.id}`} target="_blank" className="text-sm font-medium text-emerald-700 underline">{t.viewReceipt}</a>
          </div>
        )}
      </Card>

      {isAdmin && c.status === "pending" && (
        <Card className="px-4 text-base"><form action={reviewClaim} className="space-y-3">
          <input type="hidden" name="id" value={c.id} />
          <Label className="mb-2" htmlFor="note">{t.note}</Label>
          <Textarea id="note" name="note" rows={2} placeholder={t.rejectNoteHint} />
          <div className="flex gap-2">
            <SubmitButton name="action" value="approve" className="flex-1">{t.approve}</SubmitButton>
            <SubmitButton name="action" value="reject" variant="destructive" className="flex-1">{t.reject}</SubmitButton>
          </div>
        </form></Card>
      )}

      {isAdmin && c.status === "approved" && (
        <form action={reviewClaim}>
          <input type="hidden" name="id" value={c.id} />
          <SubmitButton name="action" value="paid" className="w-full">{t.markPaid}</SubmitButton>
        </form>
      )}

      {isOwner && c.status === "pending" && (
        <form action={cancelClaim}>
          <input type="hidden" name="id" value={c.id} />
          <SubmitButton variant="destructive" className="w-full">{t.cancelClaim}</SubmitButton>
        </form>
      )}
    </div>
  );
}
