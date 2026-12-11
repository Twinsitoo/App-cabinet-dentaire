import type { CallOutcome, CallTurn, DemoData, Patient } from "./types";
import { firstSlots } from "./slots";
import { MOTIFS } from "./catalog";

export type Scenario = {
  key: string;
  label: string;
  hint: string;
  caller: { firstName: string; lastName: string; phone: string; existing?: Patient };
  turns: CallTurn[];
  outcome: CallOutcome;
  booking?: { start: Date; practitionerId: string; motif: string; duration: number };
  summary: string;
  outOfHours: boolean;
};

const when = (d: Date) => `${d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} à ${d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }).replace(":", "h")}`;
const doc = (d: DemoData, id: string) => d.practitioners.find((p) => p.id === id)!.name;

export function buildScenarios(d: DemoData): Scenario[] {
  const known = d.patients[7];
  const known2 = d.patients[12];
  const urgent = MOTIFS.find((m) => m.urgent)!;
  const urgSlot = firstSlots(d, "p1", urgent.duration, 1, true)[0];
  const ctrl = MOTIFS[0];
  const [s1, s2] = firstSlots(d, known.practitionerId, ctrl.duration, 2);
  const first = MOTIFS[1];
  const [n1, n2] = firstSlots(d, "p2", first.duration, 2);

  return [
    {
      key: "urgence",
      label: "Urgence : rage de dent",
      hint: "Douleur, tri, créneau d'urgence",
      caller: { firstName: "Thomas", lastName: "Girard", phone: "06 41 22 87 13" },
      outcome: "urgence",
      booking: urgSlot && { start: urgSlot, practitionerId: "p1", motif: urgent.label, duration: urgent.duration },
      outOfHours: true,
      summary: `Thomas Girard (nouveau patient) : douleur forte molaire en bas à droite depuis la nuit, pas de fièvre. Placé en urgence le ${urgSlot ? when(urgSlot) : "—"} avec ${doc(d, "p1")}.`,
      turns: [
        { who: "ia", text: "Cabinet Dentaire des Brotteaux, bonjour ! Je suis l'assistante du cabinet. Comment puis-je vous aider ?" },
        { who: "patient", text: "Bonjour… j'ai super mal à une dent depuis cette nuit, je n'ai pas dormi." },
        { who: "ia", text: "Je suis désolée, on va vous trouver une solution rapidement. Vous êtes déjà patient du cabinet ?" },
        { who: "patient", text: "Non, c'est la première fois. Thomas Girard." },
        { who: "ia", text: "Merci Monsieur Girard. Quelques questions pour bien orienter le praticien : la douleur est-elle en haut ou en bas, et avez-vous de la fièvre ou un gonflement ?" },
        { who: "patient", text: "En bas à droite, au fond. Pas de fièvre, pas de gonflement." },
        { who: "ia", text: `D'accord. Je vous place sur le créneau réservé aux urgences : ${urgSlot ? when(urgSlot) : "dès que possible"}, avec ${doc(d, "p1")}. Cela vous convient ?` },
        { who: "patient", text: "Oui, parfait, merci beaucoup !" },
        { who: "ia", text: "C'est enregistré. Vous recevez un SMS avec l'adresse et un court questionnaire médical à remplir avant de venir. Si la douleur devient insupportable ou si une fièvre apparaît, rappelez-nous immédiatement. À tout à l'heure !" },
      ],
    },
    {
      key: "controle",
      label: "Patient connu : contrôle",
      hint: "Reconnaissance du patient, 2 créneaux",
      caller: { firstName: known.firstName, lastName: known.lastName, phone: known.phone, existing: known },
      outcome: "rdv_pris",
      booking: s2 && { start: s2, practitionerId: known.practitionerId, motif: ctrl.label, duration: ctrl.duration },
      outOfHours: false,
      summary: `${known.firstName} ${known.lastName} (patient connu) : contrôle annuel. RDV posé le ${s2 ? when(s2) : "—"} avec ${doc(d, known.practitionerId)}.`,
      turns: [
        { who: "ia", text: `Cabinet Dentaire des Brotteaux, bonjour ! Je vois que vous appelez du numéro de ${known.firstName} ${known.lastName}, c'est bien vous ?` },
        { who: "patient", text: "Oui, c'est moi ! Je voudrais prendre rendez-vous pour mon contrôle annuel." },
        { who: "ia", text: `Très bien. Avec ${doc(d, known.practitionerId)}, comme d'habitude ? J'ai ${s1 ? when(s1) : "—"}, ou ${s2 ? when(s2) : "—"}.` },
        { who: "patient", text: "Le deuxième, c'est mieux pour moi." },
        { who: "ia", text: "C'est noté ! Vous recevrez un rappel par SMS deux jours avant. Autre chose pour vous aider ?" },
        { who: "patient", text: "Non, c'est tout, merci." },
        { who: "ia", text: "Merci à vous, bonne journée !" },
      ],
    },
    {
      key: "nouveau",
      label: "Nouveau patient : esthétique",
      hint: "Prise d'infos, orientation, envoi du lien",
      caller: { firstName: "Élodie", lastName: "Faure", phone: "07 66 19 42 08" },
      outcome: "rdv_pris",
      booking: n1 && { start: n1, practitionerId: "p2", motif: first.label, duration: first.duration },
      outOfHours: true,
      summary: `Élodie Faure (nouvelle patiente) : intéressée par des facettes, a vu le cabinet sur Google. Première consultation le ${n1 ? when(n1) : "—"} avec ${doc(d, "p2")}. Questionnaire médical envoyé.`,
      turns: [
        { who: "ia", text: "Cabinet Dentaire des Brotteaux, bonsoir ! Le cabinet est fermé, mais je peux vous aider à prendre rendez-vous." },
        { who: "patient", text: "Ah super. Je voudrais des informations sur les facettes dentaires." },
        { who: "ia", text: `Avec plaisir. Le ${doc(d, "p2")} s'occupe de l'esthétique au cabinet. Le plus simple est une première consultation : il examine vos dents et vous présente les options avec un devis détaillé. Voulez-vous un rendez-vous ?` },
        { who: "patient", text: "Oui. Et ça coûte combien à peu près ?" },
        { who: "ia", text: "Le tarif dépend du nombre de dents et du type de facettes : le praticien vous remettra un devis précis, que vous recevrez aussi sur votre téléphone. Je peux vous proposer " + (n1 ? when(n1) : "—") + " ou " + (n2 ? when(n2) : "—") + "." },
        { who: "patient", text: "Le premier, très bien. Élodie Faure." },
        { who: "ia", text: "Parfait Madame Faure, c'est réservé. Je vous envoie un SMS de confirmation et un lien vers le questionnaire médical. Belle soirée !" },
      ],
    },
    {
      key: "decaler",
      label: "Décaler un RDV",
      hint: "Annulation → liste d'attente",
      caller: { firstName: known2.firstName, lastName: known2.lastName, phone: known2.phone, existing: known2 },
      outcome: "rdv_deplace",
      outOfHours: false,
      summary: `${known2.firstName} ${known2.lastName} a décalé son RDV. Ancien créneau proposé automatiquement à la liste d'attente.`,
      turns: [
        { who: "ia", text: `Cabinet Dentaire des Brotteaux, bonjour ${known2.firstName} ! Que puis-je faire pour vous ?` },
        { who: "patient", text: "Bonjour, j'ai un rendez-vous demain mais j'ai un empêchement au travail." },
        { who: "ia", text: "Pas de problème, merci de nous prévenir. Je vous propose de le décaler à la semaine prochaine, même horaire. Ça vous va ?" },
        { who: "patient", text: "Oui, très bien." },
        { who: "ia", text: "C'est fait, vous recevez la confirmation par SMS. Votre créneau de demain va être proposé à un patient en liste d'attente. Bonne journée !" },
      ],
    },
    {
      key: "hors_cadre",
      label: "Question médicale → transfert",
      hint: "L'IA sait s'arrêter",
      caller: { firstName: "Bernard", lastName: "Masson", phone: "06 12 77 45 90" },
      outcome: "message",
      outOfHours: false,
      summary: "Bernard Masson, opéré d'un implant hier : saignement léger persistant, sous anticoagulants. Message urgent transmis au Dr Marchand, rappel demandé dans l'heure.",
      turns: [
        { who: "ia", text: "Cabinet Dentaire des Brotteaux, bonjour ! Comment puis-je vous aider ?" },
        { who: "patient", text: "J'ai eu un implant hier, ça saigne encore un peu. Je prends des anticoagulants, est-ce que c'est normal ?" },
        { who: "ia", text: "Je comprends votre inquiétude. Je ne peux pas donner d'avis médical, mais je préviens tout de suite le Dr Marchand pour qu'elle vous rappelle en priorité." },
        { who: "ia", text: "En attendant, comme indiqué sur vos consignes : mordez sur une compresse pendant 20 minutes. Si le saignement devient important, appelez le 15." },
        { who: "patient", text: "D'accord, merci." },
        { who: "ia", text: "Le Dr Marchand a votre message, elle vous rappelle dans l'heure. À tout de suite." },
      ],
    },
  ];
}

/* ------------------------------------------------------------------ */
/* Mode « essayez vous-même » : petit moteur de dialogue à règles.     */
/* Pas d'appel à une IA ici : la démo fonctionne hors connexion.       */
/* ------------------------------------------------------------------ */
export type BotState =
  | { step: "start" }
  | { step: "ask_name"; intent: "rdv" | "urgence"; motif: string }
  | { step: "propose"; intent: "rdv" | "urgence"; motif: string; name: string; slots: string[] }
  | { step: "done" };

const has = (t: string, words: string[]) => words.some((w) => t.includes(w));

export function botReply(d: DemoData, state: BotState, input: string): { reply: string; next: BotState; book?: { name: string; motif: string; start: string; urgent: boolean } } {
  const t = input.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

  if (state.step === "start" || state.step === "done") {
    if (has(t, ["mal", "douleur", "urgence", "gonfle", "cassee", "casse", "saigne", "abces"])) {
      return { reply: "Je suis désolée pour la douleur, on va vous trouver un créneau d'urgence. Pouvez-vous me donner votre prénom et votre nom ?", next: { step: "ask_name", intent: "urgence", motif: "Urgence / douleur" } };
    }
    if (has(t, ["horaire", "ouvert", "ferme", "samedi"])) {
      return { reply: "Le cabinet est ouvert du lundi au vendredi de 8h30 à 12h30 et de 14h à 19h, et le samedi de 9h à 13h. L'assistante répond au téléphone 24h/24. Voulez-vous un rendez-vous ?", next: { step: "start" } };
    }
    if (has(t, ["adresse", "venir", "parking", "metro", "acces"])) {
      return { reply: "Le cabinet est dans le 6e arrondissement, à 2 minutes du métro. Un parking public est juste à côté. Je vous envoie l'adresse par SMS si vous le souhaitez.", next: { step: "start" } };
    }
    if (has(t, ["prix", "tarif", "combien", "rembourse", "mutuelle", "devis", "coute"])) {
      return { reply: "Les soins courants sont remboursés par la Sécurité sociale et le cabinet pratique le tiers payant. Pour les implants, couronnes ou aligneurs, le praticien remet un devis détaillé avec la part mutuelle estimée, que vous recevez aussi sur votre téléphone. Voulez-vous une consultation ?", next: { step: "start" } };
    }
    if (has(t, ["annul", "decal", "deplac", "report", "empeche"])) {
      return { reply: "Bien sûr. Je déplace votre rendez-vous à la semaine prochaine au même horaire et je propose votre créneau à un patient en liste d'attente. Vous recevez la confirmation par SMS. Autre chose ?", next: { step: "start" } };
    }
    if (has(t, ["rdv", "rendez", "controle", "detartrage", "consult", "blanchiment", "aligneur", "dispo", "creneau", "bilan", "enfant", "fils", "fille"])) {
      const motif = has(t, ["blanchiment"]) ? "Blanchiment" : has(t, ["aligneur"]) ? "Suivi aligneurs" : has(t, ["enfant", "fils", "fille"]) ? "Consultation enfant" : has(t, ["bilan", "gencive"]) ? "Bilan parodontal" : has(t, ["controle", "detartrage"]) ? "Contrôle et détartrage" : "Première consultation";
      return { reply: `Avec plaisir, pour « ${motif} ». À quel nom dois-je enregistrer le rendez-vous ?`, next: { step: "ask_name", intent: "rdv", motif } };
    }
    if (has(t, ["bonjour", "salut", "bonsoir", "allo"])) {
      return { reply: "Bonjour ! Je suis l'assistante du Cabinet Dentaire des Brotteaux. Je peux vous donner un rendez-vous, gérer une urgence, déplacer un RDV ou répondre à vos questions. Que puis-je faire pour vous ?", next: { step: "start" } };
    }
    return { reply: "Je n'ai pas bien compris, pardon. Souhaitez-vous un rendez-vous, signaler une douleur, déplacer un rendez-vous ou poser une question (horaires, adresse, remboursement) ? Pour tout le reste, je transmets un message à l'équipe.", next: { step: "start" } };
  }

  if (state.step === "ask_name") {
    const name = input.trim().replace(/^(je suis|c'est|moi c'est|je m'appelle)\s+/i, "").replace(/[.!]$/, "");
    if (name.length < 2) return { reply: "Pouvez-vous me redonner votre nom, s'il vous plaît ?", next: state };
    const motif = MOTIFS.find((m) => m.label === state.motif) ?? MOTIFS[0];
    const slots = firstSlots(d, "p1", motif.duration, 2, state.intent === "urgence");
    if (!slots.length) return { reply: "Je n'ai plus de créneau cette semaine, je vous inscris sur la liste d'attente : vous serez prévenu par SMS dès qu'une place se libère.", next: { step: "done" } };
    const fmt = slots.map((s) => when(s));
    const lead = state.intent === "urgence" ? `Merci ${name}. Avez-vous de la fièvre ou un gonflement ? Si oui, dites-le au praticien en arrivant. ` : `Merci ${name}. `;
    return { reply: `${lead}Je vous propose ${fmt[0]}${fmt[1] ? `, ou ${fmt[1]}` : ""}. Lequel préférez-vous ?`, next: { step: "propose", intent: state.intent, motif: state.motif, name, slots: slots.map((s) => s.toISOString()) } };
  }

  if (state.step === "propose") {
    const second = has(t, ["deux", "2", "second", "dernier", "autre", "plutot le"]);
    const no = has(t, ["non", "aucun", "pas possible", "autre jour"]);
    if (no && !second) {
      return { reply: "Pas de souci, je vous inscris sur la liste d'attente et je vous propose le premier créneau qui se libère par SMS. Bonne journée !", next: { step: "done" } };
    }
    const start = state.slots[second && state.slots[1] ? 1 : 0];
    return {
      reply: `C'est réservé pour ${when(new Date(start))}. Vous recevez un SMS de confirmation${state.intent === "urgence" ? " et un questionnaire médical" : ""}, puis un rappel deux jours avant. Bonne journée !`,
      next: { step: "done" },
      book: { name: state.name, motif: state.motif, start, urgent: state.intent === "urgence" },
    };
  }
  return { reply: "", next: { step: "start" } };
}
