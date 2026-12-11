import Link from "next/link";
import {
  ArrowRight, BarChart3, BellRing, CalendarCheck, CheckCircle2, Clock, FileSignature, Inbox, Lock, PhoneCall, PhoneMissed,
  PlayCircle, ScrollText, ShieldCheck, Smartphone, Sparkles, Star, Stethoscope, Users, UserX, FileX, Plug, Headphones, Settings2, Rocket, LineChart,
} from "lucide-react";
import { SiteHeader } from "@/components/site/header";
import { SiteFooter } from "@/components/site/footer";
import { HeroMockup } from "@/components/site/hero-mockup";
import { RoiCalculator } from "@/components/site/roi-calculator";
import { ContactForm } from "@/components/site/contact-form";
import { OFFERS, SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

const PAINS = [
  { icon: PhoneMissed, title: "Le téléphone sonne pendant les soins", text: "L'assistante est au fauteuil, le standard sonne dans le vide. Entre 12h et 14h et après 19h, personne ne répond : le patient appelle le cabinet d'à côté." },
  { icon: UserX, title: "Les lapins vident les fauteuils", text: "Un rendez-vous oublié, c'est un créneau payé à ne rien faire. Et l'annulation de la veille ne profite à personne, faute de temps pour rappeler la liste d'attente." },
  { icon: FileX, title: "Les devis dorment dans les tiroirs", text: "Implants, couronnes, aligneurs : le patient « réfléchit » et ne revient pas. Personne n'a le temps de relancer, alors le chiffre d'affaires reste sur la table." },
  { icon: Inbox, title: "L'administratif déborde", text: "Mails des labos, mutuelles, factures à renvoyer, contrôles annuels jamais rappelés : tout ça se fait le soir, ou pas du tout." },
];

const MODULES = [
  { icon: PhoneCall, title: "Secrétariat téléphonique IA", text: "Décroche 24h/24, reconnaît le patient, trie urgence, RDV ou question, et pose le rendez-vous dans l'agenda. Vous recevez un résumé de chaque appel.", href: "/demo/secretariat", tag: "Le plus demandé" },
  { icon: CalendarCheck, title: "Agenda & RDV en ligne", text: "Les patients réservent eux-mêmes sur un créneau réellement libre. Vous gardez la main sur les motifs autorisés et les plages d'urgence.", href: "/demo/agenda" },
  { icon: BellRing, title: "Rappels anti-lapins", text: "SMS à J-2 avec confirmation OUI / ANNULER, relance, appel si besoin. Un créneau annulé part aussitôt à la liste d'attente.", href: "/demo/rappels" },
  { icon: FileSignature, title: "Devis en ligne & relances", text: "Le patient reçoit un devis clair sur son téléphone, avec reste à charge et signature électronique. Sans réponse, les relances partent toutes seules.", href: "/demo/devis", tag: "Le plus rentable" },
  { icon: Users, title: "Fiches patients", text: "Historique, rendez-vous, devis, messages et appels au même endroit. Les contrôles annuels sont rappelés automatiquement.", href: "/demo/patients" },
  { icon: Star, title: "Avis Google", text: "Demande d'avis après la séance, réponse rédigée par l'IA à chaque nouvel avis. Vous validez en un clic.", href: "/demo/avis" },
  { icon: Inbox, title: "Boîte mail triée", text: "Labos, mutuelles, patients : chaque mail est classé, l'urgence repérée et un brouillon de réponse préparé. Rien ne part sans vous.", href: "/demo/messagerie" },
  { icon: BarChart3, title: "Tableau de bord", text: "Appels traités, lapins évités, devis signés, CA récupéré : le cabinet piloté avec des chiffres, chaque semaine dans votre boîte.", href: "/demo/statistiques" },
];

const JOURNEY = [
  { icon: PhoneCall, step: "Premier contact", text: "Appel décroché par l'IA ou réservation en ligne" },
  { icon: Stethoscope, step: "Avant le RDV", text: "Questionnaire médical, rappel J-2, confirmation" },
  { icon: CalendarCheck, step: "Le jour J", text: "Patient attendu, retards prévenus par SMS" },
  { icon: FileSignature, step: "Le devis", text: "Envoyé sur mobile, signé en ligne, relancé" },
  { icon: Star, step: "Après la séance", text: "Suivi post-op, demande d'avis Google" },
  { icon: BellRing, step: "Dans un an", text: "Rappel de contrôle avec lien de réservation" },
];

const DAY = [
  { t: "07:12", text: "Une patiente appelle pour une douleur. L'IA la place sur le créneau d'urgence de 10h15 et prévient le Dr Marchand.", icon: PhoneCall },
  { t: "08:00", text: "Les 14 mails de la nuit sont triés. 3 brouillons de réponse attendent votre validation, la facture fournisseur est classée.", icon: Inbox },
  { t: "09:40", text: "Annulation pour 16h. Le créneau est proposé par SMS à la liste d'attente : repris en 4 minutes.", icon: BellRing },
  { t: "12:30 – 14:00", text: "Pause déjeuner : 7 appels décrochés, 4 RDV posés, 1 renseignement, 2 messages pour l'équipe.", icon: Headphones },
  { t: "17:30", text: "Relances automatiques : 3 devis implant et aligneurs relancés par SMS, 1 par appel de l'assistante IA.", icon: FileSignature },
  { t: "20:41", text: "Un patient signe son devis implant de 2 350 € depuis son canapé. Le RDV de pose lui est proposé.", icon: CheckCircle2 },
  { t: "Lundi 7:00", text: "Le rapport de la semaine arrive : appels, lapins évités, devis signés et chiffre d'affaires associé.", icon: LineChart },
];

const STEPS = [
  { icon: Headphones, title: "Diagnostic (30 min)", text: "On regarde comment le cabinet tourne aujourd'hui : appels, agenda, devis, outils. On chiffre ce qui se perd." },
  { icon: Settings2, title: "Paramétrage sur-mesure", text: "Motifs, durées, plages d'urgence, ton des messages, règles de relance : tout est réglé avec vous, à votre façon." },
  { icon: Rocket, title: "Mise en route en douceur", text: "On démarre en parallèle de l'existant, sur le débordement d'appels et les rappels. Votre équipe valide avant d'élargir." },
  { icon: LineChart, title: "Suivi chaque mois", text: "On mesure, on ajuste les scripts et les relances. Vous voyez les résultats dans le tableau de bord." },
];

const FAQ = [
  { q: "Est-ce que l'IA remplace mon assistante ?", a: "Non. Elle prend tout ce qui l'interrompt : le téléphone pendant les soins, les rappels, les relances, le tri des mails. Votre assistante garde la relation avec les patients au cabinet, et récupère du temps pour l'accueil et le fauteuil." },
  { q: "Faut-il changer de logiciel ou quitter Doctolib ?", a: "Non. TwinIA se branche à côté de vos outils actuels. Selon votre logiciel et votre agenda, la connexion se fait par synchronisation ou par un agenda dédié : on vérifie ensemble pendant le diagnostic, avant tout engagement." },
  { q: "Et les données de santé ?", a: "Les données des patients sont hébergées chez un hébergeur certifié HDS (Hébergeur de Données de Santé), avec un journal de chaque action de l'IA. Les SMS respectent le consentement du patient, et vous restez responsable de traitement avec un contrat de sous-traitance RGPD." },
  { q: "L'IA peut-elle faire une erreur au téléphone ?", a: "Elle suit vos règles : motifs autorisés, plages d'urgence, questions à poser. Dès qu'un cas sort du cadre (urgence grave, réclamation, question médicale), elle transfère au cabinet ou prend un message. Chaque appel est résumé et consultable." },
  { q: "Les patients âgés vont-ils s'y retrouver ?", a: "Oui : au téléphone, ils parlent normalement, sans taper sur des touches. Les SMS restent courts, et tout ce qui se fait en ligne reste aussi faisable par téléphone." },
  { q: "Combien de temps pour démarrer ?", a: "Comptez 2 à 3 semaines entre le diagnostic et la mise en route complète. Le premier agent (souvent le secrétariat ou les relances de devis) peut tourner plus tôt." },
  { q: "Combien ça coûte ?", a: "Un agent seul démarre autour de 490 € par mois. L'infrastructure complète d'un cabinet se situe entre 2 000 et 6 000 € par mois selon la taille et le nombre de sites. Le diagnostic chiffre ce que vous récupérez, pour décider en connaissance de cause." },
];

function Section({ id, eyebrow, title, intro, children, className, dark }: { id?: string; eyebrow?: string; title: React.ReactNode; intro?: React.ReactNode; children: React.ReactNode; className?: string; dark?: boolean }) {
  return (
    <section id={id} className={cn("scroll-mt-20 py-20 sm:py-28", dark && "bg-ink text-white", className)}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          {eyebrow && <p className={cn("text-xs font-bold uppercase tracking-[0.2em]", dark ? "text-teal-300" : "text-brand")}>{eyebrow}</p>}
          <h2 className={cn("mt-3 text-3xl font-extrabold tracking-tight text-balance sm:text-[42px] sm:leading-[1.1]", dark ? "text-white" : "text-ink")}>{title}</h2>
          {intro && <p className={cn("mt-4 text-lg leading-relaxed text-pretty", dark ? "text-slate-300" : "text-ink-2")}>{intro}</p>}
        </div>
        <div className="mt-14">{children}</div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        {/* ---------------- HÉROS ---------------- */}
        <section className="glow relative overflow-hidden">
          <div className="grid-bg pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
          <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-14 px-4 pb-20 pt-10 sm:px-6 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:pb-28 [&>*]:min-w-0">
            <div className="animate-fade-up">
              <p className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-white/70 px-3 py-1 text-xs font-semibold text-brand-dark">
                <Sparkles className="size-3.5" /> Pour les cabinets et centres dentaires
              </p>
              <h1 className="mt-5 text-[40px] font-extrabold leading-[1.05] tracking-tight text-ink text-balance sm:text-6xl">
                Votre cabinet tourne tout seul.
                <span className="block bg-gradient-to-r from-teal-600 to-teal-400 bg-clip-text text-transparent">Vous, vous soignez.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink-2 text-pretty">
                Secrétariat téléphonique IA, prise de rendez-vous, rappels anti-lapins, devis signés en ligne et relancés automatiquement.
                {" "}{SITE.brand} branche une infrastructure IA sur votre cabinet, <b className="text-ink">sans changer votre logiciel</b>.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/demo" className="inline-flex h-13 items-center justify-center gap-2 rounded-2xl bg-ink px-6 text-base font-semibold text-white shadow-lg shadow-ink/20 transition hover:bg-ink/90">
                  <PlayCircle className="size-5" /> Lancer la démo interactive
                </Link>
                <Link href="/diagnostic" className="inline-flex h-13 items-center justify-center gap-2 rounded-2xl border border-line bg-white px-6 text-base font-semibold text-ink transition hover:border-ink/20">
                  Diagnostic gratuit (2 min) <ArrowRight className="size-4" />
                </Link>
              </div>
              <ul className="mt-8 grid gap-2 text-sm text-ink-2 sm:grid-cols-2">
                {["Décroche 24h/24, même pendant les soins", "Votre logiciel métier reste en place", "Données hébergées chez un hébergeur HDS", "Rien ne part sans vos règles"].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <CheckCircle2 className="size-4 shrink-0 text-brand" /> {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="animate-fade-up [animation-delay:150ms]">
              <HeroMockup />
            </div>
          </div>
        </section>

        {/* ---------------- BANDEAU ---------------- */}
        <div className="overflow-hidden border-y border-line bg-white py-4">
          <div className="flex w-max animate-marquee gap-10 whitespace-nowrap text-sm font-semibold text-ink-3">
            {[0, 1].map((k) => (
              <div key={k} className="flex gap-10">
                {["Secrétariat IA 24h/24", "Prise de RDV en ligne", "Rappels SMS J-2", "Liste d'attente automatique", "Devis signés en ligne", "Relances J+2 · J+7 · J+14", "Suivi post-opératoire", "Avis Google", "Rappels de contrôle annuel", "Tri des mails", "Rapport hebdomadaire"].map((t) => (
                  <span key={t} className="inline-flex items-center gap-2">
                    <span className="size-1.5 rounded-full bg-brand" /> {t}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* ---------------- PROBLÈMES ---------------- */}
        <Section eyebrow="Le constat" title="Ce qui coûte cher à un cabinet, ce n'est pas le fauteuil." intro="C'est tout ce qui se passe autour : le téléphone, les absences, les devis sans suite, l'administratif. Des heures et du chiffre d'affaires qui filent chaque semaine.">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PAINS.map((p) => (
              <div key={p.title} className="rounded-3xl border border-line bg-white p-6">
                <span className="grid size-11 place-items-center rounded-2xl bg-rose-50 text-rose-600">
                  <p.icon className="size-5" />
                </span>
                <h3 className="mt-4 text-lg font-bold text-ink">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-2">{p.text}</p>
              </div>
            ))}
          </div>
        </Section>

        {/* ---------------- MODULES ---------------- */}
        <Section id="fonctionnalites" eyebrow="La totale" title="Tout le cabinet automatisé, de l'appel au devis signé." intro="Chaque brique fonctionne seule ou avec les autres. Cliquez sur une carte pour la voir tourner dans la démo." className="bg-white">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {MODULES.map((m) => (
              <Link key={m.title} href={m.href} className="group relative flex flex-col rounded-3xl border border-line bg-canvas p-6 transition hover:-translate-y-0.5 hover:border-teal-300 hover:bg-white hover:shadow-xl hover:shadow-teal-900/5">
                {m.tag && <span className="absolute right-4 top-4 rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-orange-700">{m.tag}</span>}
                <span className="grid size-11 place-items-center rounded-2xl bg-ink text-teal-300 transition group-hover:bg-brand group-hover:text-white">
                  <m.icon className="size-5" />
                </span>
                <h3 className="mt-4 text-lg font-bold text-ink">{m.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-2">{m.text}</p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
                  Voir dans la démo <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </Section>

        {/* ---------------- PARCOURS ---------------- */}
        <Section id="parcours" eyebrow="Parcours patient" title="Le patient est accompagné à chaque étape. Sans que personne n'y pense." dark>
          <div className="relative grid gap-4 md:grid-cols-3 lg:grid-cols-6">
            <div className="absolute left-0 right-0 top-7 hidden h-px bg-gradient-to-r from-transparent via-teal-400/40 to-transparent lg:block" />
            {JOURNEY.map((j, i) => (
              <div key={j.step} className="relative rounded-3xl border border-white/10 bg-white/5 p-5">
                <span className="grid size-14 place-items-center rounded-2xl bg-teal-500/15 text-teal-300 ring-1 ring-teal-400/30">
                  <j.icon className="size-6" />
                </span>
                <p className="mt-4 text-xs font-bold text-teal-300">Étape {i + 1}</p>
                <p className="mt-1 font-bold text-white">{j.step}</p>
                <p className="mt-1 text-sm text-slate-400">{j.text}</p>
              </div>
            ))}
          </div>
          <div className="mt-14 grid gap-8 lg:grid-cols-[1fr_1.3fr]">
            <div>
              <h3 className="text-2xl font-extrabold text-white">Une journée au cabinet avec {SITE.brand}</h3>
              <p className="mt-3 text-slate-400">Pendant que vous êtes au fauteuil, l&apos;infrastructure travaille. Voici ce qu&apos;elle fait, concrètement, un mardi ordinaire.</p>
              <Link href="/demo" className="mt-6 inline-flex h-12 items-center gap-2 rounded-xl bg-white px-5 font-semibold text-ink hover:bg-teal-50">
                <PlayCircle className="size-5" /> Le voir en direct
              </Link>
            </div>
            <ol className="relative space-y-3 border-l border-white/10 pl-6">
              {DAY.map((d) => (
                <li key={d.t} className="relative">
                  <span className="absolute -left-[37px] top-1 grid size-6 place-items-center rounded-full bg-ink ring-2 ring-teal-400/60">
                    <d.icon className="size-3 text-teal-300" />
                  </span>
                  <p className="text-sm font-bold text-teal-300">{d.t}</p>
                  <p className="text-sm leading-relaxed text-slate-300">{d.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </Section>

        {/* ---------------- CÔTÉ PATIENT ---------------- */}
        <Section eyebrow="Côté patient" title="Simple pour vos patients. Même pour les moins connectés." intro="Testez vous-même sur votre téléphone : réservez un rendez-vous ou signez un devis, puis regardez-le apparaître dans l'agenda de la démo.">
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { icon: Smartphone, title: "Réserver en 30 secondes", text: "Motif, praticien, créneau, c'est fait. Confirmation par SMS.", href: "/rdv", cta: "Essayer la réservation" },
              { icon: FileSignature, title: "Comprendre et signer son devis", text: "Montant, part mutuelle estimée, reste à charge, paiement en plusieurs fois : tout est clair.", href: "/devis/d2", cta: "Voir un devis patient" },
              { icon: PhoneCall, title: "Appeler et être servi", text: "Une voix naturelle, qui comprend la demande et trouve un créneau. Sans menu à touches.", href: "/demo/secretariat", cta: "Écouter un appel" },
            ].map((c) => (
              <Link key={c.title} href={c.href} className="group rounded-3xl border border-line bg-white p-7 transition hover:border-teal-300 hover:shadow-lg">
                <c.icon className="size-7 text-brand" />
                <h3 className="mt-4 text-xl font-bold text-ink">{c.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-2">{c.text}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
                  {c.cta} <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
                </span>
              </Link>
            ))}
          </div>
        </Section>

        {/* ---------------- ROI ---------------- */}
        <Section id="rentabilite" eyebrow="Rentabilité" title="Combien votre cabinet laisse-t-il sur la table ?" intro="Bougez les curseurs avec vos chiffres. Le calcul est volontairement prudent et entièrement détaillé." className="bg-white">
          <RoiCalculator />
        </Section>

        {/* ---------------- MÉTHODE ---------------- */}
        <Section eyebrow="Mise en place" title="Opérationnel en 2 à 3 semaines, sans bouleverser le cabinet.">
          <div className="grid gap-4 md:grid-cols-4">
            {STEPS.map((s, i) => (
              <div key={s.title} className="rounded-3xl border border-line bg-white p-6">
                <div className="flex items-center justify-between">
                  <span className="grid size-11 place-items-center rounded-2xl bg-brand-soft text-brand-dark">
                    <s.icon className="size-5" />
                  </span>
                  <span className="text-4xl font-extrabold text-slate-100">0{i + 1}</span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-ink">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-2">{s.text}</p>
              </div>
            ))}
          </div>
          <div className="mt-6 flex flex-col items-start gap-4 rounded-3xl border border-line bg-white p-6 sm:flex-row sm:items-center">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-orange-50 text-twin">
              <Plug className="size-5" />
            </span>
            <p className="text-sm leading-relaxed text-ink-2">
              <b className="text-ink">Se branche à côté de vos outils :</b> agenda en ligne ou logiciel de gestion du cabinet, renvoi d&apos;appels de votre ligne actuelle, SMS, boîte mail (Gmail, Outlook), fiche Google du cabinet. La connexion exacte dépend de votre logiciel : on la valide pendant le diagnostic.
            </p>
          </div>
        </Section>

        {/* ---------------- SÉCURITÉ ---------------- */}
        <Section id="securite" eyebrow="Confiance" title="Des données de santé traitées comme il se doit." className="bg-white">
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { icon: Lock, title: "Hébergement HDS", text: "Les données patients sont stockées chez un hébergeur certifié pour les données de santé, en France." },
              { icon: ScrollText, title: "Tout est journalisé", text: "Chaque appel, SMS, relance et action de l'IA est tracé et consultable. Vous savez toujours ce qui a été fait." },
              { icon: ShieldCheck, title: "RGPD et consentement", text: "Contrat de sous-traitance, consentement SMS respecté, droit d'accès et suppression sur simple demande." },
            ].map((c) => (
              <div key={c.title} className="rounded-3xl border border-line bg-canvas p-6">
                <c.icon className="size-6 text-brand" />
                <h3 className="mt-4 text-lg font-bold text-ink">{c.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-2">{c.text}</p>
              </div>
            ))}
          </div>
          <p className="mx-auto mt-6 max-w-3xl text-center text-sm text-ink-3">
            L&apos;IA ne pose aucun diagnostic et ne donne aucun avis médical : elle organise, rappelle et transmet. Les décisions de soin restent celles du praticien.
          </p>
        </Section>

        {/* ---------------- OFFRES ---------------- */}
        <Section id="offres" eyebrow="Offres" title="Un agent pour commencer, ou l'infrastructure complète." intro="Abonnement mensuel, paramétrage et suivi inclus. Le tarif exact dépend de la taille du cabinet : on le fixe après le diagnostic.">
          <div className="grid gap-5 lg:grid-cols-3">
            {OFFERS.map((o) => (
              <div key={o.key} className={cn("relative flex flex-col rounded-3xl border p-7", o.highlight ? "border-transparent bg-ink text-white shadow-2xl shadow-ink/20 lg:-my-3 lg:py-10" : "border-line bg-white")}>
                {o.highlight && <span className="absolute -top-3 left-7 rounded-full bg-twin px-3 py-1 text-xs font-bold text-white">Le plus choisi</span>}
                <p className={cn("text-sm font-bold", o.highlight ? "text-teal-300" : "text-brand")}>{o.name}</p>
                <p className="mt-3 text-3xl font-extrabold tracking-tight">
                  {o.price}
                  <span className={cn("text-base font-semibold", o.highlight ? "text-slate-400" : "text-ink-3")}> {o.period}</span>
                </p>
                <p className={cn("mt-3 text-sm leading-relaxed", o.highlight ? "text-slate-300" : "text-ink-2")}>{o.pitch}</p>
                <ul className="mt-6 flex-1 space-y-3 text-sm">
                  {o.items.map((it) => (
                    <li key={it} className="flex gap-2.5">
                      <CheckCircle2 className={cn("mt-0.5 size-4 shrink-0", o.highlight ? "text-teal-300" : "text-brand")} />
                      <span className={o.highlight ? "text-slate-200" : "text-ink-2"}>{it}</span>
                    </li>
                  ))}
                </ul>
                <a href="#contact" className={cn("mt-8 inline-flex h-12 items-center justify-center rounded-xl font-semibold transition", o.highlight ? "bg-white text-ink hover:bg-teal-50" : "bg-ink text-white hover:bg-ink/90")}>
                  {o.cta}
                </a>
              </div>
            ))}
          </div>
        </Section>

        {/* ---------------- FAQ ---------------- */}
        <Section id="faq" eyebrow="Questions fréquentes" title="Ce que les praticiens nous demandent." className="bg-white">
          <div className="mx-auto max-w-3xl divide-y divide-line rounded-3xl border border-line bg-white">
            {FAQ.map((f) => (
              <details key={f.q} className="group px-6 py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-bold text-ink">
                  {f.q}
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-slate-100 text-ink-2 transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-ink-2">{f.a}</p>
              </details>
            ))}
          </div>
        </Section>

        {/* ---------------- CONTACT ---------------- */}
        <section id="contact" className="scroll-mt-20 bg-gradient-to-b from-canvas to-teal-50/60 py-20 sm:py-28">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.3fr]">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">Démo personnalisée</p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-[42px] sm:leading-[1.1]">30 minutes pour voir ce que ça donne chez vous.</h2>
              <p className="mt-4 text-lg leading-relaxed text-ink-2">On reprend vos motifs, vos horaires et vos chiffres, et on vous montre le cabinet tourner avec {SITE.brand}. En visio, sur votre pause déjeuner ou en fin de journée.</p>
              <ul className="mt-6 space-y-3 text-sm text-ink-2">
                {["Estimation chiffrée de ce que vous récupérez", "Démo sur un agenda qui ressemble au vôtre", "Aucun engagement à la sortie"].map((t) => (
                  <li key={t} className="flex items-center gap-2.5">
                    <CheckCircle2 className="size-4 text-brand" /> {t}
                  </li>
                ))}
              </ul>
              <div className="mt-8 flex items-center gap-3 rounded-2xl border border-line bg-white p-4">
                <Clock className="size-5 text-twin" />
                <p className="text-sm text-ink-2">
                  Pressé ? Le <Link href="/diagnostic" className="font-semibold text-brand underline-offset-2 hover:underline">diagnostic en 2 minutes</Link> vous donne une première estimation tout de suite.
                </p>
              </div>
            </div>
            <ContactForm />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
