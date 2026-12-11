"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, BellRing, CalendarDays, FilePlus2, FileSignature, Mail, MessageSquareText, Phone, PhoneCall, ShieldCheck, StickyNote, UserRound } from "lucide-react";
import { WithDemo, PractitionerDot } from "@/components/demo/bits";
import { Avatar, Badge, Button, Card, CardHeader, Empty, Field, Modal, Select, Textarea } from "@/components/ui";
import { APPT_SOURCE, APPT_STATUS, CALL_OUTCOME, MESSAGE_KIND, QUOTE_CATEGORY, QUOTE_STATUS } from "@/lib/demo/catalog";
import { quoteCovered, quoteTotal } from "@/lib/demo/seed";
import { addQuote, sendCampaign, update } from "@/lib/demo/store";
import type { DemoData, Quote } from "@/lib/demo/types";
import { cn, eur, fmtDate, fmtRelative, fmtTime } from "@/lib/utils";

export default function PatientPage() {
  const { id } = useParams<{ id: string }>();
  return <WithDemo>{(d) => <Patient d={d} id={id} />}</WithDemo>;
}

const TEMPLATES: { title: string; category: Quote["category"]; lines: Quote["lines"] }[] = [
  { title: "Implant + couronne", category: "implant", lines: [{ label: "Implant titane", amount: 1150, covered: 0 }, { label: "Pilier implantaire", amount: 350, covered: 0 }, { label: "Couronne sur implant", amount: 850, covered: 290 }] },
  { title: "Couronne céramique", category: "prothese", lines: [{ label: "Couronne céramique monolithique", amount: 680, covered: 420 }] },
  { title: "Traitement par aligneurs", category: "aligneurs", lines: [{ label: "Étude 3D", amount: 450, covered: 0 }, { label: "Aligneurs — traitement complet", amount: 3550, covered: 0 }, { label: "Contention", amount: 300, covered: 0 }] },
  { title: "Blanchiment ambulatoire", category: "esthetique", lines: [{ label: "Gouttières + produit", amount: 450, covered: 0 }] },
];

function Patient({ d, id }: { d: DemoData; id: string }) {
  const p = d.patients.find((x) => x.id === id);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [notes, setNotes] = useState(p?.notes ?? "");
  if (!p) return <Empty icon={UserRound} title="Patient introuvable" text="La démo a peut-être été réinitialisée." />;
  const pr = d.practitioners.find((x) => x.id === p.practitionerId)!;
  const appts = d.appointments.filter((a) => a.patientId === p.id).sort((a, b) => b.start.localeCompare(a.start));
  const upcoming = appts.filter((a) => new Date(a.start).getTime() > Date.now() && a.status !== "annule").reverse();
  const past = appts.filter((a) => new Date(a.start).getTime() <= Date.now());
  const quotes = d.quotes.filter((q) => q.patientId === p.id);
  const msgs = d.messages.filter((m) => m.patientId === p.id);
  const calls = d.calls.filter((c) => c.patientId === p.id);
  const overdue = p.recallDue && new Date(p.recallDue).getTime() < Date.now() && upcoming.length === 0;
  const noShows = past.filter((a) => a.status === "absent").length;

  return (
    <>
      <Link href="/demo/patients" className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-2 hover:text-ink">
        <ArrowLeft className="size-4" /> Patients
      </Link>
      <Card className="p-5 sm:p-6">
        <div className="flex flex-col gap-5 md:flex-row md:items-center">
          <Avatar name={`${p.firstName} ${p.lastName}`} size="lg" />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-extrabold text-ink">{p.firstName} {p.lastName}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-2">
              <span className="inline-flex items-center gap-1.5"><Phone className="size-3.5" />{p.phone || "—"}</span>
              <span className="inline-flex items-center gap-1.5"><Mail className="size-3.5" />{p.email || "—"}</span>
              <span>{new Date().getFullYear() - p.birthYear} ans</span>
              <span className="inline-flex items-center gap-1.5"><ShieldCheck className="size-3.5" />{p.mutuelle}</span>
              <span className="inline-flex items-center gap-1.5"><PractitionerDot color={pr.color} />{pr.name}</span>
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {p.tags.map((t) => <Badge key={t} tone={t === "Nouveau patient" ? "teal" : "rose"}>{t}</Badge>)}
              {overdue && <Badge tone="amber">Contrôle en retard</Badge>}
              {noShows > 0 && <Badge tone="rose">{noShows} absence(s)</Badge>}
              <Badge tone={p.smsOptIn ? "sky" : "slate"}>{p.smsOptIn ? "Accepte les SMS" : "Refuse les SMS"}</Badge>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/demo/agenda"><Button variant="secondary" icon={CalendarDays}>Nouveau RDV</Button></Link>
            <Button variant="secondary" icon={FilePlus2} onClick={() => setQuoteOpen(true)}>Créer un devis</Button>
            {overdue && (
              <Button icon={BellRing} onClick={() => { sendCampaign([p.id], "controle", (x) => `Bonjour ${x.firstName}, votre dernier contrôle date de plus d'un an. Réservez en 30 secondes ici : [lien de réservation]`); toast.success("Rappel de contrôle envoyé par SMS"); }}>
                Rappel contrôle
              </Button>
            )}
          </div>
        </div>
      </Card>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1.2fr_1fr] [&>*]:min-w-0">
        <div className="space-y-6">
          <Card>
            <CardHeader title="Rendez-vous" subtitle={`${upcoming.length} à venir · ${past.length} passés`} icon={CalendarDays} />
            <ul className="divide-y divide-line">
              {[...upcoming, ...past].slice(0, 10).map((a) => {
                const apr = d.practitioners.find((x) => x.id === a.practitionerId)!;
                return (
                  <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                    <div className="w-20 shrink-0 text-center">
                      <p className="text-xs font-semibold capitalize text-ink-3">{fmtDate(a.start, { weekday: "short", day: "numeric", month: "short" })}</p>
                      <p className="text-sm font-bold text-ink">{fmtTime(a.start)}</p>
                    </div>
                    <span className="h-9 w-1 rounded-full" style={{ background: apr.color }} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{a.motif}</p>
                      <p className="text-xs text-ink-3">{apr.name} · {APPT_SOURCE[a.source].short}</p>
                    </div>
                    <Badge tone={APPT_STATUS[a.status].tone}>{APPT_STATUS[a.status].label}</Badge>
                  </li>
                );
              })}
              {appts.length === 0 && <li className="px-5 py-6 text-sm text-ink-3">Aucun rendez-vous pour l&apos;instant.</li>}
            </ul>
          </Card>

          <Card>
            <CardHeader title="Devis" subtitle="Envoyés sur le téléphone du patient, signés en ligne" icon={FileSignature} />
            <ul className="divide-y divide-line">
              {quotes.length === 0 && <li className="px-5 py-6 text-sm text-ink-3">Aucun devis.</li>}
              {quotes.map((q) => (
                <li key={q.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">{q.title}</p>
                    <p className="text-xs text-ink-3">{QUOTE_CATEGORY[q.category]} · {fmtDate(q.createdAt)} · reste à charge {eur(quoteTotal(q) - quoteCovered(q))}</p>
                  </div>
                  <span className="text-sm font-bold text-ink">{eur(quoteTotal(q))}</span>
                  <Badge tone={QUOTE_STATUS[q.status].tone}>{QUOTE_STATUS[q.status].label}</Badge>
                  <Link href={`/devis/${q.id}`} target="_blank" className="text-xs font-semibold text-brand">Vue patient →</Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Échanges" subtitle="SMS, emails et appels, au même endroit" icon={MessageSquareText} />
            <ul className="max-h-[420px] space-y-3 overflow-y-auto p-5">
              {[...msgs.map((m) => ({ at: m.at, el: (
                <div className="rounded-2xl bg-sky-50 p-3">
                  <p className="text-[11px] font-bold text-sky-700">{m.channel === "sms" ? "SMS" : "Email"} · {MESSAGE_KIND[m.kind]} · {fmtRelative(m.at)}</p>
                  <p className="mt-1 text-sm text-ink">{m.body}</p>
                  {m.reply && <p className="mt-2 inline-block rounded-xl bg-white px-2.5 py-1 text-xs font-semibold text-ink ring-1 ring-line">Réponse : « {m.reply} »</p>}
                </div>
              ) })), ...calls.map((c) => ({ at: c.at, el: (
                <div className="rounded-2xl bg-teal-50 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-bold text-teal-700"><PhoneCall className="size-3" /> Appel · {CALL_OUTCOME[c.outcome].label} · {fmtRelative(c.at)}</p>
                  <p className="mt-1 text-sm text-ink">{c.summary}</p>
                </div>
              ) }))]
                .sort((a, b) => b.at.localeCompare(a.at))
                .map((x, i) => <li key={i}>{x.el}</li>)}
              {msgs.length + calls.length === 0 && <li className="text-sm text-ink-3">Pas encore d&apos;échange.</li>}
            </ul>
          </Card>
          <Card>
            <CardHeader title="Notes internes" icon={StickyNote} />
            <div className="space-y-3 p-5">
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Préférences, appréhensions, informations utiles pour l'équipe…" />
              <Button size="sm" variant="secondary" onClick={() => { update((s) => ({ ...s, patients: s.patients.map((x) => (x.id === p.id ? { ...x, notes } : x)) })); toast.success("Note enregistrée"); }}>
                Enregistrer
              </Button>
              <p className="text-[11px] text-ink-3">Fiche créée {fmtRelative(p.createdAt)} · dernière visite {p.lastVisit ? fmtRelative(p.lastVisit) : "—"} · prochain contrôle conseillé {p.recallDue ? fmtDate(p.recallDue, { month: "long", year: "numeric" }) : "—"}</p>
            </div>
          </Card>
        </div>
      </div>

      {quoteOpen && <NewQuote patientId={p.id} practitionerId={p.practitionerId} d={d} onClose={() => setQuoteOpen(false)} />}
    </>
  );
}

function NewQuote({ d, patientId, practitionerId, onClose }: { d: DemoData; patientId: string; practitionerId: string; onClose: () => void }) {
  const [tpl, setTpl] = useState(0);
  const [prac, setPrac] = useState(practitionerId);
  const t = TEMPLATES[tpl];
  return (
    <Modal
      open
      onClose={onClose}
      title="Créer un devis"
      subtitle="Envoyé par SMS et email, avec signature en ligne et relances automatiques."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Annuler</Button>
          <Button onClick={() => { const q = addQuote({ patientId, practitionerId: prac, title: t.title, category: t.category, lines: t.lines }); toast.success("Devis envoyé au patient", { description: "Relance automatique à J+2 si pas de signature." }); onClose(); window.open(`/devis/${q.id}`, "_blank"); }}>
            Envoyer au patient
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Modèle">
          <Select value={tpl} onChange={(e) => setTpl(Number(e.target.value))}>
            {TEMPLATES.map((x, i) => <option key={x.title} value={i}>{x.title}</option>)}
          </Select>
        </Field>
        <Field label="Praticien">
          <Select value={prac} onChange={(e) => setPrac(e.target.value)}>
            {d.practitioners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </Field>
        <div className="rounded-2xl border border-line">
          {t.lines.map((l) => (
            <div key={l.label} className="flex justify-between border-b border-line px-4 py-2.5 text-sm last:border-0">
              <span className="text-ink-2">{l.label}</span>
              <span className="font-semibold text-ink">{eur(l.amount)}</span>
            </div>
          ))}
          <div className={cn("flex justify-between rounded-b-2xl bg-slate-50 px-4 py-3 text-sm font-bold")}>
            <span>Total</span>
            <span>{eur(quoteTotal(t))}</span>
          </div>
        </div>
      </div>
    </Modal>
  );
}
