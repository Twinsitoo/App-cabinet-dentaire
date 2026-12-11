import type { LucideIcon } from "lucide-react";
import { BellRing, CalendarCheck, CalendarClock, FileSignature, Mail, MessageSquareHeart, PhoneCall, RefreshCcw, Star, Stethoscope, UserPlus, Users, BarChart3, ShieldCheck } from "lucide-react";

export type AutomationDef = {
  key: string;
  name: string;
  group: "Accueil & agenda" | "Patients" | "Devis" | "Réputation" | "Pilotage";
  trigger: string;
  description: string;
  steps: string[];
  gain: string;
  icon: LucideIcon;
  /** Nom du workflow n8n côté infrastructure. */
  workflow: string;
};

export const AUTOMATIONS: AutomationDef[] = [
  {
    key: "secretariat",
    name: "Secrétariat téléphonique IA",
    group: "Accueil & agenda",
    trigger: "Chaque appel entrant (24h/24, débordement ou hors horaires)",
    description: "Décroche, identifie le patient, comprend le motif, propose un créneau et l'inscrit dans l'agenda. Les urgences sont placées sur les créneaux réservés, le reste est résumé pour l'équipe.",
    steps: ["Décroché en moins de 2 sonneries", "Identification par numéro ou nom", "Tri : urgence / RDV / renseignement", "Réservation dans l'agenda", "SMS de confirmation", "Résumé pour l'équipe"],
    gain: "0 appel perdu, même entre 12h et 14h",
    icon: PhoneCall,
    workflow: "dentaire-secretariat-vocal",
  },
  {
    key: "rdv_en_ligne",
    name: "Prise de RDV en ligne",
    group: "Accueil & agenda",
    trigger: "Réservation depuis le site, Google ou un lien SMS",
    description: "Le patient choisit son motif, son praticien et un créneau réellement libre. Les motifs longs (implant, dévitalisation) restent réservés au cabinet.",
    steps: ["Motifs autorisés en ligne", "Créneaux calculés sur l'agenda réel", "Questionnaire médical pour les nouveaux patients", "Confirmation SMS + email"],
    gain: "Le standard ne sert plus à poser des RDV",
    icon: CalendarCheck,
    workflow: "dentaire-rdv-en-ligne",
  },
  {
    key: "rappels",
    name: "Rappels anti-lapins",
    group: "Accueil & agenda",
    trigger: "48 h et 24 h avant chaque RDV",
    description: "SMS de rappel avec réponse OUI / ANNULER. Sans réponse, l'assistante IA appelle. Un créneau annulé part aussitôt à la liste d'attente.",
    steps: ["SMS J-2 avec confirmation", "Relance J-1 si pas de réponse", "Appel IA si toujours rien", "Créneau libéré → liste d'attente"],
    gain: "Moins de fauteuils vides",
    icon: BellRing,
    workflow: "dentaire-rappels-rdv",
  },
  {
    key: "liste_attente",
    name: "Liste d'attente intelligente",
    group: "Accueil & agenda",
    trigger: "Annulation ou décalage d'un RDV",
    description: "Propose le créneau libéré aux patients en attente qui correspondent (motif, praticien, disponibilité). Le premier qui répond OUI l'obtient.",
    steps: ["Créneau libéré détecté", "Patients compatibles triés", "SMS envoyé par vagues de 3", "Premier OUI = RDV réservé"],
    gain: "Les annulations de dernière minute sont reprises",
    icon: RefreshCcw,
    workflow: "dentaire-liste-attente",
  },
  {
    key: "nouveaux_patients",
    name: "Accueil des nouveaux patients",
    group: "Patients",
    trigger: "Premier RDV pris",
    description: "Envoie le questionnaire médical, les infos pratiques (accès, documents à apporter) et crée la fiche patient pré-remplie.",
    steps: ["Fiche patient créée", "Questionnaire médical en ligne", "Infos pratiques par SMS", "Rappel la veille"],
    gain: "Dossier complet avant d'arriver au fauteuil",
    icon: UserPlus,
    workflow: "dentaire-onboarding-patient",
  },
  {
    key: "controles",
    name: "Rappels de contrôle annuel",
    group: "Patients",
    trigger: "Chaque lundi : patients non vus depuis 11 mois",
    description: "Invite les patients à reprendre leur contrôle avec un lien de réservation direct. Relance une fois, puis s'arrête.",
    steps: ["Sélection des patients à rappeler", "SMS avec lien de réservation", "Relance à 15 jours", "Stop si RDV pris ou refus"],
    gain: "La patientèle revient sans qu'on y pense",
    icon: Users,
    workflow: "dentaire-rappel-controle",
  },
  {
    key: "post_op",
    name: "Suivi post-opératoire",
    group: "Patients",
    trigger: "Le soir d'une chirurgie (implant, extraction)",
    description: "Envoie les consignes, demande des nouvelles le lendemain et alerte le praticien si le patient signale une douleur anormale.",
    steps: ["Consignes le jour J", "Message J+1 : « comment allez-vous ? »", "Réponse analysée par l'IA", "Alerte praticien si besoin"],
    gain: "Patients rassurés, moins d'appels inquiets",
    icon: Stethoscope,
    workflow: "dentaire-post-op",
  },
  {
    key: "devis",
    name: "Devis en ligne et relances",
    group: "Devis",
    trigger: "Devis présenté au fauteuil",
    description: "Le patient reçoit son devis lisible sur son téléphone, avec reste à charge et signature électronique. Sans signature, la séquence de relance démarre.",
    steps: ["Devis envoyé par SMS + email", "Suivi de lecture", "Relance J+2, J+7, J+14 (appel IA), J+30", "Signature → RDV de soin proposé"],
    gain: "Plus de devis signés, sans relancer à la main",
    icon: FileSignature,
    workflow: "dentaire-relance-devis",
  },
  {
    key: "avis",
    name: "Avis Google",
    group: "Réputation",
    trigger: "2 h après un RDV terminé",
    description: "Demande un avis aux patients satisfaits. Chaque nouvel avis reçoit un projet de réponse rédigé par l'IA, à valider en un clic.",
    steps: ["SMS de remerciement + lien", "Détection des nouveaux avis", "Réponse proposée par l'IA", "Validation en 1 clic"],
    gain: "Une note Google qui monte toute seule",
    icon: Star,
    workflow: "dentaire-avis-google",
  },
  {
    key: "mails",
    name: "Tri des mails et brouillons",
    group: "Pilotage",
    trigger: "Chaque mail reçu sur la boîte du cabinet",
    description: "Classe les mails (patient, labo, mutuelle, fournisseur), repère l'urgence et prépare un brouillon de réponse. Rien ne part sans validation.",
    steps: ["Filtre newsletters et no-reply", "Lecture du fil complet", "Catégorie + urgence", "Brouillon de réponse à valider"],
    gain: "La boîte mail traitée en 10 minutes",
    icon: Mail,
    workflow: "assistant-mails-cabinet",
  },
  {
    key: "rapport",
    name: "Rapport hebdomadaire",
    group: "Pilotage",
    trigger: "Chaque lundi à 7h",
    description: "Résumé de la semaine : RDV, absences, appels traités, devis signés et CA associé, avis reçus. Envoyé aux praticiens.",
    steps: ["Agrégation des chiffres", "Comparaison avec la semaine passée", "Points d'attention", "Envoi par email"],
    gain: "Le cabinet piloté avec des chiffres, pas au ressenti",
    icon: BarChart3,
    workflow: "dentaire-rapport-hebdo",
  },
  {
    key: "conformite",
    name: "Journal et conformité",
    group: "Pilotage",
    trigger: "En continu",
    description: "Chaque action de l'IA est journalisée. Les données de santé restent chez un hébergeur certifié HDS, les SMS respectent le consentement du patient.",
    steps: ["Journal des actions", "Consentement SMS vérifié", "Purge selon la durée légale", "Export sur demande"],
    gain: "Traçabilité complète",
    icon: ShieldCheck,
    workflow: "dentaire-journal",
  },
];

export const AUTOMATION_GROUPS = ["Accueil & agenda", "Patients", "Devis", "Réputation", "Pilotage"] as const;

export const AUTOMATION_ICON_FALLBACK = MessageSquareHeart;
export const SCHEDULE_ICON = CalendarClock;
