"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Bot, CheckCircle2, Eye, EyeOff, FileSignature, Mail, MessageSquareText, PercentCircle, PhoneCall, Send, Timer, TrendingUp, XCircle, Euro } from "lucide-react";
import { PageTitle } from "@/components/demo/shell";
import { WithDemo } from "@/components/demo/bits";
import { Badge, Button, Card, Kpi, Modal, Select, Textarea } from "@/components/ui";
import { QUOTE_CATEGORY, QUOTE_SEQUENCE, QUOTE_STATUS } from "@/lib/demo/catalog";
import { quoteCovered, quoteTotal } from "@/lib/demo/seed";
import { followUpQuote, patientName, setQuoteStatus } from "@/lib/demo/store";
import type { DemoData, Quote, QuoteStatus } from "@/lib/demo/types";
import { cn, daysBetween, eur, fmtDate, fmtRelative, pct } from "@/lib/utils";

export default function DevisPage() {
  return <WithDemo>{(d) => <Devis d={d} />}</WithDemo>;
}

const COLS: { status: QuoteStatus; hint: string }[] = [
  { status: "presente", hint: "Envoyé au patient, première relance à J+2" },
  { status: "relance", hint: "Séquence automatique en cours" },
  { status: "signe", hint: "Signé en ligne, RDV de soin proposé" },
  { status: "refuse", hint: "Motif noté pour le suivi" },
];

const CHANNEL = { sms: { label: "SMS", icon: MessageSquareText }, email: { label: "Email", icon: Mail }, appel_ia: { label: "Appel IA", icon: PhoneCall } } as const;

function nextStep(q: Quote) {
  if (q.status === "signe" || q.status === "refuse") return null;
  const age = daysBetween(q.createdAt, new Date());
  const next = QUOTE_SEQUENCE.find((s) => s.day > age);
  return next ? { ...next, inDays: next.day - age } : null;
}

function Devis({ d }: { d: DemoData }) {
  const [open, setOpen] = useState<string | null>(null);
  const [cat, setCat] = useState<string>("tous");
  const quotes = d.quotes.filter((q) => cat === "tous" || q.category === cat);
  const pending = quotes.filter((q) => q.status === "presente" || q.status === "relance");
  const decided = quotes.filter((q) => q.status === "signe" || q.status === "refuse");
  const signed = quotes.filter((q) => q.status === "signe");
  const rate = decided.length ? (signed.length / decided.length) * 100 : 0;
  const signedAfterFollow = signed.filter((q) => q.followUps.length > 0);
  const autoCount = d.quotes.reduce((s, q) => s + q.followUps.filter((f) => f.auto).length, 0);
  const current = d.quotes.find((q) => q.id === open) ?? null;

  return (
    <>
      <PageTitle
        title="Devis & relances"
        subtitle="Chaque devis part sur le téléphone du patient. Sans signature, la relance démarre toute seule."
        actions={
          <Select value={cat} onChange={(e) => setCat(e.target.value)} className="w-52">
            <option value="tous">Toutes les catégories</option>
            {Object.entries(QUOTE_CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        }
      />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi label="En attente de signature" value={eur(pending.reduce((s, q) => s + quoteTotal(q), 0))} icon={Timer} tone="amber" hint={`${pending.length} devis`} />
        <Kpi label="Signés" value={eur(signed.reduce((s, q) => s + quoteTotal(q), 0))} icon={Euro} tone="teal" hint={`${signed.length} devis`} />
        <Kpi label="Taux de signature" value={pct(rate)} icon={PercentCircle} tone="violet" hint="sur les devis tranchés" />
        <Kpi label="Signés après relance" value={eur(signedAfterFollow.reduce((s, q) => s + quoteTotal(q), 0))} icon={TrendingUp} tone="orange" hint={`${autoCount} relances automatiques envoyées`} />
      </div>

      <Card className="mt-6 p-4">
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-ink-3">Séquence de relance automatique</p>
        <div className="grid gap-2 sm:grid-cols-4">
          {QUOTE_SEQUENCE.map((s, i) => {
            const Icon = CHANNEL[s.channel].icon;
            return (
              <div key={i} className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white text-brand ring-1 ring-line"><Icon className="size-4" /></span>
                <div>
                  <p className="text-xs font-bold text-ink">J+{s.day}</p>
                  <p className="text-[11px] leading-tight text-ink-2">{s.label}</p>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <div className="scrollbar-none mt-6 grid snap-x auto-cols-[85%] grid-flow-col gap-4 overflow-x-auto pb-2 sm:auto-cols-[45%] xl:grid-flow-row xl:grid-cols-4 xl:overflow-visible">
        {COLS.map((c) => {
          const items = quotes.filter((q) => q.status === c.status).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          return (
            <div key={c.status} className="snap-start rounded-2xl bg-slate-100/70 p-3">
              <div className="mb-3 flex items-center justify-between px-1">
                <p className="flex items-center gap-2 text-sm font-bold text-ink">
                  <Badge tone={QUOTE_STATUS[c.status].tone}>{QUOTE_STATUS[c.status].label}</Badge> {items.length}
                </p>
                <span className="text-xs font-bold text-ink-2">{eur(items.reduce((s, q) => s + quoteTotal(q), 0))}</span>
              </div>
              <p className="mb-3 px-1 text-[11px] text-ink-3">{c.hint}</p>
              <div className="space-y-2.5">
                {items.map((q) => {
                  const ns = nextStep(q);
                  return (
                    <button key={q.id} onClick={() => setOpen(q.id)} className="w-full rounded-xl border border-line bg-white p-3.5 text-left shadow-sm transition hover:border-teal-300 hover:shadow-md">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-bold text-ink">{patientName(d, q.patientId)}</p>
                        <p className="shrink-0 text-sm font-extrabold text-ink">{eur(quoteTotal(q))}</p>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-ink-2">{q.title}</p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className="text-ink-3">{fmtRelative(q.createdAt)}</span>
                        {q.status !== "signe" && q.status !== "refuse" && (
                          <span className={cn("inline-flex items-center gap-1 font-semibold", q.viewedAt ? "text-teal-700" : "text-ink-3")}>
                            {q.viewedAt ? <Eye className="size-3" /> : <EyeOff className="size-3" />} {q.viewedAt ? "Lu" : "Pas encore lu"}
                          </span>
                        )}
                        {q.followUps.length > 0 && <Badge tone="amber">{q.followUps.length} relance{q.followUps.length > 1 ? "s" : ""}</Badge>}
                      </div>
                      {ns && (
                        <p className="mt-2 flex items-center gap-1.5 rounded-lg bg-slate-50 px-2 py-1 text-[11px] text-ink-2">
                          <Bot className="size-3 text-brand" /> Prochaine : {CHANNEL[ns.channel].label} {ns.inDays <= 0 ? "aujourd'hui" : `dans ${ns.inDays} j`}
                        </p>
                      )}
                      {q.status === "signe" && q.signedAt && <p className="mt-2 text-[11px] font-semibold text-teal-700">✓ Signé {fmtRelative(q.signedAt)}{q.followUps.length ? " après relance" : ""}</p>}
                      {q.status === "refuse" && q.refusalReason && <p className="mt-2 text-[11px] text-rose-700">{q.refusalReason}</p>}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {current && <QuoteModal d={d} q={current} onClose={() => setOpen(null)} />}
    </>
  );
}

function QuoteModal({ d, q, onClose }: { d: DemoData; q: Quote; onClose: () => void }) {
  const p = d.patients.find((x) => x.id === q.patientId)!;
  const pr = d.practitioners.find((x) => x.id === q.practitionerId)!;
  const total = quoteTotal(q);
  const covered = quoteCovered(q);
  const [channel, setChannel] = useState<"sms" | "email" | "appel_ia">("sms");
  const drafts = {
    sms: `Bonjour ${p.firstName}, c'est le cabinet des Brotteaux. Avez-vous pu regarder votre devis « ${q.title} » ? Le ${pr.name} peut vous rappeler 5 minutes pour répondre à vos questions. Paiement possible en plusieurs fois.`,
    email: `Bonjour ${p.firstName},\n\nVous trouverez à nouveau votre devis « ${q.title} » (reste à charge estimé : ${eur(total - covered)}).\n\nBon à savoir : le règlement peut être étalé en 3, 6 ou 10 fois sans frais, et nous pouvons transmettre le devis à votre mutuelle (${p.mutuelle}) pour une prise en charge précise.\n\nLe ${pr.name} reste disponible pour en parler.\n\nBien cordialement,\nCabinet Dentaire des Brotteaux`,
    appel_ia: `L'assistante IA appelle ${p.firstName} ${p.lastName} pour faire le point sur le devis, répondre aux questions pratiques (paiement, délais, mutuelle) et proposer un rendez-vous de soin.`,
  };
  const [text, setText] = useState(drafts.sms);

  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={q.title}
      subtitle={`${p.firstName} ${p.lastName} · ${pr.name} · présenté le ${fmtDate(q.createdAt, { day: "numeric", month: "long" })}`}
      footer={
        <>
          <Link href={`/devis/${q.id}`} target="_blank"><Button variant="ghost" icon={Eye}>Vue patient</Button></Link>
          {q.status !== "signe" && q.status !== "refuse" && (
            <>
              <Button variant="secondary" icon={XCircle} onClick={() => { setQuoteStatus(q.id, "refuse", { refusalReason: "Refus noté par le cabinet" }); toast.message("Devis marqué refusé"); onClose(); }}>Refusé</Button>
              <Button variant="secondary" icon={CheckCircle2} onClick={() => { setQuoteStatus(q.id, "signe"); toast.success("Devis signé 🎉", { description: "RDV de soin proposé au patient par SMS." }); onClose(); }}>Signé</Button>
            </>
          )}
        </>
      }
    >
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <div className="rounded-2xl border border-line">
            {q.lines.map((l) => (
              <div key={l.label} className="flex justify-between gap-3 border-b border-line px-4 py-2.5 text-sm">
                <span className="text-ink-2">{l.label}</span>
                <span className="font-semibold text-ink">{eur(l.amount)}</span>
              </div>
            ))}
            <div className="space-y-1 bg-slate-50 px-4 py-3 text-sm">
              <div className="flex justify-between"><span className="text-ink-2">Total</span><span className="font-bold">{eur(total)}</span></div>
              <div className="flex justify-between"><span className="text-ink-2">Sécu + mutuelle (estimation)</span><span className="font-semibold text-teal-700">− {eur(covered)}</span></div>
              <div className="flex justify-between text-base"><span className="font-bold">Reste à charge</span><span className="font-extrabold">{eur(total - covered)}</span></div>
            </div>
          </div>
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-ink-3">Historique</p>
            <ol className="space-y-2 border-l-2 border-line pl-4 text-sm">
              <li><span className="font-semibold text-ink">Présenté au fauteuil</span> <span className="text-ink-3">· {fmtRelative(q.createdAt)}</span></li>
              {q.viewedAt && <li><span className="font-semibold text-ink">Ouvert par le patient</span> <span className="text-ink-3">· {fmtRelative(q.viewedAt)}</span></li>}
              {q.followUps.map((f, i) => (
                <li key={i}>
                  <span className="font-semibold text-ink">{CHANNEL[f.channel].label}{f.auto ? " automatique" : ""}</span> <span className="text-ink-3">· {fmtRelative(f.at)}</span>
                  <p className="text-xs text-ink-2">{f.text}</p>
                </li>
              ))}
              {q.signedAt && <li><span className="font-semibold text-teal-700">Signé en ligne</span> <span className="text-ink-3">· {fmtRelative(q.signedAt)}</span></li>}
              {q.status === "refuse" && <li><span className="font-semibold text-rose-700">Refusé</span> <span className="text-ink-3">· {q.refusalReason}</span></li>}
            </ol>
          </div>
        </div>
        {q.status !== "signe" && q.status !== "refuse" ? (
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-ink-3">Relancer maintenant</p>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(CHANNEL) as (keyof typeof CHANNEL)[]).map((k) => {
                const Icon = CHANNEL[k].icon;
                return (
                  <button key={k} onClick={() => { setChannel(k); setText(drafts[k]); }} className={cn("flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-xs font-semibold", channel === k ? "border-teal-400 bg-teal-50 text-teal-800" : "border-line text-ink-2 hover:bg-slate-50")}>
                    <Icon className="size-4" /> {CHANNEL[k].label}
                  </button>
                );
              })}
            </div>
            <Textarea value={text} onChange={(e) => setText(e.target.value)} className="min-h-48" />
            <p className="flex items-center gap-1.5 text-[11px] text-ink-3"><Bot className="size-3.5" /> Message rédigé par l&apos;IA à partir du devis et de la fiche patient. Modifiable.</p>
            <Button className="w-full" icon={Send} onClick={() => { followUpQuote(q.id, channel, text); toast.success(channel === "appel_ia" ? "Appel IA programmé" : "Relance envoyée"); onClose(); }}>
              {channel === "appel_ia" ? "Programmer l'appel" : "Envoyer"}
            </Button>
          </div>
        ) : (
          <div className={cn("grid place-items-center rounded-2xl p-8 text-center", q.status === "signe" ? "bg-teal-50" : "bg-rose-50")}>
            {q.status === "signe" ? <FileSignature className="size-10 text-teal-600" /> : <XCircle className="size-10 text-rose-500" />}
            <p className="mt-3 font-bold text-ink">{q.status === "signe" ? "Devis signé" : "Devis refusé"}</p>
            <p className="mt-1 text-sm text-ink-2">{q.status === "signe" ? "Le patient a reçu une proposition de RDV pour démarrer le traitement." : "Une relance douce est prévue dans 6 mois si le patient l'accepte."}</p>
          </div>
        )}
      </div>
    </Modal>
  );
}
