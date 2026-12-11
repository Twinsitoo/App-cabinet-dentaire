import Link from "next/link";
import { Logo } from "@/components/logo";
import { SITE } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="bg-ink text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo light />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
            {SITE.tagline}. Secrétariat IA, agenda, rappels, devis et relances : le parcours patient automatisé, piloté par votre équipe.
          </p>
          {(SITE.phone || SITE.email) && (
            <p className="mt-4 space-x-4 text-sm">
              {SITE.phone && <a href={`tel:${SITE.phone.replace(/\s/g, "")}`} className="font-semibold text-white">{SITE.phone}</a>}
              {SITE.email && <a href={`mailto:${SITE.email}`} className="font-semibold text-white">{SITE.email}</a>}
            </p>
          )}
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Découvrir</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/demo" className="hover:text-white">Démo interactive</Link></li>
            <li><Link href="/rdv" className="hover:text-white">Prise de RDV côté patient</Link></li>
            <li><Link href="/diagnostic" className="hover:text-white">Diagnostic gratuit</Link></li>
            <li><Link href="/#offres" className="hover:text-white">Offres</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Cadre</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link href="/#securite" className="hover:text-white">Sécurité et données de santé</Link></li>
            <li><Link href="/#faq" className="hover:text-white">Questions fréquentes</Link></li>
            <li><Link href="/mentions-legales" className="hover:text-white">Mentions légales</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} {SITE.brand}. Tous droits réservés.</p>
          <p>La démo utilise un cabinet fictif et des données inventées.</p>
        </div>
      </div>
    </footer>
  );
}
