/**
 * Réglages du site vitrine. À compléter avant de partager le lien :
 * un champ vide est simplement masqué sur le site.
 */
export const SITE = {
  brand: "TwinIA",
  product: "TwinIA Dentaire",
  tagline: "L'infrastructure IA des cabinets dentaires",
  /** Ex. « 06 12 34 56 78 ». Vide = masqué. */
  phone: "",
  /** Ex. « contact@twinia.fr ». Vide = masqué (le formulaire reste actif). */
  email: "",
  /** Lien de prise de RDV (Google Agenda, Calendly…). Vide = le bouton ouvre le formulaire. */
  bookingUrl: "",
  city: "Lyon",
  /** Cabinet fictif utilisé dans la démo. */
  demoCabinet: {
    name: "Cabinet Dentaire des Brotteaux",
    short: "Brotteaux",
    address: "Lyon 6e (cabinet de démonstration)",
  },
};

/** Offres, alignées sur la grille TwinIA. */
export const OFFERS = [
  {
    key: "agent",
    name: "Agent seul",
    price: "à partir de 490 €",
    period: "/ mois",
    pitch: "Un problème précis, un agent qui le règle. Idéal pour un praticien seul ou pour démarrer.",
    items: [
      "1 agent au choix : secrétariat téléphonique, relance des devis ou rappels anti-lapins",
      "Branché sur votre agenda actuel",
      "Paramétrage et ton validés avec vous",
      "Tableau de suivi mensuel",
    ],
    cta: "Démarrer avec un agent",
    highlight: false,
  },
  {
    key: "cabinet",
    name: "Infrastructure cabinet",
    price: "à partir de 2 000 €",
    period: "/ mois",
    pitch: "Tout le parcours patient automatisé, de l'appel au devis signé. Pour les cabinets de 2 à 6 praticiens.",
    items: [
      "Secrétariat IA 24h/24, prise de RDV et agenda",
      "Rappels SMS, liste d'attente, rappels de contrôle",
      "Devis en ligne, signature et relances automatiques",
      "Avis Google, tri des mails, tableau de bord",
      "Accompagnement et ajustements chaque mois",
    ],
    cta: "Voir ce que ça donne chez moi",
    highlight: true,
  },
  {
    key: "centre",
    name: "Centre & multi-sites",
    price: "jusqu'à 6 000 €",
    period: "/ mois",
    pitch: "Centres de santé, SCM et réseaux : accueil centralisé, multilingue, reporting par site.",
    items: [
      "Tout l'offre cabinet, sur plusieurs sites",
      "Accueil téléphonique multilingue",
      "Reporting d'activité par centre et par praticien",
      "Interlocuteur dédié et revue trimestrielle",
    ],
    cta: "Parler de mon centre",
    highlight: false,
  },
] as const;
