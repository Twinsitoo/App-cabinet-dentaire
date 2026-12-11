"use client";

import Link from "next/link";
import { toast } from "sonner";
import { ArrowRight, BellRing, CalendarDays, CheckCircle2, Euro, FileSignature, Inbox, PhoneCall, Sparkles, Star, UserX, Zap } from "lucide-react";
import { PageTitle } from "@/components/demo/shell";
import { ActivityFeed, PractitionerDot, WithDemo } from "@/components/demo/bits";
import { Badge, Button, Card, CardHeader, Kpi } from "@/components/ui";
import { APPT_STATUS } from "@/lib/demo/catalog";
import { quoteTotal } from "@/lib/demo/seed";
import { followUpQuote, replyReview, setMailStatus, update, logActivity } from "@/lib/demo/store";
import type { DemoData } from "@/lib/demo/types";
import { eur, fmtTime, sameDay, cn, pct } from "@/lib/utils";

export default function DashboardPage() {
  return <WithDemo>{(d) => <Dashboard d={d} />}</WithDemo>;
}

function Dashboard({ d }: { d: DemoData }) {
  const now = new Date();
  const today = d.appointments.filter((a) => sameDay(a.start, now) && a.status !== "annule").sort((a, b) => a.start.localeCompare(b.start));
  const confirmedToday = today.filter((a) => a.status !== "a_confirmer").length;
  const week = Date.now() - 7 * 86_400_000;
  const calls7 = d.calls.filter((c) => new Date(c.at).getTime() > week);
  const outOfHours = calls7.filter((c) => c.outOfHours).length;
  const openQuotes = d.quotes.filter((q) => q.status === "presente" || q.status === "relance");
  const signedMonth = d.quotes.filter((q) => q.status === "signe" && q.signedAt && new Date(q.signedAt).getTime() >= Date.now() - 30 * 86_400_000);
  const signedSum = signedMonth.reduce((s, q) => s + quoteTotal(q), 0);
  const past30 = d.appointments.filter((a) => new Date(a.start).getTime() < Date.now() && new Date(a.start).getTime() > Date.now() - 30 * 86_400_000);
  const noShow = past30.length ? (past30.filter((a) => a.status === "absent").length / past30.length) * 100 : 0;

  const tomorrow = new Date(now.getTime() + 86_400_000);
  const toConfirm = d.appointments.filter((a) => sameDay(a.start, tomorrow) && a.status === "a_confirmer");
  const mails = d.inbox.filter((m) => m.status === "a_valider" && m.draft);
  const reviews = d.reviews.filter((r) => !r.reply);
  const staleQuotes = openQuotes.filter((q) => Date.now() - new Date(q.createdAt).getTime() > 10 * 86_400_000).slice(0, 3);

  const pending = mails.length + reviews.length + staleQuotes.length + (toConfirm.length ? 1 : 0);

  function validateAll() {
    mails.forEach((m) => setMailStatus(m.id, "envoye"));
    reviews.forEach((r) => replyReview(r.id, r.suggestedReply));
    staleQuotes.forEach((q) => followUpQuote(q.id, "appel_ia", "Appel de l'assistante IA programmé : faire le point sur le devis et proposer un paiement échelonné.", true));
    if (toConfirm.length) remindAll();
    toast.success("Tout est validé", { description: `${pending} action(s) traitée(s) en un clic.` });
  }
  function remindAll() {
    update((s) => ({ ...s, appointments: s.appointments.map((a) => (toConfirm.some((t) => t.id === a.id) ? { ...a, reminderSent: true } : a)) }));
    logActivity("sms", "Rappels", `${toConfirm.length} rappel(s) J-1 renvoyé(s) avec appel IA en cas de silence`);
  }

  const greeting = now.getHours() < 18 ? "Bonjour" : "Bonsoir";

  return (
    <>
      <PageTitle
        title={`${greeting} Dr Marchand 👋`}
        subtitle={
          <>
            Depuis hier soir, l&apos;IA a traité <b className="text-ink">{d.calls.filter((c) => Date.now() - new Date(c.at).getTime() < 20 * 3600000).length} appels</b>, confirmé{" "}
            <b className="text-ink">{d.messages.filter((m) => m.reply === "OUI").length} rendez-vous</b> par SMS et relancé{" "}
            <b className="text-ink">{d.quotes.reduce((s, q) => s + q.followUps.filter((f) => Date.now() - new Date(f.at).getTime() < 7 * 86_400_000).length, 0)} devis</b> cette semaine.
          </>
        }
        actions={
          <Link href="/demo/agenda">
            <Button variant="secondary" icon={CalendarDays}>
              Agenda du jour
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi label="RDV aujourd'hui" value={today.length} icon={CalendarDays} hint={`${confirmedToday} confirmés`} />
        <Kpi label="Appels traités par l'IA (7 j)" value={calls7.length} icon={PhoneCall} tone="sky" hint={`dont ${outOfHours} hors horaires`} />
        <Kpi label="Devis en attente" value={eur(openQuotes.reduce((s, q) => s + quoteTotal(q), 0))} icon={FileSignature} tone="orange" hint={`${openQuotes.length} devis suivis`} />
        <Kpi label="Devis signés (30 j)" value={eur(signedSum)} icon={Euro} tone="violet" hint={`${signedMonth.length} signatures · lapins ${pct(noShow, 1)}`} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1.35fr_1fr] [&>*]:min-w-0">
        <div className="space-y-6">
          {/* À valider */}
          <Card>
            <CardHeader
              title="À valider en un clic"
              subtitle="L'IA prépare, vous décidez. Rien ne part sans votre accord."
              icon={Zap}
              action={
                pending > 0 && (
                  <Button size="sm" icon={CheckCircle2} onClick={validateAll}>
                    Tout valider ({pending})
                  </Button>
                )
              }
            />
            {pending === 0 ? (
              <div className="flex items-center gap-3 px-5 py-8 text-sm text-ink-2">
                <CheckCircle2 className="size-5 text-brand" /> Tout est à jour. Profitez du café ☕
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {toConfirm.length > 0 && (
                  <Row icon={BellRing} tone="bg-sky-50 text-sky-700" title={`${toConfirm.length} RDV de demain sans confirmation`} text="Relance SMS + appel de l'assistante IA si pas de réponse d'ici 18h." action={<Button size="sm" variant="soft" onClick={() => { remindAll(); toast.success("Relances programmées"); }}>Relancer</Button>} />
                )}
                {mails.slice(0, 3).map((m) => (
                  <Row key={m.id} icon={Inbox} tone="bg-slate-100 text-slate-700" title={`Réponse à ${m.from}`} text={m.subject} badge={m.urgency === "haute" ? <Badge tone="rose">Urgent</Badge> : undefined} action={<Button size="sm" variant="soft" onClick={() => { setMailStatus(m.id, "envoye"); toast.success("Réponse envoyée"); }}>Envoyer</Button>} href="/demo/messagerie" />
                ))}
                {reviews.slice(0, 2).map((r) => (
                  <Row key={r.id} icon={Star} tone="bg-amber-50 text-amber-700" title={`Avis ${r.rating}★ de ${r.author}`} text={`Réponse proposée : « ${r.suggestedReply.slice(0, 90)}… »`} action={<Button size="sm" variant="soft" onClick={() => { replyReview(r.id, r.suggestedReply); toast.success("Réponse publiée"); }}>Publier</Button>} href="/demo/avis" />
                ))}
                {staleQuotes.map((q) => {
                  const p = d.patients.find((x) => x.id === q.patientId)!;
                  return (
                    <Row key={q.id} icon={FileSignature} tone="bg-orange-50 text-orange-700" title={`Devis de ${p.firstName} ${p.lastName} sans réponse`} text={`${q.title} · ${eur(quoteTotal(q))} · ${q.followUps.length} relance(s) déjà faite(s)`} action={<Button size="sm" variant="soft" onClick={() => { followUpQuote(q.id, "appel_ia", "Appel de l'assistante IA programmé : faire le point sur le devis et proposer un paiement échelonné.", true); toast.success("Appel IA programmé"); }}>Appel IA</Button>} href="/demo/devis" />
                  );
                })}
              </ul>
            )}
          </Card>

          {/* Agenda du jour */}
          <Card>
            <CardHeader title="Aujourd'hui au cabinet" subtitle={`${today.length} rendez-vous · ${d.practitioners.length} praticiens`} icon={CalendarDays} action={<Link href="/demo/agenda" className="inline-flex items-center gap-1 text-xs font-semibold text-brand">Agenda <ArrowRight className="size-3.5" /></Link>} />
            <div className="grid gap-px bg-line md:grid-cols-3">
              {d.practitioners.map((p) => {
                const list = today.filter((a) => a.practitionerId === p.id);
                return (
                  <div key={p.id} className="bg-white p-4">
                    <p className="flex items-center gap-2 text-sm font-bold text-ink">
                      <PractitionerDot color={p.color} /> {p.name}
                    </p>
                    <ul className="mt-3 space-y-1.5">
                      {list.length === 0 && <li className="text-xs text-ink-3">Pas de consultation aujourd&apos;hui</li>}
                      {list.slice(0, 7).map((a) => {
                        const pt = d.patients.find((x) => x.id === a.patientId)!;
                        const past = new Date(a.start).getTime() + a.duration * 60000 < Date.now();
                        return (
                          <li key={a.id} className={cn("flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs", past ? "opacity-50" : "bg-slate-50")}>
                            <span className="w-10 font-bold tabular-nums text-ink-2">{fmtTime(a.start)}</span>
                            <span className="min-w-0 flex-1 truncate font-semibold text-ink">{pt.firstName} {pt.lastName[0]}.</span>
                            {a.status === "absent" ? <UserX className="size-3.5 text-rose-500" /> : <Badge tone={APPT_STATUS[a.status].tone}>{APPT_STATUS[a.status].label}</Badge>}
                          </li>
                        );
                      })}
                      {list.length > 7 && <li className="px-2 text-[11px] font-semibold text-ink-3">+ {list.length - 7} autres</li>}
                    </ul>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Activité IA */}
        <Card className="self-start">
          <CardHeader title="Ce que l'IA a fait pour vous" subtitle="Mis à jour en temps réel · activez le mode live en haut" icon={Sparkles} />
          <ActivityFeed items={d.activity} limit={14} />
        </Card>
      </div>
    </>
  );
}

function Row({ icon: Icon, tone, title, text, action, badge, href }: { icon: React.ComponentType<{ className?: string }>; tone: string; title: string; text: string; action: React.ReactNode; badge?: React.ReactNode; href?: string }) {
  const body = (
    <div className="min-w-0 flex-1">
      <p className="flex items-center gap-2 text-sm font-semibold text-ink">
        <span className="truncate">{title}</span> {badge}
      </p>
      <p className="truncate text-xs text-ink-3">{text}</p>
    </div>
  );
  return (
    <li className="flex items-center gap-3 px-5 py-3">
      <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", tone)}>
        <Icon className="size-4" />
      </span>
      {href ? (
        <Link href={href} className="min-w-0 flex-1 hover:opacity-80">
          {body}
        </Link>
      ) : (
        body
      )}
      {action}
    </li>
  );
}
