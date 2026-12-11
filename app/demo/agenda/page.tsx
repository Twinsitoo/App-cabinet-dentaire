"use client";

import { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { CalendarPlus, ChevronLeft, ChevronRight, Clock, Globe, ListPlus, MessageSquareText, PhoneCall, RefreshCcw, Store, UserCheck, UserX, XCircle, CheckCircle2, Hourglass } from "lucide-react";
import { PageTitle } from "@/components/demo/shell";
import { PractitionerDot, WithDemo } from "@/components/demo/bits";
import { Badge, Button, Card, CardHeader, Field, Input, Modal, Select, Tabs } from "@/components/ui";
import { APPT_SOURCE, APPT_STATUS, MOTIFS } from "@/lib/demo/catalog";
import { addAppointment, fillFromWaitlist, findOrCreatePatient, patientName, setApptStatus } from "@/lib/demo/store";
import { blocksFor, DAY_END, DAY_START } from "@/lib/demo/slots";
import type { Appointment, ApptSource, DemoData } from "@/lib/demo/types";
import { addDays, cn, fmtDate, fmtDateLong, fmtRelative, fmtTime, sameDay, startOfDay } from "@/lib/utils";

const PX_PER_MIN = 1.45;
const SOURCE_ICON: Record<ApptSource, React.ComponentType<{ className?: string }>> = { telephone_ia: PhoneCall, en_ligne: Globe, cabinet: Store, liste_attente: RefreshCcw };

export default function AgendaPage() {
  return <WithDemo>{(d) => <Agenda d={d} />}</WithDemo>;
}

type Col = { key: string; label: string; sub?: string; date: Date; practitionerId?: string; color?: string };

function Agenda({ d }: { d: DemoData }) {
  const [view, setView] = useState<"jour" | "semaine">("jour");
  const [date, setDate] = useState(() => {
    const t = new Date();
    return t.getDay() === 0 ? addDays(startOfDay(t), 1) : startOfDay(t);
  });
  const [prac, setPrac] = useState(d.practitioners[0].id);
  const [selected, setSelected] = useState<Appointment | null>(null);
  const [creating, setCreating] = useState<{ start: Date; practitionerId: string } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(t);
  }, []);

  const cols: Col[] = useMemo(() => {
    if (view === "jour") return d.practitioners.map((p) => ({ key: p.id, label: p.name, sub: p.chair, date, practitionerId: p.id, color: p.color }));
    const monday = addDays(date, -((date.getDay() + 6) % 7));
    return Array.from({ length: 6 }, (_, i) => {
      const day = addDays(monday, i);
      return { key: day.toISOString(), label: fmtDate(day, { weekday: "short", day: "numeric" }), date: day, practitionerId: prac };
    });
  }, [view, date, d.practitioners, prac]);

  const shift = (n: number) => setDate((x) => {
    let next = addDays(x, view === "jour" ? n : n * 7);
    if (view === "jour" && next.getDay() === 0) next = addDays(next, n > 0 ? 1 : -1);
    return next;
  });

  const visible = d.appointments.filter((a) => a.status !== "annule" && cols.some((c) => sameDay(a.start, c.date) && (!c.practitionerId || c.practitionerId === a.practitionerId)));
  const confirmed = visible.filter((a) => a.status === "confirme" || a.status === "arrive" || a.status === "termine").length;
  const fromIa = visible.filter((a) => a.source === "telephone_ia" || a.source === "en_ligne").length;
  const hours = Array.from({ length: Math.ceil((DAY_END - DAY_START) / 60) }, (_, i) => DAY_START / 60 + i);
  const height = (DAY_END - DAY_START) * PX_PER_MIN;
  const selPatient = selected ? d.patients.find((p) => p.id === selected.patientId) : null;
  const selPrac = selected ? d.practitioners.find((p) => p.id === selected.practitionerId) : null;

  return (
    <>
      <PageTitle
        title="Agenda"
        subtitle={`${visible.length} RDV affichés · ${confirmed} confirmés · ${fromIa} pris sans l'équipe (IA ou en ligne)`}
        actions={
          <>
            <Link href="/rdv" target="_blank">
              <Button variant="secondary" icon={Globe}>Page de réservation patient</Button>
            </Link>
            <Button icon={CalendarPlus} onClick={() => setCreating({ start: new Date(new Date(date).setHours(10, 0, 0, 0)), practitionerId: view === "jour" ? d.practitioners[0].id : prac })}>
              Nouveau RDV
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 2xl:grid-cols-[1fr_320px] [&>*]:min-w-0">
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
            <div className="flex items-center gap-1">
              <Button size="sm" variant="ghost" onClick={() => shift(-1)} aria-label="Précédent"><ChevronLeft className="size-4" /></Button>
              <Button size="sm" variant="secondary" onClick={() => setDate(startOfDay(new Date()))}>Aujourd&apos;hui</Button>
              <Button size="sm" variant="ghost" onClick={() => shift(1)} aria-label="Suivant"><ChevronRight className="size-4" /></Button>
            </div>
            <p className="text-sm font-bold capitalize text-ink">{view === "jour" ? fmtDateLong(date) : `Semaine du ${fmtDate(cols[0].date, { day: "numeric", month: "long" })}`}</p>
            <div className="ml-auto flex items-center gap-2">
              {view === "semaine" && (
                <Select value={prac} onChange={(e) => setPrac(e.target.value)} className="h-8 w-auto text-xs">
                  {d.practitioners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </Select>
              )}
              <Tabs value={view} onChange={setView} items={[{ value: "jour", label: "Jour" }, { value: "semaine", label: "Semaine" }]} />
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[720px]">
              {/* En-têtes */}
              <div className="sticky top-0 z-10 grid border-b border-line bg-white" style={{ gridTemplateColumns: `56px repeat(${cols.length}, 1fr)` }}>
                <div />
                {cols.map((c) => (
                  <div key={c.key} className={cn("border-l border-line px-3 py-2.5", sameDay(c.date, new Date()) && view === "semaine" && "bg-teal-50/60")}>
                    <p className="flex items-center gap-2 truncate text-sm font-bold capitalize text-ink">
                      {c.color && <PractitionerDot color={c.color} />} {c.label}
                    </p>
                    {c.sub && <p className="text-[11px] text-ink-3">{c.sub}</p>}
                  </div>
                ))}
              </div>
              {/* Grille */}
              <div className="relative grid" style={{ gridTemplateColumns: `56px repeat(${cols.length}, 1fr)`, height }}>
                <div className="relative">
                  {hours.map((h) => (
                    <span key={h} className="absolute right-2 -translate-y-1/2 text-[11px] font-semibold tabular-nums text-ink-3" style={{ top: (h * 60 - DAY_START) * PX_PER_MIN }}>
                      {h > DAY_START / 60 && `${h}:00`}
                    </span>
                  ))}
                </div>
                {cols.map((c) => {
                  const blocks = blocksFor(c.date);
                  const appts = visible.filter((a) => sameDay(a.start, c.date) && a.practitionerId === c.practitionerId);
                  return (
                    <div
                      key={c.key}
                      className="relative border-l border-line bg-slate-50/70"
                      onClick={(e) => {
                        const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
                        const min = DAY_START + Math.floor((e.clientY - rect.top) / PX_PER_MIN / 15) * 15;
                        const start = new Date(c.date);
                        start.setHours(Math.floor(min / 60), min % 60, 0, 0);
                        setCreating({ start, practitionerId: c.practitionerId! });
                      }}
                    >
                      {/* plages ouvertes */}
                      {blocks.map(([s, e]) => (
                        <div key={s} className="absolute inset-x-0 bg-white" style={{ top: (s - DAY_START) * PX_PER_MIN, height: (e - s) * PX_PER_MIN }} />
                      ))}
                      {hours.map((h) => (
                        <div key={h} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-line" style={{ top: (h * 60 - DAY_START) * PX_PER_MIN }} />
                      ))}
                      {/* créneau d'urgence réservé */}
                      {blocks.length > 1 && (
                        <div className="pointer-events-none absolute inset-x-1 rounded-md border border-dashed border-rose-300 bg-rose-50/50 px-1.5 text-[10px] font-semibold text-rose-500" style={{ top: (11 * 60 + 30 - DAY_START) * PX_PER_MIN, height: 30 * PX_PER_MIN }}>
                          Urgences
                        </div>
                      )}
                      {appts.map((a) => {
                        const st = new Date(a.start);
                        const top = (st.getHours() * 60 + st.getMinutes() - DAY_START) * PX_PER_MIN;
                        const p = d.patients.find((x) => x.id === a.patientId);
                        const pr = d.practitioners.find((x) => x.id === a.practitionerId)!;
                        const Icon = SOURCE_ICON[a.source];
                        return (
                          <button
                            key={a.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelected(a);
                            }}
                            className={cn(
                              "absolute inset-x-1 overflow-hidden rounded-lg border-l-[3px] px-2 py-1 text-left shadow-sm transition hover:z-10 hover:shadow-md",
                              a.status === "absent" && "opacity-60 [background-image:repeating-linear-gradient(135deg,transparent,transparent_6px,rgba(225,29,72,0.08)_6px,rgba(225,29,72,0.08)_12px)]",
                              a.status === "termine" && "opacity-70",
                            )}
                            style={{ top: top + 1, height: a.duration * PX_PER_MIN - 2, borderColor: pr.color, background: `linear-gradient(${pr.color}17, ${pr.color}17), #fff` }}
                          >
                            <span className="flex items-center gap-1 text-[11px] font-bold text-ink">
                              <span className="tabular-nums">{fmtTime(a.start)}</span>
                              <span className="truncate">{p ? `${p.firstName} ${p.lastName}` : "Patient"}</span>
                              <Icon className="ml-auto size-3 shrink-0 text-ink-3" />
                            </span>
                            {a.duration >= 30 && <span className="block truncate text-[10px] text-ink-2">{a.motif}</span>}
                            {a.duration >= 45 && (
                              <span className="mt-0.5 flex items-center gap-1 text-[10px] font-semibold">
                                {a.status === "a_confirmer" ? <span className="text-amber-600">◌ à confirmer</span> : a.status === "absent" ? <span className="text-rose-600">✕ absent</span> : <span className="text-teal-700">✓ {a.confirmedBySms ? "confirmé SMS" : APPT_STATUS[a.status].label.toLowerCase()}</span>}
                              </span>
                            )}
                          </button>
                        );
                      })}
                      {sameDay(c.date, new Date(now)) && (() => {
                        const n = new Date(now);
                        const m = n.getHours() * 60 + n.getMinutes();
                        if (m < DAY_START || m > DAY_END) return null;
                        return (
                          <div className="pointer-events-none absolute inset-x-0 z-20 h-0.5 bg-rose-500" style={{ top: (m - DAY_START) * PX_PER_MIN }}>
                            <span className="absolute -left-1 -top-1 size-2.5 rounded-full bg-rose-500" />
                          </div>
                        );
                      })()}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4 border-t border-line px-4 py-3 text-[11px] text-ink-3">
            {(Object.keys(APPT_SOURCE) as ApptSource[]).map((k) => {
              const Icon = SOURCE_ICON[k];
              return (
                <span key={k} className="inline-flex items-center gap-1.5">
                  <Icon className="size-3.5" /> {APPT_SOURCE[k].label}
                </span>
              );
            })}
            <span className="ml-auto">Cliquez sur un créneau vide pour ajouter un RDV</span>
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Liste d'attente" subtitle="Prévenus automatiquement dès qu'un créneau se libère" icon={ListPlus} />
            <ul className="divide-y divide-line">
              {d.waitlist.length === 0 && <li className="px-5 py-6 text-sm text-ink-3">Liste vide : tous les patients ont trouvé un créneau.</li>}
              {d.waitlist.map((w) => {
                const pr = d.practitioners.find((p) => p.id === w.practitionerId)!;
                return (
                  <li key={w.id} className="px-5 py-3">
                    <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                      <PractitionerDot color={pr.color} /> {patientName(d, w.patientId)}
                    </p>
                    <p className="text-xs text-ink-2">{w.motif} · {w.wish}</p>
                    <p className="text-[11px] text-ink-3">Inscrit {fmtRelative(w.addedAt)}</p>
                  </li>
                );
              })}
            </ul>
          </Card>
          <Card className="p-5">
            <p className="text-sm font-bold text-ink">Comment ça marche</p>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-ink-2">
              <li className="flex gap-2"><MessageSquareText className="size-4 shrink-0 text-brand" /> SMS de rappel à J-2 avec réponse OUI / ANNULER, relance à J-1, appel IA si silence.</li>
              <li className="flex gap-2"><RefreshCcw className="size-4 shrink-0 text-brand" /> Une annulation libère le créneau : il part aussitôt à la liste d&apos;attente.</li>
              <li className="flex gap-2"><Clock className="size-4 shrink-0 text-brand" /> Une plage d&apos;urgence est gardée chaque jour : l&apos;IA y place les douleurs.</li>
            </ul>
          </Card>
        </div>
      </div>

      {/* Détail RDV */}
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.motif ?? ""}
        subtitle={selected ? `${fmtDateLong(selected.start)} · ${fmtTime(selected.start)} · ${selected.duration} min` : ""}
        footer={
          selected && (
            <>
              {new Date(selected.start).getTime() > Date.now() ? (
                <>
                  <Button variant="secondary" icon={XCircle} onClick={() => {
                    const name = fillFromWaitlist(selected.id);
                    if (name) toast.success("Créneau repris par la liste d'attente", { description: `${name} a répondu OUI au SMS.` });
                    else { setApptStatus(selected.id, "annule"); toast.message("RDV annulé"); }
                    setSelected(null);
                  }}>
                    Annuler → liste d&apos;attente
                  </Button>
                  {selected.status === "a_confirmer" && (
                    <Button icon={CheckCircle2} onClick={() => { setApptStatus(selected.id, "confirme"); toast.success("RDV confirmé"); setSelected(null); }}>Marquer confirmé</Button>
                  )}
                  {selected.status !== "a_confirmer" && (
                    <Button icon={UserCheck} onClick={() => { setApptStatus(selected.id, "arrive"); toast.success("Patient en salle d'attente"); setSelected(null); }}>Patient arrivé</Button>
                  )}
                </>
              ) : (
                <>
                  <Button variant="secondary" icon={UserX} onClick={() => { setApptStatus(selected.id, "absent"); toast.message("Absence notée", { description: "Un SMS de reprise de RDV est envoyé au patient." }); setSelected(null); }}>Absent</Button>
                  <Button icon={CheckCircle2} onClick={() => { setApptStatus(selected.id, "termine"); toast.success("Séance terminée", { description: "Demande d'avis Google programmée dans 2 h." }); setSelected(null); }}>Terminé</Button>
                </>
              )}
            </>
          )
        }
      >
        {selected && selPatient && selPrac && (
          <div className="space-y-4">
            <Link href={`/demo/patients/${selPatient.id}`} className="flex items-center justify-between rounded-2xl border border-line p-4 hover:border-teal-300">
              <div>
                <p className="font-bold text-ink">{selPatient.firstName} {selPatient.lastName}</p>
                <p className="text-sm text-ink-3">{selPatient.phone} · {selPatient.mutuelle}</p>
              </div>
              <span className="text-xs font-semibold text-brand">Fiche patient →</span>
            </Link>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-ink-3">Praticien</dt><dd className="mt-0.5 font-semibold text-ink">{selPrac.name}</dd></div>
              <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-ink-3">Statut</dt><dd className="mt-1"><Badge tone={APPT_STATUS[selected.status].tone}>{APPT_STATUS[selected.status].label}</Badge></dd></div>
              <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-ink-3">Pris par</dt><dd className="mt-0.5 font-semibold text-ink">{APPT_SOURCE[selected.source].label}</dd></div>
              <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-ink-3">Rappel SMS</dt><dd className="mt-0.5 font-semibold text-ink">{selected.confirmedBySms ? "Confirmé par « OUI »" : selected.reminderSent ? "Envoyé, en attente" : "Programmé à J-2"}</dd></div>
            </dl>
            {selPatient.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">{selPatient.tags.map((t) => <Badge key={t} tone="rose">{t}</Badge>)}</div>
            )}
            {selected.status === "a_confirmer" && (
              <p className="flex gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                <Hourglass className="size-4 shrink-0" /> Pas encore de réponse au SMS. Sans confirmation la veille à 18h, l&apos;assistante IA appelle le patient.
              </p>
            )}
          </div>
        )}
      </Modal>

      {creating && <NewAppointment d={d} initial={creating} onClose={() => setCreating(null)} />}
    </>
  );
}

function NewAppointment({ d, initial, onClose }: { d: DemoData; initial: { start: Date; practitionerId: string }; onClose: () => void }) {
  const [patientId, setPatientId] = useState<string>("");
  const [q, setQ] = useState("");
  const [motif, setMotif] = useState(MOTIFS[0].label);
  const [prac, setPrac] = useState(initial.practitionerId);
  const pad = (n: number) => String(n).padStart(2, "0");
  const [day, setDay] = useState(`${initial.start.getFullYear()}-${pad(initial.start.getMonth() + 1)}-${pad(initial.start.getDate())}`);
  const [time, setTime] = useState(`${pad(initial.start.getHours())}:${pad(initial.start.getMinutes())}`);
  const [newP, setNewP] = useState({ firstName: "", lastName: "", phone: "" });
  const matches = q.length > 1 ? d.patients.filter((p) => `${p.firstName} ${p.lastName} ${p.phone}`.toLowerCase().includes(q.toLowerCase())).slice(0, 5) : [];

  function save() {
    let pid = patientId;
    if (!pid) {
      if (!newP.firstName || !newP.lastName) return toast.error("Choisissez un patient ou créez-en un.");
      pid = findOrCreatePatient({ ...newP, email: "" }, "cabinet").id;
    }
    const m = MOTIFS.find((x) => x.label === motif)!;
    const start = new Date(`${day}T${time}:00`);
    addAppointment({ patientId: pid, practitionerId: prac, start: start.toISOString(), duration: m.duration, motif, status: "confirme", source: "cabinet" });
    toast.success("RDV ajouté", { description: "SMS de confirmation envoyé, rappel programmé à J-2." });
    onClose();
  }

  return (
    <Modal open onClose={onClose} title="Nouveau rendez-vous" subtitle="Le patient reçoit sa confirmation par SMS." footer={<><Button variant="ghost" onClick={onClose}>Annuler</Button><Button onClick={save}>Enregistrer</Button></>}>
      <div className="space-y-4">
        <Field label="Patient">
          {patientId ? (
            <div className="flex items-center justify-between rounded-xl border border-teal-300 bg-teal-50 px-3 py-2 text-sm">
              <span className="font-semibold text-ink">{patientName(d, patientId)}</span>
              <button className="text-xs font-semibold text-brand" onClick={() => setPatientId("")}>Changer</button>
            </div>
          ) : (
            <>
              <Input placeholder="Rechercher par nom ou téléphone…" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
              {matches.length > 0 && (
                <ul className="mt-1 divide-y divide-line rounded-xl border border-line">
                  {matches.map((p) => (
                    <li key={p.id}>
                      <button className="flex w-full justify-between px-3 py-2 text-left text-sm hover:bg-slate-50" onClick={() => setPatientId(p.id)}>
                        <span className="font-semibold text-ink">{p.firstName} {p.lastName}</span>
                        <span className="text-ink-3">{p.phone}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </Field>
        {!patientId && (
          <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3">
            <p className="col-span-3 text-xs font-semibold text-ink-3">…ou nouveau patient</p>
            <Input placeholder="Prénom" value={newP.firstName} onChange={(e) => setNewP({ ...newP, firstName: e.target.value })} />
            <Input placeholder="Nom" value={newP.lastName} onChange={(e) => setNewP({ ...newP, lastName: e.target.value })} />
            <Input placeholder="Mobile" value={newP.phone} onChange={(e) => setNewP({ ...newP, phone: e.target.value })} />
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Motif">
            <Select value={motif} onChange={(e) => setMotif(e.target.value)}>
              {MOTIFS.map((m) => <option key={m.label} value={m.label}>{m.label} ({m.duration} min)</option>)}
            </Select>
          </Field>
          <Field label="Praticien">
            <Select value={prac} onChange={(e) => setPrac(e.target.value)}>
              {d.practitioners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </Field>
          <Field label="Jour"><Input type="date" value={day} onChange={(e) => setDay(e.target.value)} /></Field>
          <Field label="Heure"><Input type="time" step={900} value={time} onChange={(e) => setTime(e.target.value)} /></Field>
        </div>
      </div>
    </Modal>
  );
}
