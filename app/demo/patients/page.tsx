"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Search, UserPlus, Users } from "lucide-react";
import { PageTitle } from "@/components/demo/shell";
import { PractitionerDot, WithDemo } from "@/components/demo/bits";
import { Avatar, Badge, Button, Card, Field, Input, Modal, Select, Tabs, Empty } from "@/components/ui";
import { addPatient } from "@/lib/demo/store";
import type { DemoData, Patient } from "@/lib/demo/types";
import { fmtDate, fmtRelative } from "@/lib/utils";

const SOURCE_LABEL: Record<Patient["source"], string> = { telephone_ia: "Secrétariat IA", en_ligne: "En ligne", cabinet: "Cabinet", bouche_a_oreille: "Bouche-à-oreille" };

export default function PatientsPage() {
  return <WithDemo>{(d) => <Patients d={d} />}</WithDemo>;
}

function Patients({ d }: { d: DemoData }) {
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<"tous" | "controle" | "devis" | "nouveaux">("tous");
  const [creating, setCreating] = useState(false);
  const now = Date.now();
  const nextAppt = useMemo(() => {
    const m = new Map<string, string>();
    d.appointments
      .filter((a) => new Date(a.start).getTime() > now && a.status !== "annule")
      .sort((a, b) => a.start.localeCompare(b.start))
      .forEach((a) => !m.has(a.patientId) && m.set(a.patientId, a.start));
    return m;
  }, [d.appointments, now]);
  const openQuote = new Set(d.quotes.filter((x) => x.status === "presente" || x.status === "relance").map((x) => x.patientId));
  const overdue = (p: Patient) => !!p.recallDue && new Date(p.recallDue).getTime() < now && !nextAppt.has(p.id);
  const isNew = (p: Patient) => now - new Date(p.createdAt).getTime() < 30 * 86_400_000 || p.tags.includes("Nouveau patient");

  const list = d.patients
    .filter((p) => (tab === "controle" ? overdue(p) : tab === "devis" ? openQuote.has(p.id) : tab === "nouveaux" ? isNew(p) : true))
    .filter((p) => !q || `${p.firstName} ${p.lastName} ${p.phone} ${p.email}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => a.lastName.localeCompare(b.lastName));

  return (
    <>
      <PageTitle
        title="Patients"
        subtitle={`${d.patients.length} patients · ${d.patients.filter(overdue).length} contrôles en retard · ${openQuote.size} devis en cours`}
        actions={<Button icon={UserPlus} onClick={() => setCreating(true)}>Nouveau patient</Button>}
      />
      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 md:flex-row md:items-center">
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              { value: "tous", label: "Tous", count: d.patients.length },
              { value: "controle", label: "Contrôle en retard", count: d.patients.filter(overdue).length },
              { value: "devis", label: "Devis en cours", count: openQuote.size },
              { value: "nouveaux", label: "Nouveaux", count: d.patients.filter(isNew).length },
            ]}
          />
          <div className="relative md:ml-auto md:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nom, téléphone, email…" className="pl-9" />
          </div>
        </div>
        {list.length === 0 ? (
          <Empty icon={Users} title="Aucun patient" text="Aucun patient ne correspond à cette recherche." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs font-semibold text-ink-3">
                  <th className="px-5 py-3">Patient</th>
                  <th className="px-3 py-3">Praticien</th>
                  <th className="px-3 py-3">Dernière visite</th>
                  <th className="px-3 py-3">Prochain RDV</th>
                  <th className="px-3 py-3">Arrivé par</th>
                  <th className="px-5 py-3 text-right">Suivi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {list.map((p) => {
                  const pr = d.practitioners.find((x) => x.id === p.practitionerId)!;
                  const nx = nextAppt.get(p.id);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <Link href={`/demo/patients/${p.id}`} className="flex items-center gap-3">
                          <Avatar name={`${p.firstName} ${p.lastName}`} size="sm" />
                          <span>
                            <span className="block font-semibold text-ink">{p.firstName} {p.lastName}</span>
                            <span className="block text-xs text-ink-3">{p.phone}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="px-3 py-3 text-ink-2"><span className="inline-flex items-center gap-2"><PractitionerDot color={pr.color} />{pr.name.replace("Dr ", "Dr ")}</span></td>
                      <td className="px-3 py-3 text-ink-2">{p.lastVisit ? fmtRelative(p.lastVisit) : "—"}</td>
                      <td className="px-3 py-3 text-ink-2">{nx ? fmtDate(nx, { weekday: "short", day: "numeric", month: "short" }) : "—"}</td>
                      <td className="px-3 py-3 text-ink-2">{SOURCE_LABEL[p.source]}</td>
                      <td className="px-5 py-3 text-right">
                        <span className="inline-flex flex-wrap justify-end gap-1">
                          {overdue(p) && <Badge tone="amber">Contrôle à faire</Badge>}
                          {openQuote.has(p.id) && <Badge tone="orange">Devis en cours</Badge>}
                          {isNew(p) && <Badge tone="teal">Nouveau</Badge>}
                          {p.tags.filter((t) => t !== "Nouveau patient").map((t) => <Badge key={t} tone="rose">{t}</Badge>)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {creating && <NewPatient d={d} onClose={() => setCreating(false)} />}
    </>
  );
}

function NewPatient({ d, onClose }: { d: DemoData; onClose: () => void }) {
  const router = useRouter();
  const [f, setF] = useState({ firstName: "", lastName: "", phone: "", email: "", mutuelle: "", practitionerId: d.practitioners[0].id, birthYear: "1985" });
  function save() {
    if (!f.firstName || !f.lastName) return toast.error("Prénom et nom obligatoires");
    const p = addPatient({ ...f, birthYear: Number(f.birthYear) || 1985, lastVisit: null, recallDue: null, source: "cabinet", tags: ["Nouveau patient"], notes: "", smsOptIn: true, mutuelle: f.mutuelle || "À renseigner" });
    toast.success("Patient créé", { description: "Questionnaire médical envoyé par SMS." });
    router.push(`/demo/patients/${p.id}`);
  }
  return (
    <Modal open onClose={onClose} title="Nouveau patient" subtitle="Le questionnaire médical part automatiquement par SMS." footer={<><Button variant="ghost" onClick={onClose}>Annuler</Button><Button onClick={save}>Créer la fiche</Button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Prénom"><Input value={f.firstName} onChange={(e) => setF({ ...f, firstName: e.target.value })} autoFocus /></Field>
        <Field label="Nom"><Input value={f.lastName} onChange={(e) => setF({ ...f, lastName: e.target.value })} /></Field>
        <Field label="Mobile"><Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="06…" /></Field>
        <Field label="Email"><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Année de naissance"><Input inputMode="numeric" value={f.birthYear} onChange={(e) => setF({ ...f, birthYear: e.target.value })} /></Field>
        <Field label="Mutuelle"><Input value={f.mutuelle} onChange={(e) => setF({ ...f, mutuelle: e.target.value })} /></Field>
        <div className="sm:col-span-2">
          <Field label="Praticien référent">
            <Select value={f.practitionerId} onChange={(e) => setF({ ...f, practitionerId: e.target.value })}>
              {d.practitioners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </Field>
        </div>
      </div>
    </Modal>
  );
}
