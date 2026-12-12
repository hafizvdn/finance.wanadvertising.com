import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n";
import { claim } from "@/lib/schema";
import { formatRM } from "@/lib/money";
import { cancelClaim, reviewClaim } from "@/lib/actions";
import { selectClaims, StatusBadge } from "../../claim-list";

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
  const waLink = `https://wa.me/${process.env.ADMIN_WHATSAPP ?? ""}?text=${encodeURIComponent(waText)}`;

  return (
    <div className="space-y-4">
      <Link href={isAdmin && !isOwner ? "/admin" : "/"} className="text-sm text-stone-500 hover:text-stone-900">← {t.back}</Link>

      {isOwner && c.status === "pending" && (
        <div className={`card space-y-3 ${isNew ? "border-emerald-300 bg-emerald-50" : ""}`}>
          {isNew && <p className="text-sm text-emerald-900">{t.submittedOk}</p>}
          <a href={waLink} target="_blank" rel="noopener noreferrer" className="btn w-full bg-[#25D366] text-white hover:bg-[#1ebe5a]">
            {t.sendWhatsApp}
          </a>
        </div>
      )}

      <div className="card space-y-3">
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
      </div>

      {isAdmin && c.status === "pending" && (
        <form action={reviewClaim} className="card space-y-3">
          <input type="hidden" name="id" value={c.id} />
          <label className="label" htmlFor="note">{t.note}</label>
          <textarea id="note" name="note" rows={2} placeholder={t.rejectNoteHint} className="input" />
          <div className="flex gap-2">
            <button name="action" value="approve" className="btn-primary flex-1">{t.approve}</button>
            <button name="action" value="reject" className="btn-danger flex-1">{t.reject}</button>
          </div>
        </form>
      )}

      {isAdmin && c.status === "approved" && (
        <form action={reviewClaim}>
          <input type="hidden" name="id" value={c.id} />
          <button name="action" value="paid" className="btn-primary w-full">{t.markPaid}</button>
        </form>
      )}

      {isOwner && c.status === "pending" && (
        <form action={cancelClaim}>
          <input type="hidden" name="id" value={c.id} />
          <button className="btn-danger w-full">{t.cancelClaim}</button>
        </form>
      )}
    </div>
  );
}
