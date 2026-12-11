"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Archive, Bot, Filter, Inbox, Send, ShieldAlert } from "lucide-react";
import { PageTitle } from "@/components/demo/shell";
import { WithDemo } from "@/components/demo/bits";
import { Avatar, Badge, Button, Card, Empty, Kpi, Tabs, Textarea } from "@/components/ui";
import { setMailStatus } from "@/lib/demo/store";
import type { DemoData, InboxMail } from "@/lib/demo/types";
import { cn, fmtRelative } from "@/lib/utils";

export default function MessageriePage() {
  return <WithDemo>{(d) => <Messagerie d={d} />}</WithDemo>;
}

const CAT_TONE: Record<InboxMail["category"], string> = { Patient: "teal", Laboratoire: "violet", Fournisseur: "slate", Mutuelle: "sky", Administratif: "amber" };

function Messagerie({ d }: { d: DemoData }) {
  const [tab, setTab] = useState<"a_valider" | "traites">("a_valider");
  const list = d.inbox.filter((m) => (tab === "a_valider" ? m.status === "a_valider" : m.status !== "a_valider"));
  const [sel, setSel] = useState<string | null>(list[0]?.id ?? null);
  const current = d.inbox.find((m) => m.id === sel && list.includes(m)) ?? list[0];

  return (
    <>
      <PageTitle title="Boîte mail IA" subtitle="Chaque mail est classé, l'urgence repérée et un brouillon préparé. Rien ne part sans votre validation." />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi label="À valider" value={d.inbox.filter((m) => m.status === "a_valider").length} icon={Inbox} tone="orange" />
        <Kpi label="Urgents" value={d.inbox.filter((m) => m.status === "a_valider" && m.urgency === "haute").length} icon={ShieldAlert} tone="rose" />
        <Kpi label="Brouillons prêts" value={d.inbox.filter((m) => m.status === "a_valider" && m.draft).length} icon={Bot} />
        <Kpi label="Newsletters filtrées (7 j)" value={37} icon={Filter} tone="sky" hint="jamais montrées" />
      </div>

      <Card className="mt-6 overflow-hidden">
        <div className="border-b border-line p-4">
          <Tabs value={tab} onChange={(v) => { setTab(v); setSel(null); }} items={[{ value: "a_valider", label: "À valider", count: d.inbox.filter((m) => m.status === "a_valider").length }, { value: "traites", label: "Traités" }]} />
        </div>
        {list.length === 0 ? (
          <Empty icon={Inbox} title="Boîte traitée" text="Plus rien à valider. Les nouveaux mails arrivent ici, déjà triés." />
        ) : (
          <div className="grid md:grid-cols-[340px_1fr]">
            <ul className="divide-y divide-line border-b border-line md:border-b-0 md:border-r">
              {list.map((m) => (
                <li key={m.id}>
                  <button onClick={() => setSel(m.id)} className={cn("w-full px-4 py-3 text-left", current?.id === m.id ? "bg-teal-50/70" : "hover:bg-slate-50")}>
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-bold text-ink">{m.from}</span>
                      <span className="ml-auto shrink-0 text-[11px] text-ink-3">{fmtRelative(m.at)}</span>
                    </div>
                    <p className="truncate text-xs font-semibold text-ink-2">{m.subject}</p>
                    <div className="mt-1.5 flex gap-1.5">
                      <Badge tone={CAT_TONE[m.category]}>{m.category}</Badge>
                      {m.urgency === "haute" && <Badge tone="rose">Urgent</Badge>}
                      {!m.draft && <Badge>Pas de réponse nécessaire</Badge>}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
            {current && <MailView key={current.id} m={current} />}
          </div>
        )}
      </Card>
    </>
  );
}

function MailView({ m }: { m: InboxMail }) {
  const [draft, setDraft] = useState(m.draft);
  return (
    <div className="space-y-5 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <Avatar name={m.from} />
        <div className="min-w-0">
          <p className="font-bold text-ink">{m.subject}</p>
          <p className="text-xs text-ink-3">{m.from} &lt;{m.fromEmail}&gt; · {fmtRelative(m.at)}</p>
        </div>
      </div>
      <p className="whitespace-pre-line rounded-2xl bg-slate-50 p-4 text-sm leading-relaxed text-ink-2">{m.body}</p>
      {m.status === "a_valider" ? (
        m.draft ? (
          <div className="space-y-2">
            <p className="flex items-center gap-1.5 text-xs font-bold text-teal-700"><Bot className="size-3.5" /> Brouillon préparé par l&apos;IA — {m.category}, urgence {m.urgency}</p>
            <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} className="min-h-52" />
            <div className="flex flex-wrap gap-2">
              <Button icon={Send} onClick={() => { setMailStatus(m.id, "envoye", draft); toast.success("Réponse envoyée"); }}>Valider et envoyer</Button>
              <Button variant="ghost" icon={Archive} onClick={() => { setMailStatus(m.id, "archive"); toast.message("Mail archivé"); }}>Archiver</Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line p-4">
            <p className="flex-1 text-sm text-ink-2">L&apos;IA n&apos;a pas préparé de réponse : ce mail est une information (confirmation de commande). Il est classé dans « Fournisseurs ».</p>
            <Button variant="secondary" icon={Archive} onClick={() => { setMailStatus(m.id, "archive"); toast.message("Mail archivé"); }}>Archiver</Button>
          </div>
        )
      ) : (
        <div className="rounded-2xl border border-line p-4">
          <p className="text-xs font-bold text-ink-3">{m.status === "envoye" ? "Réponse envoyée" : "Archivé"}</p>
          {m.status === "envoye" && <p className="mt-1 whitespace-pre-line text-sm text-ink">{m.draft}</p>}
        </div>
      )}
    </div>
  );
}
