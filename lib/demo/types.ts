export type Practitioner = {
  id: string;
  name: string;
  role: string;
  color: string; // classe de couleur (hex)
  chair: string;
};

export type Patient = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  birthYear: number;
  mutuelle: string;
  practitionerId: string;
  createdAt: string;
  lastVisit: string | null;
  /** Date du prochain contrôle conseillé. */
  recallDue: string | null;
  source: "telephone_ia" | "en_ligne" | "cabinet" | "bouche_a_oreille";
  tags: string[];
  notes: string;
  smsOptIn: boolean;
};

export type ApptStatus = "a_confirmer" | "confirme" | "arrive" | "termine" | "absent" | "annule";
export type ApptSource = "telephone_ia" | "en_ligne" | "cabinet" | "liste_attente";

export type Appointment = {
  id: string;
  patientId: string;
  practitionerId: string;
  start: string;
  duration: number; // minutes
  motif: string;
  status: ApptStatus;
  source: ApptSource;
  reminderSent: boolean;
  confirmedBySms: boolean;
  note?: string;
};

export type QuoteStatus = "presente" | "relance" | "signe" | "refuse";
export type QuoteLine = { label: string; amount: number; covered: number };
export type QuoteFollowUp = { at: string; channel: "sms" | "email" | "appel_ia"; text: string; auto: boolean };

export type Quote = {
  id: string;
  patientId: string;
  practitionerId: string;
  title: string;
  category: "implant" | "prothese" | "aligneurs" | "esthetique" | "paro";
  lines: QuoteLine[];
  createdAt: string;
  status: QuoteStatus;
  signedAt?: string;
  viewedAt?: string;
  followUps: QuoteFollowUp[];
  refusalReason?: string;
};

export type CallOutcome = "rdv_pris" | "rdv_deplace" | "urgence" | "info" | "transfere" | "message";
export type CallTurn = { who: "ia" | "patient"; text: string };
export type Call = {
  id: string;
  at: string;
  callerName: string;
  patientId?: string;
  phone: string;
  durationSec: number;
  outcome: CallOutcome;
  summary: string;
  transcript: CallTurn[];
  outOfHours: boolean;
};

export type MessageChannel = "sms" | "email";
export type MessageKind = "rappel" | "confirmation" | "relance_devis" | "controle" | "avis" | "liste_attente" | "post_op" | "bienvenue";
export type OutMessage = {
  id: string;
  at: string;
  patientId: string;
  channel: MessageChannel;
  kind: MessageKind;
  body: string;
  status: "envoye" | "delivre" | "repondu" | "programme";
  reply?: string;
};

export type Review = {
  id: string;
  author: string;
  rating: number;
  text: string;
  at: string;
  reply?: string;
  suggestedReply: string;
};

export type InboxMail = {
  id: string;
  from: string;
  fromEmail: string;
  subject: string;
  body: string;
  at: string;
  category: "Patient" | "Laboratoire" | "Fournisseur" | "Mutuelle" | "Administratif";
  urgency: "haute" | "normale" | "basse";
  draft: string;
  status: "a_valider" | "envoye" | "archive";
};

export type WaitEntry = {
  id: string;
  patientId: string;
  motif: string;
  wish: string;
  addedAt: string;
  practitionerId: string;
};

export type ActivityKind = "appel" | "rdv" | "sms" | "devis" | "avis" | "mail" | "auto";
export type Activity = { id: string; at: string; kind: ActivityKind; agent: string; text: string };

export type AutomationRun = { id: string; key: string; at: string; status: "ok" | "erreur"; detail: string };

export type DemoData = {
  version: number;
  seededAt: string;
  practitioners: Practitioner[];
  patients: Patient[];
  appointments: Appointment[];
  quotes: Quote[];
  calls: Call[];
  messages: OutMessage[];
  reviews: Review[];
  inbox: InboxMail[];
  waitlist: WaitEntry[];
  activity: Activity[];
  automations: Record<string, boolean>;
  runs: AutomationRun[];
};
