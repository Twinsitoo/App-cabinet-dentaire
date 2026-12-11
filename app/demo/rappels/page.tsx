"use client";

import { useState } from "react";
import { toast } from "sonner";
import { BellRing, CalendarClock, CheckCircle2, History, MessageSquareText, RefreshCcw, Send, Users, UserX } from "lucide-react";
import { PageTitle } from "@/components/demo/shell";
import { WithDemo } from "@/components/demo/bits";
import { Badge, Button, Card, CardHeader, Kpi, Tabs } from "@/components/ui";
import { MESSAGE_KIND } from "@/lib/demo/catalog";
import { patientName, sendCampaign, update, logActivity } from "@/lib/demo/store";
import type { DemoData } from "@/lib/demo/types";
import { cn, fmtDate, fmtRelative, fmtTime, pct } from "@/lib/utils";

export default function RappelsPage() {
  return <WithDemo>{(d) => <Rappels d={d} />}</WithDemo>;
}

function Rappels({ d }: { d: DemoData }) {
  const [tab, setTab] = useState<"rdv" | "controles" | "historique">("rdv");
  const now = Date.now();
  const upcoming = d.appointments.filter((a) => a.status !== "annule" && new Date(a.start).getTime() > now && new Date(a.start).getTime() - now < 2.2 * 86_400_000).sort((a, b) => a.start.localeCompare(b.start));
  const week = now - 7 * 86_400_000;
  const sms7 = d.messages.filter((m) => new Date(m.at).getTime() > week);
  const reminders = d.messages.filter((m) => m.kind === "rappel");
  const confirmRate = reminders.length ? (reminders.filter((m) => m.reply === "OUI").length / reminders.length) * 100 : 0;
  const past30 = d.appointments.filter((a) => new Date(a.start).getTime() < now && new Date(a.start).getTime() > now - 30 * 86_400_000);
  const noShow = past30.length ? (past30.filter((a) => a.status === "absent").length / past30.length) * 100 : 0;
  const refilled = d.appointments.filter((a) => a.source === "liste_attente").length;

  const nextAppt = new Set(d.appointments.filter((a) => new Date(a.start).getTime() > now && a.status !== "annule").map((a) => a.patientId));
  const overdue = d.patients.filter((p) => p.recallDue && new Date(p.recallDue).getTime() < now && !nextAppt.has(p.id) && p.smsOptIn);
  const recentlyReminded = new Set(d.messages.filter((m) => m.kind === "controle" && now - new Date(m.at).getTime() < 14 * 86_400_000).map((m) => m.patientId));
  const [sel, setSel] = useState<Set<string>>(() => new Set());
  const toRemind = overdue.filter((p) => !recentlyReminded.has(p.id));

  return (
    <>
      <PageTitle title="Rappels & SMS" subtitle="Rappels de RDV, liste d'attente et rappels de contrôle : les fauteuils restent pleins." />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi label="SMS envoyés (7 j)" value={sms7.length} icon={MessageSquareText} tone="sky" hint="rappels, confirmations, relances" />
        <Kpi label="Confirmés par « OUI »" value={pct(confirmRate)} icon={CheckCircle2} hint="des rappels de RDV" />
        <Kpi label="Taux de lapins (30 j)" value={pct(noShow, 1)} icon={UserX} tone="rose" hint="appel IA si pas de réponse" />
        <Kpi label="Créneaux repris" value={refilled} icon={RefreshCcw} tone="violet" hint="grâce à la liste d'attente" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1fr_340px] [&>*]:min-w-0">
        <Card>
          <div className="border-b border-line p-4">
            <Tabs
              value={tab}
              onChange={setTab}
              items={[
                { value: "rdv", label: "Rappels des 48 h", icon: BellRing, count: upcoming.length },
                { value: "controles", label: "Contrôles annuels", icon: Users, count: toRemind.length },
                { value: "historique", label: "Historique", icon: History },
              ]}
            />
          </div>

          {tab === "rdv" && (
            <ul className="divide-y divide-line">
              {upcoming.slice(0, 40).map((a) => {
                const p = d.patients.find((x) => x.id === a.patientId)!;
                const status = a.confirmedBySms ? { t: "Confirmé « OUI »", tone: "teal" } : a.reminderSent ? { t: "SMS envoyé, sans réponse", tone: "amber" } : { t: "SMS programmé J-2", tone: "slate" };
                return (
                  <li key={a.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                    <div className="w-24 shrink-0">
                      <p className="text-xs font-semibold capitalize text-ink-3">{fmtDate(a.start, { weekday: "short", day: "numeric" })}</p>
                      <p className="text-sm font-bold text-ink">{fmtTime(a.start)}</p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{p.firstName} {p.lastName}</p>
                      <p className="truncate text-xs text-ink-3">{a.motif} · {p.phone}</p>
                    </div>
                    <Badge tone={status.tone} dot>{status.t}</Badge>
                    {!a.confirmedBySms && (
                      <Button size="sm" variant="ghost" onClick={() => {
                        update((s) => ({ ...s, appointments: s.appointments.map((x) => (x.id === a.id ? { ...x, reminderSent: true } : x)) }));
                        logActivity("sms", "Rappels", `Rappel renvoyé à ${p.firstName} ${p.lastName}`);
                        toast.success("Rappel envoyé", { description: "Appel IA automatique si pas de réponse d'ici la veille 18h." });
                      }}>
                        Relancer
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {tab === "controles" && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-slate-50 px-5 py-3">
                <p className="text-sm text-ink-2"><b className="text-ink">{toRemind.length}</b> patients n&apos;ont pas fait leur contrôle depuis plus d&apos;un an et n&apos;ont aucun RDV prévu.</p>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => setSel(sel.size === toRemind.length ? new Set() : new Set(toRemind.map((p) => p.id)))}>
                    {sel.size === toRemind.length && toRemind.length ? "Tout décocher" : "Tout sélectionner"}
                  </Button>
                  <Button size="sm" icon={Send} disabled={!sel.size} onClick={() => {
                    sendCampaign([...sel], "controle", (p) => `Bonjour ${p.firstName}, votre dernier contrôle au cabinet des Brotteaux date de plus d'un an. Réservez en 30 secondes ici : [lien de réservation]`);
                    toast.success(`${sel.size} SMS envoyés`, { description: "Relance automatique dans 15 jours pour ceux qui n'ont pas réservé." });
                    setSel(new Set());
                  }}>
                    Envoyer ({sel.size})
                  </Button>
                </div>
              </div>
              <ul className="divide-y divide-line">
                {overdue.map((p) => {
                  const done = recentlyReminded.has(p.id);
                  return (
                    <li key={p.id} className={cn("flex items-center gap-3 px-5 py-3", done && "opacity-60")}>
                      <input type="checkbox" disabled={done} checked={sel.has(p.id)} onChange={(e) => { const n = new Set(sel); if (e.target.checked) n.add(p.id); else n.delete(p.id); setSel(n); }} className="size-4 accent-teal-600" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-ink">{p.firstName} {p.lastName}</p>
                        <p className="text-xs text-ink-3">Dernière visite {p.lastVisit ? fmtRelative(p.lastVisit) : "—"} · {p.phone}</p>
                      </div>
                      {done ? <Badge tone="sky">Rappelé récemment</Badge> : <Badge tone="amber">À rappeler</Badge>}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {tab === "historique" && (
            <ul className="max-h-[640px] divide-y divide-line overflow-y-auto">
              {d.messages.slice(0, 60).map((m) => (
                <li key={m.id} className="px-5 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-ink">{patientName(d, m.patientId)}</span>
                    <Badge tone="sky">{m.channel === "sms" ? "SMS" : "Email"}</Badge>
                    <Badge>{MESSAGE_KIND[m.kind]}</Badge>
                    <span className="ml-auto text-[11px] text-ink-3">{fmtRelative(m.at)}</span>
                  </div>
                  <p className="mt-1 text-xs text-ink-2">{m.body}</p>
                  {m.reply && <p className="mt-1 text-xs font-semibold text-teal-700">↳ « {m.reply} »</p>}
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Aperçu téléphone */}
        <div className="space-y-6">
          <div className="mx-auto w-full max-w-[320px] rounded-[44px] border-[10px] border-ink bg-ink shadow-2xl">
            <div className="overflow-hidden rounded-[34px] bg-[#f2f2f7]">
              <div className="flex items-center gap-2 border-b border-black/5 bg-white/80 px-4 pb-3 pt-6 text-center">
                <div className="mx-auto">
                  <span className="mx-auto grid size-9 place-items-center rounded-full bg-gradient-to-br from-teal-400 to-teal-700 text-xs font-bold text-white">CB</span>
                  <p className="mt-1 text-[11px] font-semibold text-ink">Cabinet Brotteaux</p>
                </div>
              </div>
              <div className="space-y-2 p-3 text-[13px] leading-snug">
                <p className="text-center text-[10px] text-ink-3">Hier 10:00</p>
                <p className="max-w-[85%] rounded-2xl rounded-bl-sm bg-white px-3 py-2 text-ink">Cabinet des Brotteaux : rappel de votre RDV demain à 9h30 avec le Dr Marchand. Répondez OUI pour confirmer ou ANNULER.</p>
                <p className="ml-auto max-w-[40%] rounded-2xl rounded-br-sm bg-[#34c759] px-3 py-2 text-right text-white">OUI</p>
                <p className="max-w-[85%] rounded-2xl rounded-bl-sm bg-white px-3 py-2 text-ink">Merci, c&apos;est confirmé ! À demain 😊</p>
                <p className="text-center text-[10px] text-ink-3">Aujourd&apos;hui 08:12</p>
                <p className="max-w-[85%] rounded-2xl rounded-bl-sm bg-white px-3 py-2 text-ink">Bonne nouvelle : un créneau s&apos;est libéré aujourd&apos;hui à 16h pour votre détartrage. Répondez OUI pour le prendre.</p>
                <p className="ml-auto max-w-[40%] rounded-2xl rounded-br-sm bg-[#34c759] px-3 py-2 text-right text-white">OUI !</p>
              </div>
            </div>
          </div>
          <Card>
            <CardHeader title="Règles en place" icon={CalendarClock} />
            <ul className="space-y-2.5 p-5 text-xs text-ink-2">
              <li>• <b className="text-ink">J-2 à 10h</b> : SMS de rappel avec OUI / ANNULER</li>
              <li>• <b className="text-ink">J-1 à 14h</b> : relance si pas de réponse</li>
              <li>• <b className="text-ink">J-1 à 18h</b> : appel de l&apos;assistante IA</li>
              <li>• <b className="text-ink">Annulation</b> : SMS à la liste d&apos;attente, par vagues de 3</li>
              <li>• <b className="text-ink">Absence</b> : SMS « on reprogramme ? » le soir même</li>
              <li>• <b className="text-ink">Pas de SMS</b> aux patients qui les refusent</li>
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
