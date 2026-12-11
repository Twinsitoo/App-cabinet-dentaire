"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  BarChart3, BellRing, CalendarDays, ExternalLink, FileSignature, Inbox, LayoutDashboard, Menu, PhoneCall, RotateCcw, Star,
  Users, Workflow, X, Radio, ArrowLeft, Smartphone,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { cn, fmtDateLong } from "@/lib/utils";
import { SITE } from "@/lib/site";
import { resetDemo, useDemo } from "@/lib/demo/store";
import { tickLive } from "@/lib/demo/live";

const NAV = [
  { href: "/demo", label: "Tableau de bord", icon: LayoutDashboard },
  { href: "/demo/agenda", label: "Agenda", icon: CalendarDays },
  { href: "/demo/secretariat", label: "Secrétariat IA", icon: PhoneCall, badge: "live" },
  { href: "/demo/patients", label: "Patients", icon: Users },
  { href: "/demo/devis", label: "Devis & relances", icon: FileSignature },
  { href: "/demo/rappels", label: "Rappels & SMS", icon: BellRing },
  { href: "/demo/avis", label: "Avis Google", icon: Star },
  { href: "/demo/messagerie", label: "Boîte mail IA", icon: Inbox },
  { href: "/demo/automatisations", label: "Automatisations", icon: Workflow },
  { href: "/demo/statistiques", label: "Statistiques", icon: BarChart3 },
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  const d = useDemo();
  const counts: Record<string, number | undefined> = d
    ? {
        "/demo/messagerie": d.inbox.filter((m) => m.status === "a_valider").length,
        "/demo/avis": d.reviews.filter((r) => !r.reply).length,
        "/demo/devis": d.quotes.filter((q) => q.status === "presente" || q.status === "relance").length,
      }
    : {};
  return (
    <nav className="space-y-0.5">
      {NAV.map((n) => {
        const active = n.href === "/demo" ? path === "/demo" : path.startsWith(n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            onClick={onNavigate}
            className={cn(
              "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition",
              active ? "bg-white/10 text-white" : "text-slate-400 hover:bg-white/5 hover:text-white",
            )}
          >
            <n.icon className={cn("size-4.5", active ? "text-teal-300" : "text-slate-500 group-hover:text-slate-300")} />
            <span className="flex-1">{n.label}</span>
            {n.badge && <span className="size-1.5 animate-pulse rounded-full bg-teal-400" />}
            {!!counts[n.href] && <span className="rounded-full bg-twin px-1.5 py-0.5 text-[10px] font-bold text-white">{counts[n.href]}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col gap-6 px-3 py-5">
      <div className="px-2">
        <Link href="/" onClick={onNavigate}>
          <Logo light />
        </Link>
      </div>
      <div className="mx-2 rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Cabinet</p>
        <p className="mt-0.5 text-sm font-bold text-white">{SITE.demoCabinet.name}</p>
        <p className="text-xs text-slate-400">3 praticiens · 3 fauteuils</p>
      </div>
      <div className="flex-1 overflow-y-auto">
        <NavLinks onNavigate={onNavigate} />
      </div>
      <div className="space-y-1 border-t border-white/10 pt-4">
        <Link href="/rdv" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-slate-400 hover:bg-white/5 hover:text-white">
          <Smartphone className="size-4" /> Vue patient : réserver <ExternalLink className="ml-auto size-3.5" />
        </Link>
        <button
          onClick={() => {
            resetDemo();
            toast.success("Démo réinitialisée");
          }}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-slate-400 hover:bg-white/5 hover:text-white"
        >
          <RotateCcw className="size-4" /> Réinitialiser la démo
        </button>
        <Link href="/" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-slate-400 hover:bg-white/5 hover:text-white">
          <ArrowLeft className="size-4" /> Retour au site
        </Link>
      </div>
    </div>
  );
}

export function DemoShell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [live, setLive] = useState(false);
  const d = useDemo();

  useEffect(() => {
    if (!live) return;
    const run = () => {
      const ev = tickLive();
      if (ev) toast(ev.title, { description: ev.text, duration: 4500 });
    };
    const first = setTimeout(run, 1200);
    const t = setInterval(run, 8000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [live]);

  return (
    <div className="min-h-dvh bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-ink lg:block">
        <SidebarBody />
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 animate-fade-up bg-ink">
            <button className="absolute right-3 top-4 p-2 text-slate-400" onClick={() => setOpen(false)} aria-label="Fermer le menu">
              <X className="size-5" />
            </button>
            <SidebarBody onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-line bg-white/85 backdrop-blur-lg">
          <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
            <button className="-ml-1 rounded-lg p-2 text-ink lg:hidden" onClick={() => setOpen(true)} aria-label="Ouvrir le menu">
              <Menu className="size-5" />
            </button>
            <p className="hidden text-sm font-semibold capitalize text-ink-2 sm:block">{fmtDateLong(new Date())}</p>
            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700 ring-1 ring-amber-200">Démo · cabinet fictif</span>
            <div className="ml-auto flex items-center gap-2">
              <button
                onClick={() => {
                  setLive((v) => !v);
                  if (!live) toast.success("Mode live activé", { description: "L'IA traite des appels, SMS et devis toutes les quelques secondes." });
                }}
                className={cn(
                  "inline-flex h-9 items-center gap-2 rounded-xl px-3 text-xs font-bold transition",
                  live ? "bg-teal-600 text-white shadow-md shadow-teal-600/30" : "border border-line bg-white text-ink hover:border-teal-300",
                )}
                title="Simule l'activité de l'IA en temps réel"
              >
                <Radio className={cn("size-4", live && "animate-pulse")} />
                {live ? "Live en cours" : "Mode live"}
              </button>
              {d && (
                <span className="hidden items-center gap-2 rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink-2 md:inline-flex">
                  <span className="size-2 rounded-full bg-teal-500" /> IA active · {d.calls.filter((c) => new Date(c.at).toDateString() === new Date().toDateString()).length} appels aujourd&apos;hui
                </span>
              )}
            </div>
          </div>
        </header>
        <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </div>
    </div>
  );
}

export function PageTitle({ title, subtitle, actions }: { title: string; subtitle?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-2">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
