"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarCheck, CheckCircle2, ChevronRight, Clock, MapPin, Stethoscope } from "lucide-react";
import { Button, Field, Input, Skeleton } from "@/components/ui";
import { ToothMark } from "@/components/logo";
import { MOTIFS } from "@/lib/demo/catalog";
import { addAppointment, findOrCreatePatient, useDemo } from "@/lib/demo/store";
import { freeSlots } from "@/lib/demo/slots";
import type { DemoData } from "@/lib/demo/types";
import { cn, fmtDateLong, fmtTime } from "@/lib/utils";
import { SITE } from "@/lib/site";

export default function RdvPage() {
  const d = useDemo();
  return (
    <div className="min-h-dvh bg-gradient-to-b from-teal-50 to-canvas">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-2xl items-center gap-3 px-4 py-4">
          <span className="grid size-11 place-items-center rounded-2xl bg-gradient-to-br from-teal-400 to-teal-700 text-sm font-extrabold text-white">CB</span>
          <div>
            <p className="font-bold text-ink">{SITE.demoCabinet.name}</p>
            <p className="flex items-center gap-1 text-xs text-ink-3"><MapPin className="size-3" /> {SITE.demoCabinet.address}</p>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-6">{d ? <Booking d={d} /> : <Skeleton className="h-96" />}</main>
      <footer className="pb-8 text-center text-[11px] text-ink-3">
        <span className="inline-flex items-center gap-1.5"><ToothMark className="size-4" /> Réservation propulsée par {SITE.product} · démo, aucune donnée n&apos;est envoyée</span>
      </footer>
    </div>
  );
}

function Booking({ d }: { d: DemoData }) {
  const [step, setStep] = useState(0);
  const [motif, setMotif] = useState<(typeof MOTIFS)[number] | null>(null);
  const [prac, setPrac] = useState<string>("any");
  const [slot, setSlot] = useState<{ start: Date; practitionerId: string } | null>(null);
  const [dayIdx, setDayIdx] = useState(0);
  const [form, setForm] = useState({ firstName: "", lastName: "", phone: "", email: "", isNew: true });
  const [done, setDone] = useState(false);

  const slots = useMemo(() => {
    if (!motif) return [];
    const ids = prac === "any" ? d.practitioners.map((p) => p.id) : [prac];
    const all = ids.flatMap((id) => freeSlots(d, id, motif.duration, { days: 14, step: 15, urgent: !!motif.urgent }).map((s) => ({ start: s, practitionerId: id })));
    const seen = new Set<number>();
    return all
      .sort((a, b) => a.start.getTime() - b.start.getTime())
      .filter((s) => (seen.has(s.start.getTime()) ? false : (seen.add(s.start.getTime()), true)));
  }, [d, motif, prac]);
  const days = useMemo(() => {
    const m = new Map<string, typeof slots>();
    slots.forEach((s) => {
      const k = s.start.toDateString();
      m.set(k, [...(m.get(k) ?? []), s]);
    });
    return [...m.entries()].slice(0, 8);
  }, [slots]);

  function confirm() {
    if (!slot || !motif) return;
    const p = findOrCreatePatient({ firstName: form.firstName, lastName: form.lastName, phone: form.phone, email: form.email }, "en_ligne");
    addAppointment({ patientId: p.id, practitionerId: slot.practitionerId, start: slot.start.toISOString(), duration: motif.duration, motif: motif.label, status: "confirme", source: "en_ligne" }, "RDV en ligne");
    setDone(true);
  }

  if (done && slot && motif) {
    const pr = d.practitioners.find((p) => p.id === slot.practitionerId)!;
    return (
      <div className="animate-pop rounded-3xl border border-line bg-white p-8 text-center shadow-sm">
        <CheckCircle2 className="mx-auto size-14 text-brand" />
        <h1 className="mt-4 text-2xl font-extrabold text-ink">C&apos;est réservé !</h1>
        <p className="mt-2 text-ink-2">
          {motif.label} avec {pr.name}
          <br />
          <b className="capitalize text-ink">{fmtDateLong(slot.start)} à {fmtTime(slot.start)}</b>
        </p>
        <div className="mx-auto mt-6 max-w-sm space-y-2 rounded-2xl bg-slate-50 p-4 text-left text-sm text-ink-2">
          <p>✓ SMS de confirmation envoyé au {form.phone || "numéro indiqué"}</p>
          <p>✓ Rappel automatique 2 jours avant</p>
          {form.isNew && <p>✓ Questionnaire médical à remplir avant la visite</p>}
        </div>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <Link href="/demo/agenda"><Button icon={CalendarCheck}>Voir le RDV dans l&apos;agenda du cabinet</Button></Link>
          <Button variant="secondary" onClick={() => { setDone(false); setStep(0); setMotif(null); setSlot(null); }}>Nouvelle réservation</Button>
        </div>
      </div>
    );
  }

  const steps = ["Motif", "Praticien", "Créneau", "Vos infos"];
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-ink">Prendre rendez-vous</h1>
        <div className="mt-3 flex gap-1.5">
          {steps.map((s, i) => (
            <div key={s} className="flex-1">
              <div className={cn("h-1.5 rounded-full", i <= step ? "bg-brand" : "bg-slate-200")} />
              <p className={cn("mt-1 text-[11px] font-semibold", i === step ? "text-ink" : "text-ink-3")}>{s}</p>
            </div>
          ))}
        </div>
      </div>
      {step > 0 && (
        <button onClick={() => setStep(step - 1)} className="inline-flex items-center gap-1 text-sm font-semibold text-ink-2">
          <ArrowLeft className="size-4" /> Retour
        </button>
      )}

      {step === 0 && (
        <div className="space-y-2">
          {MOTIFS.filter((m) => m.online).map((m) => (
            <button key={m.label} onClick={() => { setMotif(m); setStep(1); }} className="flex w-full items-center gap-3 rounded-2xl border border-line bg-white p-4 text-left transition hover:border-teal-300">
              <span className={cn("grid size-10 place-items-center rounded-xl", m.urgent ? "bg-rose-50 text-rose-600" : "bg-teal-50 text-teal-700")}><Stethoscope className="size-5" /></span>
              <span className="flex-1">
                <span className="block font-semibold text-ink">{m.label}</span>
                <span className="flex items-center gap-1 text-xs text-ink-3"><Clock className="size-3" /> {m.duration} min{m.urgent ? " · créneaux réservés chaque jour" : ""}</span>
              </span>
              <ChevronRight className="size-5 text-ink-3" />
            </button>
          ))}
          <p className="px-1 pt-2 text-xs text-ink-3">Implant, dévitalisation, prothèse : ces soins se programment avec le praticien après une consultation.</p>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-2">
          {[{ id: "any", name: "Peu importe : le premier disponible", role: "Le plus rapide", color: "#0b1f2a" }, ...d.practitioners].map((p) => (
            <button key={p.id} onClick={() => { setPrac(p.id); setStep(2); setDayIdx(0); }} className="flex w-full items-center gap-3 rounded-2xl border border-line bg-white p-4 text-left transition hover:border-teal-300">
              <span className="grid size-10 place-items-center rounded-full text-sm font-bold text-white" style={{ background: p.color }}>{p.id === "any" ? "⚡" : p.name.split(" ").slice(-2).map((x) => x[0]).join("")}</span>
              <span className="flex-1">
                <span className="block font-semibold text-ink">{p.name}</span>
                <span className="text-xs text-ink-3">{p.role}</span>
              </span>
              <ChevronRight className="size-5 text-ink-3" />
            </button>
          ))}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4">
            {days.map(([k, list], i) => {
              const dt = list[0].start;
              return (
                <button key={k} onClick={() => setDayIdx(i)} className={cn("w-20 shrink-0 rounded-2xl border px-2 py-3 text-center transition", dayIdx === i ? "border-brand bg-brand text-white" : "border-line bg-white text-ink")}>
                  <span className="block text-xs font-semibold capitalize opacity-80">{dt.toLocaleDateString("fr-FR", { weekday: "short" })}</span>
                  <span className="block text-xl font-extrabold">{dt.getDate()}</span>
                  <span className="block text-[10px] opacity-80">{list.length} créneaux</span>
                </button>
              );
            })}
          </div>
          {days[dayIdx] ? (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {days[dayIdx][1].map((s) => (
                <button key={s.start.toISOString() + s.practitionerId} onClick={() => { setSlot(s); setStep(3); }} className="rounded-xl border border-line bg-white py-3 text-sm font-bold text-ink transition hover:border-brand hover:bg-teal-50">
                  {fmtTime(s.start)}
                  {prac === "any" && <span className="block text-[10px] font-medium text-ink-3">{d.practitioners.find((p) => p.id === s.practitionerId)!.name.replace("Dr ", "Dr ").split(" ").slice(-1)}</span>}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-ink-3">Aucun créneau disponible : inscrivez-vous sur la liste d&apos;attente au cabinet.</p>
          )}
        </div>
      )}

      {step === 3 && slot && motif && (
        <form onSubmit={(e) => { e.preventDefault(); confirm(); }} className="space-y-4 rounded-3xl border border-line bg-white p-5">
          <div className="rounded-2xl bg-teal-50 p-4 text-sm">
            <p className="font-bold text-ink">{motif.label}</p>
            <p className="capitalize text-ink-2">{fmtDateLong(slot.start)} à {fmtTime(slot.start)} · {d.practitioners.find((p) => p.id === slot.practitionerId)!.name}</p>
          </div>
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            {[true, false].map((v) => (
              <button type="button" key={String(v)} onClick={() => setForm({ ...form, isNew: v })} className={cn("rounded-lg py-2 text-sm font-semibold", form.isNew === v ? "bg-white text-ink shadow-sm" : "text-ink-2")}>
                {v ? "Première visite" : "Déjà patient"}
              </button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Prénom"><Input required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></Field>
            <Field label="Nom"><Input required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></Field>
            <Field label="Mobile"><Input required type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="06…" /></Field>
            <Field label="Email (facultatif)"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          </div>
          <label className="flex items-start gap-2 text-xs text-ink-2">
            <input type="checkbox" required className="mt-0.5 size-4 accent-teal-600" />
            J&apos;accepte de recevoir les SMS liés à mon rendez-vous (confirmation, rappel). Je peux m&apos;y opposer à tout moment.
          </label>
          <Button type="submit" size="lg" className="w-full">Confirmer le rendez-vous</Button>
          <p className="text-center text-[11px] text-ink-3">Démo : utilisez un faux nom, rien n&apos;est envoyé.</p>
        </form>
      )}
    </div>
  );
}
