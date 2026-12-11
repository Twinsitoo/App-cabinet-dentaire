"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Download, PlayCircle, Sparkles } from "lucide-react";
import { SiteHeader } from "@/components/site/header";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";
import { computeRoi, type RoiInput } from "@/components/site/roi-calculator";
import { LEADS_KEY, submitLead } from "@/components/site/contact-form";
import { OFFERS } from "@/lib/site";
import { cn, eur, num } from "@/lib/utils";

type Answers = RoiInput & {
  cabinet: string;
  city: string;
  standard: "assistante" | "praticien" | "secretariat_externe" | "personne";
  agenda: "doctolib" | "logiciel" | "papier" | "autre";
  logiciel: string;
  rappels: "aucun" | "sms_manuels" | "automatiques";
  relanceDevis: "jamais" | "parfois" | "systematique";
  noteGoogle: number;
  priorite: string;
};

const INIT: Answers = {
  cabinet: "",
  city: "",
  praticiens: 2,
  appelsManques: 6,
  rdvParJour: 14,
  tauxAbsence: 5,
  devisMois: 20,
  montantDevis: 1800,
  tauxSignature: 50,
  valeurRdv: 70,
  standard: "assistante",
  agenda: "doctolib",
  logiciel: "",
  rappels: "sms_manuels",
  relanceDevis: "parfois",
  noteGoogle: 4.5,
  priorite: "",
};

function Choice<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { v: T; label: string }[] }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {options.map((o) => (
        <button type="button" key={o.v} onClick={() => onChange(o.v)} className={cn("rounded-xl border px-4 py-3 text-left text-sm font-semibold transition", value === o.v ? "border-brand bg-teal-50 text-ink" : "border-line bg-white text-ink-2 hover:border-teal-300")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function NumberField({ label, value, onChange, suffix, step = 1 }: { label: string; value: number; onChange: (n: number) => void; suffix?: string; step?: number }) {
  return (
    <Field label={label}>
      <div className="flex items-center gap-2">
        <Button type="button" variant="secondary" size="sm" onClick={() => onChange(Math.max(0, +(value - step).toFixed(1)))}>−</Button>
        <Input inputMode="decimal" value={value} onChange={(e) => onChange(Number(e.target.value.replace(",", ".")) || 0)} className="text-center font-bold" />
        <Button type="button" variant="secondary" size="sm" onClick={() => onChange(+(value + step).toFixed(1))}>+</Button>
        {suffix && <span className="w-10 shrink-0 text-sm text-ink-3">{suffix}</span>}
      </div>
    </Field>
  );
}

export default function DiagnosticPage() {
  const [step, setStep] = useState(0);
  const [a, setA] = useState<Answers>(INIT);
  const [contact, setContact] = useState({ name: "", role: "Praticien titulaire", phone: "", email: "", message: "" });
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [terrain, setTerrain] = useState(false);
  const set = <K extends keyof Answers>(k: K) => (v: Answers[K]) => setA((s) => ({ ...s, [k]: v }));
  useEffect(() => {
    // Mode terrain (/diagnostic?terrain) : affiche les diagnostics enregistrés sur cet appareil.
    const t = new URLSearchParams(window.location.search).has("terrain");
    if (t) setTimeout(() => setTerrain(true), 0);
  }, []);

  const r = computeRoi(a);
  const modules = [
    (a.standard !== "secretariat_externe" || a.appelsManques > 3) && { k: "Secrétariat téléphonique IA", why: `${num(a.appelsManques)} appels manqués par jour, ${a.standard === "assistante" ? "l'assistante décroche entre deux patients" : a.standard === "praticien" ? "c'est vous qui décrochez" : "personne ne décroche"}` },
    a.relanceDevis !== "systematique" && a.devisMois > 0 && { k: "Devis en ligne & relances", why: `${num(a.devisMois)} devis par mois relancés ${a.relanceDevis === "jamais" ? "jamais" : "de temps en temps"} : ${eur(r.caDevis)} à récupérer` },
    a.rappels !== "automatiques" && { k: "Rappels anti-lapins + liste d'attente", why: `${num(r.absencesMois)} lapins par mois estimés` },
    a.noteGoogle < 4.7 && { k: "Avis Google", why: `note actuelle ${num(a.noteGoogle, 1)}/5` },
    { k: "Rappels de contrôle annuel", why: "faire revenir les patients sans y penser" },
  ].filter(Boolean) as { k: string; why: string }[];
  const offer = a.praticiens <= 1 && modules.length <= 2 ? OFFERS[0] : a.praticiens >= 7 ? OFFERS[2] : OFFERS[1];

  async function send() {
    setBusy(true);
    const ok = await submitLead({ type: "diagnostic", source: terrain ? "terrain" : "site", cabinet: a.cabinet, city: a.city, ...contact, answers: a, estimate: Math.round(r.total) });
    setBusy(false);
    if (ok) setSent(true);
  }

  const steps = ["Le cabinet", "Le téléphone", "Agenda & absences", "Les devis", "Résultat"];

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 pb-24 pt-8 sm:px-6">
        <p className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-brand-dark"><Sparkles className="size-3.5" /> Diagnostic gratuit · 2 minutes</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Combien votre cabinet peut-il récupérer ?</h1>
        <div className="mt-6 flex gap-1.5">
          {steps.map((s, i) => (
            <button key={s} onClick={() => i < step && setStep(i)} className="flex-1 text-left">
              <div className={cn("h-1.5 rounded-full", i <= step ? "bg-brand" : "bg-slate-200")} />
              <p className={cn("mt-1 hidden text-[11px] font-semibold sm:block", i === step ? "text-ink" : "text-ink-3")}>{s}</p>
            </button>
          ))}
        </div>

        <div className="mt-8 animate-fade-up space-y-6" key={step}>
          {step === 0 && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Nom du cabinet"><Input value={a.cabinet} onChange={(e) => set("cabinet")(e.target.value)} placeholder="Cabinet dentaire du Parc" /></Field>
                <Field label="Ville"><Input value={a.city} onChange={(e) => set("city")(e.target.value)} placeholder="Lyon" /></Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <NumberField label="Nombre de praticiens" value={a.praticiens} onChange={set("praticiens")} />
                <NumberField label="RDV par jour et par praticien" value={a.rdvParJour} onChange={set("rdvParJour")} />
              </div>
              <Field label="Logiciel de gestion (facultatif)"><Input value={a.logiciel} onChange={(e) => set("logiciel")(e.target.value)} placeholder="Ex. le logiciel utilisé au cabinet" /></Field>
            </>
          )}
          {step === 1 && (
            <>
              <Field label="Qui répond au téléphone aujourd'hui ?">
                <Choice value={a.standard} onChange={set("standard")} options={[{ v: "assistante", label: "L'assistante, entre deux patients" }, { v: "praticien", label: "Le praticien lui-même" }, { v: "secretariat_externe", label: "Un secrétariat externe" }, { v: "personne", label: "Souvent personne (répondeur)" }]} />
              </Field>
              <NumberField label="Appels manqués par jour (estimation, cabinet entier)" value={a.appelsManques} onChange={set("appelsManques")} />
              <p className="rounded-xl bg-slate-50 p-3 text-xs text-ink-2">Astuce : regardez le journal d&apos;appels de la ligne fixe sur une journée, pause déjeuner comprise.</p>
            </>
          )}
          {step === 2 && (
            <>
              <Field label="Comment les patients prennent-ils RDV ?">
                <Choice value={a.agenda} onChange={set("agenda")} options={[{ v: "doctolib", label: "Agenda en ligne (type Doctolib)" }, { v: "logiciel", label: "Agenda du logiciel, par téléphone" }, { v: "papier", label: "Agenda papier" }, { v: "autre", label: "Autre" }]} />
              </Field>
              <Field label="Rappels de RDV aujourd'hui">
                <Choice value={a.rappels} onChange={set("rappels")} options={[{ v: "aucun", label: "Aucun rappel" }, { v: "sms_manuels", label: "SMS de base, sans réponse possible" }, { v: "automatiques", label: "Rappels automatiques avec confirmation" }]} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <NumberField label="Lapins (% des RDV)" value={a.tauxAbsence} onChange={set("tauxAbsence")} step={0.5} suffix="%" />
                <NumberField label="Valeur moyenne d'un RDV simple" value={a.valeurRdv} onChange={set("valeurRdv")} step={5} suffix="€" />
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <NumberField label="Devis prothèse / implant / ortho par mois" value={a.devisMois} onChange={set("devisMois")} />
                <NumberField label="Montant moyen d'un devis" value={a.montantDevis} onChange={set("montantDevis")} step={100} suffix="€" />
                <NumberField label="Taux de signature actuel" value={a.tauxSignature} onChange={set("tauxSignature")} step={5} suffix="%" />
                <NumberField label="Note Google actuelle" value={a.noteGoogle} onChange={set("noteGoogle")} step={0.1} suffix="/5" />
              </div>
              <Field label="Les devis non signés sont-ils relancés ?">
                <Choice value={a.relanceDevis} onChange={set("relanceDevis")} options={[{ v: "jamais", label: "Jamais, on n'a pas le temps" }, { v: "parfois", label: "Parfois, quand on y pense" }, { v: "systematique", label: "Systématiquement" }]} />
              </Field>
              <Field label="Ce qui vous ferait gagner le plus de temps"><Textarea value={a.priorite} onChange={(e) => set("priorite")(e.target.value)} placeholder="Le téléphone pendant les soins, les mails des labos…" /></Field>
            </>
          )}
          {step === 4 && (
            <>
              <div className="rounded-3xl bg-ink p-6 text-white sm:p-8">
                <p className="text-sm font-semibold text-teal-300">{a.cabinet || "Votre cabinet"} · estimation prudente</p>
                <p className="mt-2 text-5xl font-extrabold tracking-tight">{eur(r.total)}<span className="text-lg text-slate-400"> / mois</span></p>
                <p className="mt-1 text-sm text-slate-400">soit environ {eur(r.total * 12)} par an, et ~{num(r.heuresGagnees)} h d&apos;administratif libérées chaque mois.</p>
                <div className="mt-6 grid gap-3 text-sm sm:grid-cols-3">
                  <div className="rounded-2xl bg-white/5 p-4"><p className="text-slate-400">Appels récupérés</p><p className="mt-1 text-xl font-bold">{eur(r.caAppels)}</p></div>
                  <div className="rounded-2xl bg-white/5 p-4"><p className="text-slate-400">Lapins évités</p><p className="mt-1 text-xl font-bold">{eur(r.caAbsences)}</p></div>
                  <div className="rounded-2xl bg-white/5 p-4"><p className="text-slate-400">Devis signés en plus</p><p className="mt-1 text-xl font-bold">{eur(r.caDevis)}</p></div>
                </div>
              </div>
              <div className="rounded-3xl border border-line bg-white p-6">
                <p className="text-sm font-bold text-brand">Recommandation : {offer.name} · {offer.price} {offer.period}</p>
                <ul className="mt-4 space-y-3">
                  {modules.map((m, i) => (
                    <li key={m.k} className="flex gap-3">
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-teal-50 text-xs font-bold text-brand-dark">{i + 1}</span>
                      <span><b className="text-ink">{m.k}</b><span className="block text-sm text-ink-2">{m.why}</span></span>
                    </li>
                  ))}
                </ul>
                <Link href="/demo" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand"><PlayCircle className="size-4" /> Voir ces modules tourner dans la démo</Link>
              </div>
              {sent ? (
                <div className="flex items-center gap-3 rounded-3xl border border-teal-200 bg-teal-50 p-6">
                  <CheckCircle2 className="size-8 shrink-0 text-brand" />
                  <p className="text-sm text-ink">C&apos;est noté. On revient vers vous sous 24 h ouvrées avec une démo calée sur ces chiffres.</p>
                </div>
              ) : (
                <form onSubmit={(e) => { e.preventDefault(); send(); }} className="grid gap-4 rounded-3xl border border-line bg-white p-6 sm:grid-cols-2">
                  <p className="font-bold text-ink sm:col-span-2">Recevoir l&apos;analyse détaillée et une démo sur mesure</p>
                  <Field label="Votre nom"><Input required value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} placeholder="Dr Martin" /></Field>
                  <Field label="Fonction">
                    <Select value={contact.role} onChange={(e) => setContact({ ...contact, role: e.target.value })}>
                      <option>Praticien titulaire</option><option>Praticien associé</option><option>Assistante / secrétaire</option><option>Directeur de centre</option>
                    </Select>
                  </Field>
                  <Field label="Téléphone"><Input type="tel" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} /></Field>
                  <Field label="Email"><Input type="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} /></Field>
                  {terrain && <div className="sm:col-span-2"><Field label="Notes de visite (terrain)"><Textarea value={contact.message} onChange={(e) => setContact({ ...contact, message: e.target.value })} placeholder="Interlocuteur, objections, meilleur créneau pour rappeler…" /></Field></div>}
                  <div className="sm:col-span-2"><Button type="submit" size="lg" className="w-full" disabled={busy}>{busy ? "Envoi…" : "Recevoir mon analyse"}</Button></div>
                </form>
              )}
            </>
          )}
        </div>

        <div className="mt-8 flex justify-between">
          <Button variant="ghost" icon={ArrowLeft} disabled={step === 0} onClick={() => setStep(step - 1)}>Retour</Button>
          {step < 4 && <Button onClick={() => setStep(step + 1)}>Continuer <ArrowRight className="size-4" /></Button>}
        </div>

        {terrain && <SavedLeads />}
      </main>
    </>
  );
}

function SavedLeads() {
  const [leads, setLeads] = useState<Record<string, unknown>[]>([]);
  useEffect(() => {
    const load = () => {
      try {
        setLeads(JSON.parse(localStorage.getItem(LEADS_KEY) || "[]"));
      } catch {
        setLeads([]);
      }
    };
    load();
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, []);
  function exportCsv() {
    const cols = ["savedAt", "type", "source", "cabinet", "city", "name", "role", "phone", "email", "estimate", "message"];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [cols.join(";"), ...leads.map((l) => cols.map((c) => esc(l[c])).join(";"))].join("\n");
    const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `diagnostics-dentaires-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }
  return (
    <section className="mt-14 rounded-3xl border border-dashed border-line p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="font-bold text-ink">Mode terrain · {leads.length} diagnostic(s) sur cet appareil</p>
        <Button size="sm" variant="secondary" icon={Download} disabled={!leads.length} onClick={exportCsv}>Export CSV</Button>
      </div>
      <ul className="mt-3 divide-y divide-line text-sm">
        {leads.slice(0, 30).map((l, i) => (
          <li key={i} className="flex flex-wrap justify-between gap-2 py-2">
            <span className="font-semibold text-ink">{String(l.cabinet || l.name || "—")}</span>
            <span className="text-ink-3">{String(l.phone || l.email || "")} · {l.estimate ? eur(Number(l.estimate)) + "/mois" : String(l.type)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
