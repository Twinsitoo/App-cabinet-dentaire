"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Bot, CheckCircle2, MessageSquareReply, Send, Star, ThumbsUp, TrendingUp } from "lucide-react";
import { PageTitle } from "@/components/demo/shell";
import { WithDemo } from "@/components/demo/bits";
import { Avatar, Badge, Button, Card, Kpi, Stars, Tabs, Textarea } from "@/components/ui";
import { replyReview } from "@/lib/demo/store";
import type { DemoData, Review } from "@/lib/demo/types";
import { fmtRelative, num } from "@/lib/utils";

export default function AvisPage() {
  return <WithDemo>{(d) => <Avis d={d} />}</WithDemo>;
}

function Avis({ d }: { d: DemoData }) {
  const [tab, setTab] = useState<"attente" | "tous">("attente");
  const avg = d.reviews.reduce((s, r) => s + r.rating, 0) / Math.max(1, d.reviews.length);
  const waiting = d.reviews.filter((r) => !r.reply);
  const list = tab === "attente" ? waiting : d.reviews;
  const asked = d.appointments.filter((a) => a.status === "termine" && Date.now() - new Date(a.start).getTime() < 30 * 86_400_000).length;

  return (
    <>
      <PageTitle title="Avis Google" subtitle="Demande d'avis après chaque séance, réponse rédigée par l'IA, validée par vous." />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi label="Note moyenne" value={<span className="inline-flex items-center gap-2">{num(avg, 1)} <Stars value={Math.round(avg)} size="md" /></span>} icon={Star} tone="amber" />
        <Kpi label="Avis reçus (30 j)" value={d.reviews.filter((r) => Date.now() - new Date(r.at).getTime() < 30 * 86_400_000).length} icon={TrendingUp} hint="sur demande automatique" />
        <Kpi label="Demandes envoyées (30 j)" value={asked} icon={ThumbsUp} tone="sky" hint="2 h après la séance" />
        <Kpi label="En attente de réponse" value={waiting.length} icon={MessageSquareReply} tone="orange" hint="réponse proposée par l'IA" />
      </div>

      <Card className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
          <Tabs value={tab} onChange={setTab} items={[{ value: "attente", label: "À répondre", count: waiting.length }, { value: "tous", label: "Tous les avis", count: d.reviews.length }]} />
          {waiting.length > 1 && (
            <Button size="sm" icon={CheckCircle2} onClick={() => { waiting.forEach((r) => replyReview(r.id, r.suggestedReply)); toast.success(`${waiting.length} réponses publiées`); }}>
              Publier toutes les réponses
            </Button>
          )}
        </div>
        {list.length === 0 ? (
          <div className="flex items-center gap-3 px-5 py-10 text-sm text-ink-2"><CheckCircle2 className="size-5 text-brand" /> Tous les avis ont une réponse.</div>
        ) : (
          <ul className="divide-y divide-line">
            {list.map((r) => <ReviewItem key={r.id} r={r} />)}
          </ul>
        )}
      </Card>
    </>
  );
}

function ReviewItem({ r }: { r: Review }) {
  const [text, setText] = useState(r.suggestedReply);
  return (
    <li className="grid gap-4 p-5 lg:grid-cols-2">
      <div className="flex gap-3">
        <Avatar name={r.author} size="sm" color={r.rating >= 4 ? "#0d9488" : "#f59e0b"} />
        <div>
          <p className="flex flex-wrap items-center gap-2 text-sm font-bold text-ink">
            {r.author} <Stars value={r.rating} /> <span className="text-xs font-normal text-ink-3">{fmtRelative(r.at)}</span>
          </p>
          <p className="mt-1 text-sm leading-relaxed text-ink-2">{r.text}</p>
          {r.rating <= 3 && <Badge tone="amber" className="mt-2">Avis mitigé : réponse soignée recommandée</Badge>}
        </div>
      </div>
      {r.reply ? (
        <div className="rounded-2xl bg-slate-50 p-4">
          <p className="text-xs font-bold text-ink-3">Réponse du cabinet</p>
          <p className="mt-1 text-sm text-ink">{r.reply}</p>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="flex items-center gap-1.5 text-xs font-bold text-teal-700"><Bot className="size-3.5" /> Réponse proposée par l&apos;IA</p>
          <Textarea value={text} onChange={(e) => setText(e.target.value)} />
          <Button size="sm" icon={Send} onClick={() => { replyReview(r.id, text); toast.success("Réponse publiée sur Google"); }}>Publier</Button>
        </div>
      )}
    </li>
  );
}
