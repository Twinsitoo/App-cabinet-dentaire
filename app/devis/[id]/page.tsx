"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CheckCircle2, FileText, MessageCircleQuestion, PenLine, ShieldCheck, Wallet } from "lucide-react";
import { Button, Skeleton } from "@/components/ui";
import { ToothMark } from "@/components/logo";
import { QUOTE_CATEGORY } from "@/lib/demo/catalog";
import { quoteCovered, quoteTotal } from "@/lib/demo/seed";
import { followUpQuote, markQuoteViewed, setQuoteStatus, useDemo } from "@/lib/demo/store";
import type { DemoData, Quote } from "@/lib/demo/types";
import { cn, eur, fmtDate } from "@/lib/utils";
import { SITE } from "@/lib/site";

export default function QuotePublicPage() {
  const { id } = useParams<{ id: string }>();
  const d = useDemo();
  return (
    <div className="min-h-dvh bg-canvas">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-4">
          <span className="grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-teal-400 to-teal-700 text-sm font-extrabold text-white">CB</span>
          <div>
            <p className="font-bold text-ink">{SITE.demoCabinet.name}</p>
            <p className="text-xs text-ink-3">Votre devis, en toute transparence</p>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-6">
        {!d ? <Skeleton className="h-96" /> : <QuoteView d={d} q={d.quotes.find((q) => q.id === id)} />}
      </main>
      <footer className="pb-8 text-center text-[11px] text-ink-3">
        <span className="inline-flex items-center gap-1.5"><ToothMark className="size-4" /> Devis en ligne propulsé par {SITE.product} · démo</span>
      </footer>
    </div>
  );
}

function QuoteView({ d, q }: { d: DemoData; q?: Quote }) {
  const [plan, setPlan] = useState(1);
  const [asked, setAsked] = useState(false);
  const [signing, setSigning] = useState(false);
  const viewed = useRef(false);
  useEffect(() => {
    if (q && !viewed.current) {
      viewed.current = true;
      markQuoteViewed(q.id);
    }
  }, [q]);
  if (!q) return <p className="rounded-2xl bg-white p-8 text-center text-ink-2">Ce devis n&apos;existe plus (la démo a peut-être été réinitialisée). <Link href="/demo/devis" className="font-semibold text-brand">Voir les devis</Link></p>;
  const p = d.patients.find((x) => x.id === q.patientId)!;
  const pr = d.practitioners.find((x) => x.id === q.practitionerId)!;
  const total = quoteTotal(q);
  const covered = quoteCovered(q);
  const rest = total - covered;
  const plans = [1, 3, 6, 10];

  if (q.status === "signe")
    return (
      <div className="animate-pop rounded-3xl border border-line bg-white p-8 text-center">
        <CheckCircle2 className="mx-auto size-14 text-brand" />
        <h1 className="mt-4 text-2xl font-extrabold text-ink">Devis signé, merci {p.firstName} !</h1>
        <p className="mt-2 text-ink-2">Le cabinet vous propose par SMS les premiers créneaux pour démarrer votre traitement avec {pr.name}.</p>
        <Link href="/demo/devis" className="mt-6 inline-flex"><Button variant="secondary">Voir côté cabinet</Button></Link>
      </div>
    );

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm text-ink-2">Bonjour {p.firstName},</p>
        <h1 className="mt-1 text-2xl font-extrabold text-ink">{q.title}</h1>
        <p className="mt-1 text-sm text-ink-3">{QUOTE_CATEGORY[q.category]} · proposé par {pr.name} le {fmtDate(q.createdAt, { day: "numeric", month: "long" })} · valable 3 mois</p>
      </div>

      <div className="overflow-hidden rounded-3xl border border-line bg-white">
        {q.lines.map((l) => (
          <div key={l.label} className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
            <span className="flex items-center gap-2.5 text-sm text-ink"><FileText className="size-4 text-ink-3" /> {l.label}</span>
            <span className="font-semibold text-ink">{eur(l.amount)}</span>
          </div>
        ))}
        <div className="space-y-2 bg-slate-50 px-5 py-4 text-sm">
          <div className="flex justify-between text-ink-2"><span>Total des soins</span><span className="font-semibold text-ink">{eur(total)}</span></div>
          <div className="flex justify-between text-ink-2"><span>Remboursement estimé (Sécu + {p.mutuelle})</span><span className="font-semibold text-teal-700">− {eur(covered)}</span></div>
          <div className="flex items-baseline justify-between pt-1"><span className="font-bold text-ink">Votre reste à charge estimé</span><span className="text-2xl font-extrabold text-ink">{eur(rest)}</span></div>
        </div>
      </div>

      <div className="rounded-3xl border border-line bg-white p-5">
        <p className="flex items-center gap-2 font-bold text-ink"><Wallet className="size-5 text-brand" /> Régler en plusieurs fois, sans frais</p>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {plans.map((n) => (
            <button key={n} onClick={() => setPlan(n)} className={cn("rounded-xl border py-2.5 text-center transition", plan === n ? "border-brand bg-teal-50" : "border-line")}>
              <span className="block text-sm font-bold text-ink">{n === 1 ? "1 fois" : `${n} fois`}</span>
              <span className="block text-[11px] text-ink-3">{eur(rest / n)}{n > 1 ? "/mois" : ""}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-3 rounded-2xl bg-teal-50 p-4 text-sm text-ink-2">
        <ShieldCheck className="size-5 shrink-0 text-brand" />
        <p>Le remboursement est une estimation. Le cabinet peut envoyer ce devis à votre mutuelle pour obtenir le montant exact de la prise en charge.</p>
      </div>

      {signing ? (
        <SignaturePad
          name={`${p.firstName} ${p.lastName}`}
          onCancel={() => setSigning(false)}
          onSign={() => setQuoteStatus(q.id, "signe", { refusalReason: undefined })}
        />
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button size="lg" className="flex-1" icon={PenLine} onClick={() => setSigning(true)}>Accepter et signer</Button>
          <Button size="lg" variant="secondary" className="flex-1" icon={MessageCircleQuestion} disabled={asked} onClick={() => { followUpQuote(q.id, "appel_ia", `${p.firstName} demande à être rappelé(e) au sujet du devis (questions sur le paiement en ${plan} fois).`); setAsked(true); }}>
            {asked ? "Le cabinet vous rappelle" : "J'ai une question"}
          </Button>
        </div>
      )}
    </div>
  );
}

function SignaturePad({ name, onSign, onCancel }: { name: string; onSign: () => void; onCancel: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [has, setHas] = useState(false);
  const drawing = useRef(false);
  useEffect(() => {
    const c = ref.current!;
    const ratio = window.devicePixelRatio || 1;
    c.width = c.offsetWidth * ratio;
    c.height = c.offsetHeight * ratio;
    const ctx = c.getContext("2d")!;
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#0b1f2a";
  }, []);
  const pos = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };
  return (
    <div className="animate-pop space-y-3 rounded-3xl border border-line bg-white p-5">
      <p className="font-bold text-ink">Signez ci-dessous</p>
      <canvas
        ref={ref}
        className="h-40 w-full touch-none rounded-2xl border-2 border-dashed border-line bg-slate-50"
        onPointerDown={(e) => { drawing.current = true; const ctx = ref.current!.getContext("2d")!; const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(x, y); }}
        onPointerMove={(e) => { if (!drawing.current) return; const ctx = ref.current!.getContext("2d")!; const [x, y] = pos(e); ctx.lineTo(x, y); ctx.stroke(); setHas(true); }}
        onPointerUp={() => (drawing.current = false)}
        onPointerLeave={() => (drawing.current = false)}
      />
      <p className="text-xs text-ink-3">Signé électroniquement par {name}, le {new Date().toLocaleDateString("fr-FR")}. Démo : aucune valeur juridique.</p>
      <div className="flex gap-2">
        <Button variant="ghost" onClick={onCancel}>Annuler</Button>
        <Button className="flex-1" disabled={!has} icon={CheckCircle2} onClick={onSign}>Valider ma signature</Button>
      </div>
    </div>
  );
}
