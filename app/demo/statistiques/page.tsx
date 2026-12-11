"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BarChart3, CalendarCheck, Euro, PhoneCall } from "lucide-react";
import { PageTitle } from "@/components/demo/shell";
import { WithDemo } from "@/components/demo/bits";
import { Card, CardHeader, Kpi } from "@/components/ui";
import { APPT_SOURCE } from "@/lib/demo/catalog";
import { quoteTotal } from "@/lib/demo/seed";
import type { ApptSource, DemoData } from "@/lib/demo/types";
import { addDays, eur, fmtDate, pct, sameDay, startOfDay } from "@/lib/utils";

const C = { teal: "#0d9488", indigo: "#6366f1", amber: "#f59e0b", grid: "#e3ebef", axis: "#6b8290" };
const axis = { stroke: C.axis, fontSize: 11, tickLine: false, axisLine: false } as const;

function Tip({ active, payload, label, money }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string; money?: boolean }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-line bg-white px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-bold text-ink">{label}</p>
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2 text-ink-2">
          <span className="size-2 rounded-sm" style={{ background: p.color }} /> {p.name} : <b className="text-ink">{money ? eur(p.value) : p.value}</b>
        </p>
      ))}
    </div>
  );
}

export default function StatsPage() {
  return <WithDemo>{(d) => <Stats d={d} />}</WithDemo>;
}

function Stats({ d }: { d: DemoData }) {
  const today = startOfDay(new Date());
  const calls = Array.from({ length: 14 }, (_, i) => {
    const day = addDays(today, i - 13);
    const list = d.calls.filter((c) => sameDay(c.at, day));
    return { jour: fmtDate(day, { weekday: "short", day: "numeric" }), "Heures d'ouverture": list.filter((c) => !c.outOfHours).length, "Hors horaires / midi": list.filter((c) => c.outOfHours).length };
  });
  const past30 = d.appointments.filter((a) => new Date(a.start).getTime() > Date.now() - 30 * 86_400_000 && a.status !== "annule");
  const sources = (Object.keys(APPT_SOURCE) as ApptSource[]).map((k) => ({ source: APPT_SOURCE[k].short, RDV: past30.filter((a) => a.source === k).length }));
  const weeks = Array.from({ length: 5 }, (_, i) => {
    const end = addDays(today, -7 * (4 - i) + 1);
    const start = addDays(end, -7);
    const signed = d.quotes.filter((q) => q.status === "signe" && q.signedAt && new Date(q.signedAt) >= start && new Date(q.signedAt) < end);
    return { semaine: `Sem. du ${fmtDate(start)}`, "CA signé": signed.reduce((s, q) => s + quoteTotal(q), 0), n: signed.length };
  });
  const totalCalls = d.calls.length;
  const autonomous = past30.filter((a) => a.source !== "cabinet").length;
  const pastOnly = past30.filter((a) => new Date(a.start).getTime() < Date.now());
  let openMin = 0;
  for (let i = 1; i <= 30; i++) {
    const day = addDays(today, -i);
    const dow = day.getDay();
    if (dow === 0) continue;
    openMin += dow === 6 ? 240 * 2 : 540 * d.practitioners.length;
  }
  const occupancy = openMin ? Math.min(100, (pastOnly.filter((a) => a.status !== "absent").reduce((s, a) => s + a.duration, 0) / openMin) * 100) : 0;
  const signedTotal = weeks.reduce((s, w) => s + w["CA signé"], 0);

  return (
    <>
      <PageTitle title="Statistiques" subtitle="Le rapport qui arrive chaque lundi matin dans la boîte des praticiens." />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi label="Appels traités (14 j)" value={totalCalls} icon={PhoneCall} />
        <Kpi label="RDV pris sans l'équipe (30 j)" value={pct(past30.length ? (autonomous / past30.length) * 100 : 0)} icon={CalendarCheck} tone="sky" hint={`${autonomous} sur ${past30.length}`} />
        <Kpi label="CA devis signés (5 sem.)" value={eur(signedTotal)} icon={Euro} tone="orange" />
        <Kpi label="Taux d'occupation (30 j)" value={pct(occupancy)} icon={BarChart3} tone="violet" hint="fauteuils occupés / ouverts" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-2 [&>*]:min-w-0">
        <Card className="xl:col-span-2">
          <CardHeader title="Appels décrochés par l'IA, par jour (14 derniers jours)" subtitle="Les appels hors horaires et pendant la pause déjeuner auraient sonné dans le vide." icon={PhoneCall} />
          <div className="h-72 p-4">
            <ResponsiveContainer>
              <BarChart data={calls} barCategoryGap="28%">
                <CartesianGrid vertical={false} stroke={C.grid} />
                <XAxis dataKey="jour" {...axis} />
                <YAxis {...axis} width={28} allowDecimals={false} />
                <Tooltip content={<Tip />} cursor={{ fill: "rgba(11,31,42,0.04)" }} />
                <Legend iconType="square" iconSize={10} wrapperStyle={{ fontSize: 12, color: C.axis }} />
                <Bar dataKey="Heures d'ouverture" stackId="a" fill={C.teal} stroke="#fff" strokeWidth={2} />
                <Bar dataKey="Hors horaires / midi" stackId="a" fill={C.indigo} stroke="#fff" strokeWidth={2} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader title="RDV par canal de prise (30 jours)" icon={CalendarCheck} />
          <div className="h-64 p-4">
            <ResponsiveContainer>
              <BarChart data={sources} layout="vertical" margin={{ left: 10, right: 30 }}>
                <CartesianGrid horizontal={false} stroke={C.grid} />
                <XAxis type="number" {...axis} allowDecimals={false} />
                <YAxis type="category" dataKey="source" {...axis} width={95} />
                <Tooltip content={<Tip />} cursor={{ fill: "rgba(11,31,42,0.04)" }} />
                <Bar dataKey="RDV" fill={C.teal} radius={[0, 4, 4, 0]} barSize={18} label={{ position: "right", fontSize: 11, fill: "#3b5361" }} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader title="Chiffre d'affaires des devis signés, par semaine" icon={Euro} />
          <div className="h-64 p-4">
            <ResponsiveContainer>
              <BarChart data={weeks}>
                <CartesianGrid vertical={false} stroke={C.grid} />
                <XAxis dataKey="semaine" {...axis} />
                <YAxis {...axis} width={52} tickFormatter={(v) => `${Math.round(v / 1000)} k€`} />
                <Tooltip content={<Tip money />} cursor={{ fill: "rgba(11,31,42,0.04)" }} />
                <Bar dataKey="CA signé" fill={C.teal} radius={[4, 4, 0, 0]} barSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card className="mt-6 overflow-x-auto">
        <CardHeader title="Tableau de la semaine" subtitle="Les mêmes chiffres, en lignes" icon={BarChart3} />
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-ink-3">
              <th className="px-5 py-2.5">Jour</th>
              <th className="px-3 py-2.5 text-right">Appels (ouverture)</th>
              <th className="px-3 py-2.5 text-right">Appels (hors horaires)</th>
              <th className="px-5 py-2.5 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {calls.slice(-7).map((c) => (
              <tr key={c.jour}>
                <td className="px-5 py-2 capitalize text-ink">{c.jour}</td>
                <td className="px-3 py-2 text-right tabular-nums">{c["Heures d'ouverture"]}</td>
                <td className="px-3 py-2 text-right tabular-nums">{c["Hors horaires / midi"]}</td>
                <td className="px-5 py-2 text-right font-bold tabular-nums">{c["Heures d'ouverture"] + c["Hors horaires / midi"]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </>
  );
}
