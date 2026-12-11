import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/header";
import { SiteFooter } from "@/components/site/footer";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Mentions légales" };

export default function MentionsPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <h1 className="text-3xl font-extrabold text-ink">Mentions légales</h1>
        <div className="mt-8 space-y-6 text-sm leading-relaxed text-ink-2">
          <section>
            <h2 className="text-base font-bold text-ink">Éditeur</h2>
            <p>{SITE.brand} — raison sociale, forme juridique, SIRET et adresse à compléter.{SITE.email && ` Contact : ${SITE.email}.`}</p>
          </section>
          <section>
            <h2 className="text-base font-bold text-ink">Hébergement</h2>
            <p>Site hébergé par Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis.</p>
          </section>
          <section>
            <h2 className="text-base font-bold text-ink">Démonstration</h2>
            <p>La démo interactive met en scène un cabinet fictif (« {SITE.demoCabinet.name} »). Les patients, rendez-vous, avis et chiffres sont inventés. Les données saisies dans la démo restent dans votre navigateur et ne sont envoyées à personne.</p>
          </section>
          <section>
            <h2 className="text-base font-bold text-ink">Données personnelles</h2>
            <p>Les informations transmises via les formulaires (demande de démo, diagnostic) servent uniquement à vous recontacter au sujet de votre demande. Elles ne sont ni vendues ni cédées. Vous pouvez demander leur accès, leur rectification ou leur suppression à tout moment en nous écrivant.</p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
