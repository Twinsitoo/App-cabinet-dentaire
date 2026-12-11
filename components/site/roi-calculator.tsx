"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Info } from "lucide-react";
import { eur, num } from "@/lib/utils";

/**
 * Calculateur volontairement prudent : on applique des taux d'amélioration modestes,
 * modifiables, et on affiche le détail du calcul pour que le praticien puisse le contester.
 */
export function useRoi(init?: Partial<RoiInput>) {
  const [v, setV] = useState<RoiInput>({ praticiens: 3, appelsManques: 8, rdvParJour: 14, tauxAbsence: 5, devisMois: 25, montantDevis: 2200, tauxSignature: 45, valeurRdv: 70, ...init });
  return [v, setV, computeRoi(v)] as const;
}

export type RoiInput = {
  praticiens: number;
  appelsManques: number; // par jour, cabinet entier
  rdvParJour: number; // par praticien
  tauxAbsence: number; // %
  devisMois: number;
  montantDevis: number;
  tauxSignature: number; // %
  valeurRdv: number; // € moyen d'un RDV simple
};

export const ROI_HYPOTHESES = {
  appelsRecuperes: 0.6, // part des appels manqués qui deviennent un RDV une fois décrochés
  reductionAbsences: 0.5, // rappels + liste d'attente
  gainSignature: 10, // points de signature gagnés grâce aux relances
  joursMois: 20,
};

export function computeRoi(v: RoiInput) {
  const h = ROI_HYPOTHESES;
  const rdvRecuperes = v.appelsManques * h.appelsRecuperes * 0.5 * h.joursMois; // la moitié des appels manqués concernent un RDV
  const caAppels = rdvRecuperes * v.valeurRdv;
  const absencesMois = v.praticiens * v.rdvParJour * h.joursMois * (v.tauxAbsence / 100);
  const absencesEvitees = absencesMois * h.reductionAbsences;
  const caAbsences = absencesEvitees * v.valeurRdv;
  const nouveauTaux = Math.min(95, v.tauxSignature + h.gainSignature);
  const devisSignesEnPlus = v.devisMois * (h.gainSignature / 100);
  const caDevis = devisSignesEnPlus * v.montantDevis;
  const heuresGagnees = v.praticiens * 9 + v.devisMois * 0.25;
  return {
    rdvRecuperes,
    caAppels,
    absencesMois,
    absencesEvitees,
    caAbsences,
    nouveauTaux,
    devisSignesEnPlus,
    caDevis,
    heuresGagnees,
    total: caAppels + caAbsences + caDevis,
  };
}

function Slider({ label, value, min, max, step = 1, suffix, onChange }: { label: string; value: number; min: number; max: number; step?: number; suffix?: string; onChange: (n: number) => void }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium text-ink-2">{label}</span>
        <span className="font-extrabold tabular-nums text-ink">
          {num(value)}
          {suffix}
        </span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-2 w-full accent-teal-600" />
    </label>
  );
}

export function RoiCalculator() {
  const [v, setV, r] = useRoi();
  const set = (k: keyof RoiInput) => (n: number) => setV((s) => ({ ...s, [k]: n }));
  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
      <div className="grid gap-5 rounded-3xl border border-line bg-white p-6 sm:grid-cols-2 sm:p-8">
        <Slider label="Praticiens" value={v.praticiens} min={1} max={12} onChange={set("praticiens")} />
        <Slider label="Appels manqués / jour" value={v.appelsManques} min={0} max={40} onChange={set("appelsManques")} />
        <Slider label="RDV / jour / praticien" value={v.rdvParJour} min={6} max={25} onChange={set("rdvParJour")} />
        <Slider label="Taux de lapins" value={v.tauxAbsence} min={0} max={15} step={0.5} suffix=" %" onChange={set("tauxAbsence")} />
        <Slider label="Devis prothèse / implant par mois" value={v.devisMois} min={0} max={120} onChange={set("devisMois")} />
        <Slider label="Montant moyen d'un devis" value={v.montantDevis} min={300} max={6000} step={50} suffix=" €" onChange={set("montantDevis")} />
        <Slider label="Taux de signature actuel" value={v.tauxSignature} min={10} max={90} suffix=" %" onChange={set("tauxSignature")} />
        <Slider label="Valeur moyenne d'un RDV simple" value={v.valeurRdv} min={30} max={200} step={5} suffix=" €" onChange={set("valeurRdv")} />
      </div>
      <div className="flex flex-col rounded-3xl bg-ink p-6 text-white sm:p-8">
        <p className="text-sm font-semibold text-teal-300">Estimation du chiffre d&apos;affaires récupéré</p>
        <p className="mt-2 text-5xl font-extrabold tracking-tight">
          {eur(r.total)}
          <span className="text-lg font-semibold text-slate-400"> / mois</span>
        </p>
        <div className="mt-6 space-y-3 text-sm">
          <Row label={`Appels décrochés → ~${num(r.rdvRecuperes)} RDV en plus`} value={eur(r.caAppels)} />
          <Row label={`Lapins évités : ${num(r.absencesEvitees)} sur ${num(r.absencesMois)}`} value={eur(r.caAbsences)} />
          <Row label={`Signature des devis : ${num(v.tauxSignature)} % → ${num(r.nouveauTaux)} %`} value={eur(r.caDevis)} />
          <Row label="Temps administratif libéré" value={`~${num(r.heuresGagnees)} h / mois`} />
        </div>
        <p className="mt-6 flex gap-2 rounded-xl bg-white/5 p-3 text-xs leading-relaxed text-slate-400">
          <Info className="mt-0.5 size-4 shrink-0" />
          Hypothèses prudentes : 60 % des appels décrochés aboutissent, la moitié des lapins évitée, +10 points de signature. Ce sont des estimations, pas une promesse : on les affine ensemble pendant le diagnostic.
        </p>
        <Link href="/diagnostic" className="mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white font-semibold text-ink transition hover:bg-teal-50">
          Faire le diagnostic de mon cabinet <ArrowRight className="size-4" />
        </Link>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
      <span className="text-slate-300">{label}</span>
      <span className="shrink-0 font-bold tabular-nums">{value}</span>
    </div>
  );
}
