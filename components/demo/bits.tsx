"use client";

import { BellRing, CalendarCheck, FileSignature, Inbox, PhoneCall, Star, Workflow } from "lucide-react";
import type { Activity, DemoData } from "@/lib/demo/types";
import { Skeleton } from "@/components/ui";
import { cn, fmtRelative } from "@/lib/utils";
import { useDemo } from "@/lib/demo/store";

/** Affiche un squelette tant que les données de démo ne sont pas chargées (rendu serveur). */
export function WithDemo({ children }: { children: (d: DemoData) => React.ReactNode }) {
  const d = useDemo();
  if (!d)
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-72" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  return <>{children(d)}</>;
}

const ACT_ICON = { appel: PhoneCall, rdv: CalendarCheck, sms: BellRing, devis: FileSignature, avis: Star, mail: Inbox, auto: Workflow };
const ACT_TONE = {
  appel: "bg-teal-50 text-teal-700",
  rdv: "bg-violet-50 text-violet-700",
  sms: "bg-sky-50 text-sky-700",
  devis: "bg-orange-50 text-orange-700",
  avis: "bg-amber-50 text-amber-700",
  mail: "bg-slate-100 text-slate-700",
  auto: "bg-slate-100 text-slate-700",
};

export function ActivityFeed({ items, limit = 12 }: { items: Activity[]; limit?: number }) {
  return (
    <ul className="divide-y divide-line">
      {items.slice(0, limit).map((a) => {
        const Icon = ACT_ICON[a.kind];
        return (
          <li key={a.id} className="flex gap-3 px-5 py-3 animate-fade-up">
            <span className={cn("mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg", ACT_TONE[a.kind])}>
              <Icon className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm leading-snug text-ink">{a.text}</p>
              <p className="mt-0.5 text-[11px] text-ink-3">
                {a.agent} · {fmtRelative(a.at)}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function PractitionerDot({ color, className }: { color: string; className?: string }) {
  return <span className={cn("inline-block size-2.5 rounded-full", className)} style={{ background: color }} />;
}
