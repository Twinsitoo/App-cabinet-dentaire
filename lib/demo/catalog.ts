import type { ApptSource, ApptStatus, CallOutcome, MessageKind, QuoteStatus } from "./types";

export const MOTIFS: { label: string; duration: number; urgent?: boolean; online?: boolean }[] = [
  { label: "Contrôle et détartrage", duration: 30, online: true },
  { label: "Première consultation", duration: 30, online: true },
  { label: "Urgence / douleur", duration: 30, urgent: true, online: true },
  { label: "Soin de carie", duration: 45 },
  { label: "Dévitalisation", duration: 60 },
  { label: "Empreintes couronne", duration: 45 },
  { label: "Pose de couronne", duration: 45 },
  { label: "Pose d'implant", duration: 90 },
  { label: "Suivi aligneurs", duration: 20, online: true },
  { label: "Blanchiment", duration: 60, online: true },
  { label: "Extraction", duration: 45 },
  { label: "Bilan parodontal", duration: 45, online: true },
  { label: "Consultation enfant", duration: 20, online: true },
];

export const APPT_STATUS: Record<ApptStatus, { label: string; tone: string }> = {
  a_confirmer: { label: "À confirmer", tone: "amber" },
  confirme: { label: "Confirmé", tone: "teal" },
  arrive: { label: "En salle d'attente", tone: "sky" },
  termine: { label: "Terminé", tone: "slate" },
  absent: { label: "Absent (lapin)", tone: "rose" },
  annule: { label: "Annulé", tone: "slate" },
};

export const APPT_SOURCE: Record<ApptSource, { label: string; short: string }> = {
  telephone_ia: { label: "Secrétariat IA (téléphone)", short: "IA tél." },
  en_ligne: { label: "Réservation en ligne", short: "En ligne" },
  cabinet: { label: "Saisi au cabinet", short: "Cabinet" },
  liste_attente: { label: "Liste d'attente (créneau libéré)", short: "Liste d'attente" },
};

export const QUOTE_STATUS: Record<QuoteStatus, { label: string; tone: string }> = {
  presente: { label: "Présenté", tone: "sky" },
  relance: { label: "En relance", tone: "amber" },
  signe: { label: "Signé", tone: "teal" },
  refuse: { label: "Refusé", tone: "rose" },
};

export const QUOTE_CATEGORY = {
  implant: "Implantologie",
  prothese: "Prothèse",
  aligneurs: "Aligneurs",
  esthetique: "Esthétique",
  paro: "Parodontologie",
} as const;

export const CALL_OUTCOME: Record<CallOutcome, { label: string; tone: string }> = {
  rdv_pris: { label: "RDV pris", tone: "teal" },
  rdv_deplace: { label: "RDV déplacé", tone: "sky" },
  urgence: { label: "Urgence placée", tone: "rose" },
  info: { label: "Renseignement", tone: "slate" },
  transfere: { label: "Transféré au cabinet", tone: "violet" },
  message: { label: "Message pris", tone: "amber" },
};

export const MESSAGE_KIND: Record<MessageKind, string> = {
  rappel: "Rappel de RDV",
  confirmation: "Confirmation",
  relance_devis: "Relance devis",
  controle: "Rappel de contrôle",
  avis: "Demande d'avis",
  liste_attente: "Créneau libéré",
  post_op: "Suivi post-opératoire",
  bienvenue: "Bienvenue",
};

/** Séquence de relance des devis (jours après présentation). */
export const QUOTE_SEQUENCE = [
  { day: 2, channel: "sms" as const, label: "SMS : « avez-vous des questions ? »" },
  { day: 7, channel: "email" as const, label: "Email : explication + simulation de financement" },
  { day: 14, channel: "appel_ia" as const, label: "Appel de l'assistante IA" },
  { day: 30, channel: "sms" as const, label: "Dernier SMS avant expiration" },
];
