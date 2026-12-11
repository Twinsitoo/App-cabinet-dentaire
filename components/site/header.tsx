"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X, PlayCircle } from "lucide-react";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/#fonctionnalites", label: "Fonctionnalités" },
  { href: "/#parcours", label: "Parcours patient" },
  { href: "/#rentabilite", label: "Rentabilité" },
  { href: "/#offres", label: "Offres" },
  { href: "/#faq", label: "FAQ" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header className={cn("sticky top-0 z-40 transition-all", scrolled ? "border-b border-line bg-white/85 backdrop-blur-lg" : "bg-transparent")}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" aria-label="Accueil">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="rounded-lg px-3 py-2 text-sm font-medium text-ink-2 transition hover:bg-slate-100 hover:text-ink">
              {n.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/diagnostic" className="hidden h-10 items-center rounded-xl px-4 text-sm font-semibold text-ink hover:bg-slate-100 sm:inline-flex">
            Diagnostic gratuit
          </Link>
          <Link href="/demo" className="inline-flex h-10 items-center gap-2 rounded-xl bg-ink px-4 text-sm font-semibold text-white transition hover:bg-ink/90">
            <PlayCircle className="size-4" /> Démo en direct
          </Link>
          <button onClick={() => setOpen((v) => !v)} className="rounded-lg p-2 text-ink lg:hidden" aria-label="Menu">
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>
      {open && (
        <div className="border-t border-line bg-white px-4 pb-4 lg:hidden">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-3 text-base font-medium text-ink">
              {n.label}
            </a>
          ))}
          <Link href="/diagnostic" className="mt-2 block rounded-xl bg-brand-soft px-3 py-3 text-center font-semibold text-brand-dark">
            Diagnostic gratuit en 2 minutes
          </Link>
        </div>
      )}
    </header>
  );
}
