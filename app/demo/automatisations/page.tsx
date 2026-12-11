"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ArrowDown, CheckCircle2, History, ListChecks, Play, ShieldCheck, Workflow, Zap, AlertTriangle } from "lucide-react";
import { PageTitle } from "@/components/demo/shell";
import { WithDemo } from "@/components/demo/bits";
import { Badge, Button, Card, Kpi, Modal, Switch, Tabs } from "@/components/ui";
import { AUTOMATIONS, AUTOMATION_GROUPS, type AutomationDef } from "@/lib/demo/automations";
import { runAutomation, toggleAutomation } from "@/lib/demo/store";
import type { DemoData } from "@/lib/demo/types";
import { cn, fmtDate, fmtRelative, fmtTime, pct } from "@/lib/utils";

export default function AutomatisationsPage() {
  return <WithDemo>{(d) => <Automatisations d={d} />}</WithDemo>;
}

function Automatisations({ d }: { d: DemoData }) {
  const [tab, setTab] = useState<"liste" | "journal">("liste");
  const [open, setOpen] = useState<AutomationDef | null>(null);
  const active = AUTOMATIONS.filter((a) => d.automations[a.key]).length;
  const week = Date.now() - 7 * 86_400_000;
  const runs7 = d.runs.filter((r) => new Date(r.at).getTime() > week);
  const errors = runs7.filter((r) => r.status === "erreur").length;
  const minutesSaved = Math.round(runs7.length * 3.5);

  return (
    <>
      <PageTitle title="Automatisations" subtitle="Les workflows qui tournent en coulisse. Chacun s'active, se coupe et se règle indépendamment." />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi label="Actives" value={`${active} / ${AUTOMATIONS.length}`} icon={Zap} />
        <Kpi label="Exécutions (7 j)" value={runs7.length} icon={ListChecks} tone="sky" />
        <Kpi label="Taux de succès" value={pct(runs7.length ? ((runs7.length - errors) / runs7.length) * 100 : 100, 1)} icon={CheckCircle2} tone="violet" hint={`${errors} reprise(s) automatique(s)`} />
        <Kpi label="Temps libéré (7 j)" value={`${Math.floor(minutesSaved / 60)} h ${String(minutesSaved % 60).padStart(2, "0")}`} icon={History} tone="orange" hint="≈ 3 min 30 par tâche" />
      </div>

      <div className="mt-6 mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs value={tab} onChange={setTab} items={[{ value: "liste", label: "Automatisations", icon: Workflow }, { value: "journal", label: "Journal", icon: History }]} />
        <p className="flex items-center gap-1.5 text-xs text-ink-3"><ShieldCheck className="size-4 text-brand" /> Chaque exécution est journalisée et consultable.</p>
      </div>

      {tab === "liste" ? (
        <div className="space-y-8">
          {AUTOMATION_GROUPS.map((g) => (
            <section key={g}>
              <h2 className="mb-3 text-xs font-bold uppercase tracking-wider text-ink-3">{g}</h2>
              <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                {AUTOMATIONS.filter((a) => a.group === g).map((a) => {
                  const on = d.automations[a.key];
                  const runs = runs7.filter((r) => r.key === a.key);
                  const last = d.runs.find((r) => r.key === a.key);
                  return (
                    <Card key={a.key} className={cn("flex flex-col p-5 transition", !on && "opacity-60")}>
                      <div className="flex items-start gap-3">
                        <span className={cn("grid size-11 shrink-0 place-items-center rounded-2xl", on ? "bg-ink text-teal-300" : "bg-slate-100 text-ink-3")}>
                          <a.icon className="size-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-ink">{a.name}</p>
                          <p className="text-xs text-ink-3">{a.trigger}</p>
                        </div>
                        <Switch checked={on} label={a.name} onChange={(v) => { toggleAutomation(a.key, v); toast(v ? `« ${a.name} » activée` : `« ${a.name} » en pause`); }} />
                      </div>
                      <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-2">{a.description}</p>
                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <Badge tone="teal">{a.gain}</Badge>
                      </div>
                      <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs text-ink-3">
                        <span>{runs.length} exécution{runs.length > 1 ? "s" : ""} (7 j){last ? ` · dernière ${fmtRelative(last.at)}` : ""}</span>
                        <span className="flex gap-1">
                          <Button size="sm" variant="ghost" onClick={() => setOpen(a)}>Détail</Button>
                          <Button size="sm" variant="soft" icon={Play} disabled={!on} onClick={() => { runAutomation(a.key); toast.success(`« ${a.name} » exécutée`); }}>Lancer</Button>
                        </span>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <Card>
          <ul className="max-h-[720px] divide-y divide-line overflow-y-auto">
            {d.runs.slice(0, 120).map((r) => {
              const a = AUTOMATIONS.find((x) => x.key === r.key);
              return (
                <li key={r.id} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                  <span className={cn("size-2 shrink-0 rounded-full", r.status === "ok" ? "bg-teal-500" : "bg-amber-500")} />
                  <span className="w-32 shrink-0 text-xs tabular-nums text-ink-3">{fmtDate(r.at, { day: "2-digit", month: "2-digit" })} {fmtTime(r.at)}</span>
                  <span className="w-56 shrink-0 truncate font-semibold text-ink">{a?.name ?? r.key}</span>
                  <span className="min-w-0 flex-1 truncate text-ink-2">{r.status === "ok" ? r.detail : "Échec temporaire de l'opérateur SMS, renvoyé automatiquement 2 min plus tard"}</span>
                  {r.status === "erreur" && <AlertTriangle className="size-4 text-amber-500" />}
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ""} subtitle={open?.trigger}>
        {open && (
          <div className="space-y-5">
            <p className="text-sm leading-relaxed text-ink-2">{open.description}</p>
            <ol className="space-y-1">
              {open.steps.map((s, i) => (
                <li key={s}>
                  <div className="flex items-center gap-3 rounded-xl border border-line bg-white px-4 py-3">
                    <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-brand-soft text-xs font-bold text-brand-dark">{i + 1}</span>
                    <span className="text-sm font-semibold text-ink">{s}</span>
                  </div>
                  {i < open.steps.length - 1 && <ArrowDown className="mx-auto my-1 size-4 text-ink-3" />}
                </li>
              ))}
            </ol>
            <div className="rounded-xl bg-slate-50 p-3 text-xs text-ink-3">
              Workflow : <code className="font-mono text-ink-2">{open.workflow}</code> · signé HMAC · journal conservé
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
