"use client";

import { useEffect, useState } from "react";
import { BellRing, CalendarCheck, FileSignature, PhoneIncoming, Star, MessageSquareText } from "lucide-react";
import { cn } from "@/lib/utils";

const EVENTS = [
  { icon: PhoneIncoming, tone: "bg-teal-500", time: "12:47", title: "Appel pendant la pause déjeuner", text: "Douleur, joue gonflée → urgence placée à 14h00 avec Dr Marchand" },
  { icon: BellRing, tone: "bg-sky-500", time: "13:02", title: "Rappel J-1 confirmé", text: "Lucas B. a répondu « OUI » — RDV de demain 9h30" },
  { icon: CalendarCheck, tone: "bg-violet-500", time: "13:15", title: "Créneau libéré repris", text: "Annulation de 16h → proposée à la liste d'attente, reprise en 4 min" },
  { icon: FileSignature, tone: "bg-orange-500", time: "20:41", title: "Devis signé en ligne", text: "Implant + couronne · 2 350 € · après 2 relances automatiques" },
  { icon: Star, tone: "bg-amber-500", time: "21:10", title: "Nouvel avis Google 5★", text: "Réponse rédigée par l'IA, en attente de votre validation" },
  { icon: MessageSquareText, tone: "bg-rose-500", time: "22:03", title: "RDV réservé en ligne", text: "Nouvelle patiente · Contrôle · questionnaire médical envoyé" },
];

const SLOTS = [
  { h: "09:00", who: "Lucas B.", m: "Contrôle", c: "#0d9488" },
  { h: "09:30", who: "Emma P.", m: "Couronne", c: "#6366f1" },
  { h: "10:15", who: "Urgence", m: "Créneau réservé", c: "#e11d48" },
  { h: "11:00", who: "Hugo L.", m: "Aligneurs", c: "#f59e0b" },
];

export function HeroMockup() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((v) => v + 1), 2600);
    return () => clearInterval(t);
  }, []);
  const visible = [0, 1, 2].map((i) => EVENTS[(tick + i) % EVENTS.length]);

  return (
    <div className="relative">
      <div className="absolute -inset-6 -z-10 rounded-[40px] bg-gradient-to-br from-teal-200/50 via-white to-orange-100/60 blur-2xl" />
      <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-2xl shadow-teal-900/10">
        {/* barre de fenêtre */}
        <div className="flex items-center gap-2 border-b border-line bg-slate-50/80 px-4 py-2.5">
          <span className="size-2.5 rounded-full bg-rose-300" />
          <span className="size-2.5 rounded-full bg-amber-300" />
          <span className="size-2.5 rounded-full bg-teal-300" />
          <span className="ml-3 truncate rounded-md bg-white px-3 py-0.5 text-[11px] text-ink-3 ring-1 ring-line">Cabinet des Brotteaux · Tableau de bord</span>
          <span className="ml-auto inline-flex items-center gap-1.5 text-[11px] font-semibold text-teal-700">
            <span className="size-1.5 animate-pulse rounded-full bg-teal-500" /> IA active
          </span>
        </div>
        <div className="grid gap-4 p-4 sm:grid-cols-[1fr_1.25fr] sm:p-5">
          {/* mini agenda */}
          <div className="rounded-2xl border border-line p-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink-3">Aujourd&apos;hui</p>
            <div className="mt-2 space-y-1.5">
              {SLOTS.map((s) => (
                <div key={s.h} className="flex items-center gap-2 rounded-lg px-2 py-1.5" style={{ background: `${s.c}12` }}>
                  <span className="w-10 text-[11px] font-bold tabular-nums text-ink-2">{s.h}</span>
                  <span className="h-6 w-1 rounded-full" style={{ background: s.c }} />
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold text-ink">{s.who}</span>
                    <span className="block truncate text-[10px] text-ink-3">{s.m}</span>
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-teal-50 p-2.5">
                <p className="text-[10px] font-semibold text-teal-700">Appels traités</p>
                <p className="text-lg font-extrabold text-ink">{23 + (tick % 4)}</p>
              </div>
              <div className="rounded-xl bg-orange-50 p-2.5">
                <p className="text-[10px] font-semibold text-orange-700">Devis signés</p>
                <p className="text-lg font-extrabold text-ink">{(18400 + (tick % 6) * 350).toLocaleString("fr-FR")} €</p>
              </div>
            </div>
          </div>
          {/* fil IA */}
          <div className="space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink-3">Ce que l&apos;IA a fait pour vous</p>
            {visible.map((e, i) => (
              <div key={`${tick}-${i}`} className={cn("flex gap-3 rounded-2xl border border-line bg-white p-3 shadow-sm", i === 0 && "animate-fade-up ring-2 ring-teal-500/20")}>
                <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl text-white", e.tone)}>
                  <e.icon className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-xs font-bold text-ink">
                    {e.title} <span className="font-medium text-ink-3">{e.time}</span>
                  </p>
                  <p className="mt-0.5 text-xs leading-snug text-ink-2">{e.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
