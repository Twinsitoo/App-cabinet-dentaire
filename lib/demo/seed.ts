import type {
  Activity, Appointment, ApptSource, ApptStatus, Call, CallOutcome, CallTurn, DemoData, InboxMail, OutMessage, Patient,
  Practitioner, Quote, QuoteLine, Review, WaitEntry, AutomationRun,
} from "./types";
import { MOTIFS, QUOTE_SEQUENCE } from "./catalog";
import { URGENT_SLOT } from "./slots";
import { AUTOMATIONS } from "./automations";

export const DATA_VERSION = 4;

/* Générateur pseudo-aléatoire déterministe : la démo est identique à chaque réinitialisation (dates relatives au jour). */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const PRACTITIONERS: Practitioner[] = [
  { id: "p1", name: "Dr Claire Marchand", role: "Omnipratique & implantologie", color: "#0d9488", chair: "Fauteuil 1" },
  { id: "p2", name: "Dr Julien Ferraud", role: "Prothèse & esthétique", color: "#6366f1", chair: "Fauteuil 2" },
  { id: "p3", name: "Dr Sofia Benali", role: "Orthodontie & aligneurs", color: "#f59e0b", chair: "Fauteuil 3" },
];

const FIRST = ["Camille", "Lucas", "Emma", "Hugo", "Léa", "Nathan", "Chloé", "Louis", "Manon", "Gabriel", "Inès", "Jules", "Sarah", "Arthur", "Jade", "Raphaël", "Louise", "Adam", "Alice", "Paul", "Lina", "Tom", "Zoé", "Noah", "Anna", "Ethan", "Julia", "Maël", "Rose", "Victor", "Margaux", "Samuel", "Clara", "Mathis", "Eva", "Théo", "Lou", "Antoine", "Juliette", "Yanis", "Nina", "Maxime", "Agathe", "Karim", "Sophie", "Bernard", "Monique", "Patrick", "Nathalie", "Philippe", "Isabelle", "Mehdi", "Fatima", "Thomas", "Pauline", "Olivier", "Céline", "Romain", "Aurélie", "Didier"];
const LAST = ["Martin", "Bernard", "Dubois", "Thomas", "Robert", "Richard", "Petit", "Durand", "Leroy", "Moreau", "Simon", "Laurent", "Lefebvre", "Michel", "Garcia", "David", "Bertrand", "Roux", "Vincent", "Fournier", "Morel", "Girard", "André", "Mercier", "Dupont", "Lambert", "Bonnet", "François", "Martinez", "Legrand", "Garnier", "Faure", "Rousseau", "Blanc", "Guerin", "Muller", "Henry", "Roussel", "Nicolas", "Perrin", "Morin", "Mathieu", "Clement", "Gauthier", "Dumont", "Lopez", "Fontaine", "Chevalier", "Robin", "Masson", "Sanchez", "Benali", "Haddad", "Nguyen", "Brun", "Picard", "Renard", "Arnaud", "Giraud", "Roche"];
const MUTUELLES = ["MGEN", "Harmonie Mutuelle", "Malakoff Humanis", "AG2R La Mondiale", "Alan", "Swiss Life", "Complémentaire santé solidaire", "AXA", "MAAF", "Apicil"];

const DAY = 86_400_000;

function at(base: Date, dayOffset: number, h: number, m: number) {
  const d = new Date(base.getTime() + dayOffset * DAY);
  d.setHours(h, m, 0, 0);
  return d;
}

function pick<T>(r: () => number, arr: readonly T[]): T {
  return arr[Math.floor(r() * arr.length)];
}

export function buildSeed(now = new Date()): DemoData {
  const r = rng(20261211);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);

  /* ---------- Patients ---------- */
  const patients: Patient[] = [];
  for (let i = 0; i < 64; i++) {
    const firstName = FIRST[i % FIRST.length];
    const lastName = LAST[(i * 7 + 3) % LAST.length];
    const lastVisitDays = Math.floor(r() * 420) + 3;
    const lastVisit = i < 58 ? new Date(today.getTime() - lastVisitDays * DAY).toISOString() : null;
    const recallDue = lastVisit ? new Date(new Date(lastVisit).getTime() + 365 * DAY).toISOString() : null;
    const src = r();
    patients.push({
      id: `pt${i + 1}`,
      firstName,
      lastName,
      phone: `06 ${String(10 + Math.floor(r() * 89))} ${String(10 + Math.floor(r() * 89))} ${String(10 + Math.floor(r() * 89))} ${String(10 + Math.floor(r() * 89))}`,
      email: `${firstName.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")}.${lastName.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")}@exemple.fr`,
      birthYear: 1950 + Math.floor(r() * 62),
      mutuelle: pick(r, MUTUELLES),
      practitionerId: PRACTITIONERS[i % 3].id,
      createdAt: new Date(today.getTime() - (lastVisitDays + Math.floor(r() * 900)) * DAY).toISOString(),
      lastVisit,
      recallDue,
      source: src < 0.25 ? "telephone_ia" : src < 0.5 ? "en_ligne" : src < 0.85 ? "cabinet" : "bouche_a_oreille",
      tags: r() < 0.15 ? ["Anxieux"] : r() < 0.12 ? ["Allergie pénicilline"] : r() < 0.1 ? ["Anticoagulants"] : [],
      notes: "",
      smsOptIn: r() > 0.06,
    });
  }

  /* ---------- Agenda ---------- */
  const appointments: Appointment[] = [];
  const nowMs = now.getTime();
  let apptN = 0;
  for (let d = -21; d <= 21; d++) {
    const day = new Date(today.getTime() + d * DAY);
    const dow = day.getDay();
    if (dow === 0) continue; // dimanche fermé
    const saturday = dow === 6;
    for (const p of PRACTITIONERS) {
      if (saturday && p.id === "p2") continue;
      const blocks: [number, number][] = saturday ? [[9 * 60, 13 * 60]] : [[8 * 60 + 30, 12 * 60 + 30], [14 * 60, 19 * 60]];
      const fill = d < 0 ? 0.9 : d === 0 ? 0.88 : d < 7 ? 0.8 - d * 0.02 : 0.45;
      for (const [from, to] of blocks) {
        let t = from;
        while (t < to) {
          // Créneau d'urgence (11h30-12h en semaine) : réservé aux douleurs, libre dans le futur.
          const inUrgent = !saturday && t >= URGENT_SLOT[0] && t < URGENT_SLOT[1];
          let motif = p.id === "p3" && r() < 0.55 ? MOTIFS[8] : pick(r, p.id === "p1" ? MOTIFS : MOTIFS.filter((m) => m.label !== "Pose d'implant"));
          if (inUrgent) motif = MOTIFS.find((m) => m.urgent)!;
          else if (!saturday && t < URGENT_SLOT[0] && t + motif.duration > URGENT_SLOT[0]) {
            if (URGENT_SLOT[0] - t < 20) {
              t = URGENT_SLOT[0];
              continue;
            }
            motif = { label: "Contrôle et détartrage", duration: URGENT_SLOT[0] - t };
          }
          const dur = motif.duration;
          if (t + dur > to) break;
          if (inUrgent && (d > 0 || (d === 0 && at(today, 0, 11, 30).getTime() > nowMs))) {
            t += dur;
            continue;
          }
          if (r() < fill) {
            const start = at(today, d, Math.floor(t / 60), t % 60);
            const end = start.getTime() + dur * 60000;
            const patient = patients[Math.floor(r() * patients.length)];
            let status: ApptStatus;
            if (end < nowMs) {
              const x = r();
              status = x < 0.045 ? "absent" : x < 0.07 ? "annule" : "termine";
            } else if (start.getTime() <= nowMs) {
              status = "arrive";
            } else {
              status = d <= 2 ? (r() < 0.78 ? "confirme" : "a_confirmer") : r() < 0.55 ? "confirme" : "a_confirmer";
            }
            const s = r();
            const source: ApptSource = s < 0.34 ? "telephone_ia" : s < 0.62 ? "en_ligne" : s < 0.95 ? "cabinet" : "liste_attente";
            appointments.push({
              id: `a${++apptN}`,
              patientId: patient.id,
              practitionerId: p.id,
              start: start.toISOString(),
              duration: dur,
              motif: motif.label,
              status,
              source,
              reminderSent: start.getTime() - nowMs < 2 * DAY || end < nowMs,
              confirmedBySms: status === "confirme" && r() < 0.8,
            });
          }
          t += dur;
        }
      }
    }
  }

  /* ---------- Devis ---------- */
  const quoteTemplates: { title: string; category: Quote["category"]; lines: QuoteLine[] }[] = [
    { title: "Implant + couronne céramique (36)", category: "implant", lines: [{ label: "Implant titane", amount: 1150, covered: 0 }, { label: "Pilier implantaire", amount: 350, covered: 0 }, { label: "Couronne céramo-métallique sur implant", amount: 850, covered: 290 }] },
    { title: "Couronne céramique (24)", category: "prothese", lines: [{ label: "Couronne céramique monolithique", amount: 680, covered: 420 }, { label: "Inlay-core", amount: 220, covered: 130 }] },
    { title: "Traitement par aligneurs (12 mois)", category: "aligneurs", lines: [{ label: "Étude et plan de traitement 3D", amount: 450, covered: 0 }, { label: "Aligneurs — traitement complet", amount: 3550, covered: 0 }, { label: "Contention", amount: 300, covered: 0 }] },
    { title: "Facettes céramique (4 dents)", category: "esthetique", lines: [{ label: "Facette céramique × 4", amount: 3200, covered: 0 }, { label: "Projet esthétique (mock-up)", amount: 250, covered: 0 }] },
    { title: "Assainissement parodontal", category: "paro", lines: [{ label: "Bilan parodontal", amount: 120, covered: 60 }, { label: "Surfaçage radiculaire (4 sextants)", amount: 480, covered: 0 }] },
    { title: "Bridge 3 éléments (45-47)", category: "prothese", lines: [{ label: "Bridge céramo-métallique 3 éléments", amount: 1650, covered: 780 }] },
    { title: "2 implants + bridge (secteur 1)", category: "implant", lines: [{ label: "Implant titane × 2", amount: 2300, covered: 0 }, { label: "Bridge sur implants 3 éléments", amount: 2100, covered: 450 }] },
    { title: "Blanchiment ambulatoire", category: "esthetique", lines: [{ label: "Gouttières sur mesure + produit", amount: 450, covered: 0 }] },
  ];
  const quoteStatusPlan: { status: Quote["status"]; age: number }[] = [
    { status: "presente", age: 1 }, { status: "presente", age: 0 }, { status: "presente", age: 1 }, { status: "presente", age: 2 },
    { status: "relance", age: 3 }, { status: "relance", age: 5 }, { status: "relance", age: 8 }, { status: "relance", age: 9 },
    { status: "relance", age: 12 }, { status: "relance", age: 15 }, { status: "relance", age: 19 }, { status: "relance", age: 24 },
    { status: "signe", age: 4 }, { status: "signe", age: 6 }, { status: "signe", age: 10 }, { status: "signe", age: 13 },
    { status: "signe", age: 17 }, { status: "signe", age: 22 }, { status: "signe", age: 28 }, { status: "refuse", age: 16 },
    { status: "refuse", age: 26 }, { status: "relance", age: 32 },
  ];
  const quotes: Quote[] = quoteStatusPlan.map((q, i) => {
    const tpl = quoteTemplates[i % quoteTemplates.length];
    const patient = patients[(i * 5 + 2) % patients.length];
    const createdAt = at(today, -q.age, 10 + (i % 7), (i * 13) % 60);
    const followUps: Quote["followUps"] = [];
    const lastStep = q.status === "signe" ? Math.min(q.age, 7) : q.age;
    for (const step of QUOTE_SEQUENCE) {
      if (step.day <= lastStep && q.status !== "presente") {
        followUps.push({
          at: at(today, -q.age + step.day, step.channel === "appel_ia" ? 17 : 9, 30).toISOString(),
          channel: step.channel,
          auto: true,
          text: step.channel === "sms" ? `Bonjour ${patient.firstName}, avez-vous pu regarder votre devis « ${tpl.title} » ? Le Dr ${PRACTITIONERS[i % 3].name.split(" ").pop()} reste disponible pour répondre à vos questions.` : step.channel === "email" ? `Email envoyé : détail du devis, part mutuelle estimée et possibilité de paiement en plusieurs fois.` : `Appel IA : la patiente souhaite étaler le paiement. Demande transmise au cabinet.`,
        });
      }
    }
    return {
      id: `d${i + 1}`,
      patientId: patient.id,
      practitionerId: PRACTITIONERS[i % 3].id,
      title: tpl.title,
      category: tpl.category,
      lines: tpl.lines,
      createdAt: createdAt.toISOString(),
      status: q.status,
      viewedAt: q.age > 0 || i % 2 ? at(today, -q.age, 20, 12).toISOString() : undefined,
      signedAt: q.status === "signe" ? at(today, -q.age + Math.min(q.age, 3 + (i % 5)), 19, 5).toISOString() : undefined,
      followUps,
      refusalReason: q.status === "refuse" ? (i % 2 ? "Budget : souhaite attendre l'an prochain" : "Préfère un second avis") : undefined,
    };
  });

  /* ---------- Appels traités par l'IA ---------- */
  const callTemplates: { outcome: CallOutcome; summary: (n: string) => string; transcript: (n: string) => CallTurn[] }[] = [
    {
      outcome: "rdv_pris",
      summary: (n) => `${n} souhaite un contrôle annuel. RDV posé et SMS de confirmation envoyé.`,
      transcript: (n) => [
        { who: "ia", text: "Cabinet Dentaire des Brotteaux, bonjour ! Je suis l'assistante du cabinet, comment puis-je vous aider ?" },
        { who: "patient", text: `Bonjour, c'est ${n}, je voudrais prendre rendez-vous pour un détartrage.` },
        { who: "ia", text: "Avec plaisir. Je vous propose jeudi à 9h30 ou vendredi à 17h avec votre praticienne habituelle. Qu'est-ce qui vous arrange ?" },
        { who: "patient", text: "Vendredi 17h c'est parfait." },
        { who: "ia", text: "C'est noté pour vendredi 17h. Vous allez recevoir un SMS de confirmation. Bonne journée !" },
      ],
    },
    {
      outcome: "urgence",
      summary: (n) => `${n} : douleur forte depuis hier soir, gonflement. Placé sur le créneau d'urgence de 11h30.`,
      transcript: (n) => [
        { who: "ia", text: "Cabinet Dentaire des Brotteaux, bonjour ! Comment puis-je vous aider ?" },
        { who: "patient", text: `Bonjour, ${n}… j'ai très mal à une dent depuis hier soir, et la joue commence à gonfler.` },
        { who: "ia", text: "Je suis désolée. Avez-vous de la fièvre ou du mal à avaler ?" },
        { who: "patient", text: "Non, pas de fièvre." },
        { who: "ia", text: "D'accord. J'ai un créneau d'urgence aujourd'hui à 11h30 avec le Dr Marchand. Je vous l'inscris ?" },
        { who: "patient", text: "Oui, merci beaucoup." },
        { who: "ia", text: "C'est fait. Si la douleur augmente ou si vous avez de la fièvre d'ici là, rappelez-nous immédiatement." },
      ],
    },
    {
      outcome: "rdv_deplace",
      summary: (n) => `${n} ne peut pas venir demain. RDV décalé à la semaine prochaine, créneau libéré proposé à la liste d'attente.`,
      transcript: (n) => [
        { who: "ia", text: "Cabinet Dentaire des Brotteaux, bonjour !" },
        { who: "patient", text: `Bonjour, ${n}, j'ai rendez-vous demain mais j'ai un empêchement.` },
        { who: "ia", text: "Pas de souci. Je peux vous proposer mardi prochain à 14h ou mercredi à 18h15." },
        { who: "patient", text: "Mardi 14h." },
        { who: "ia", text: "C'est déplacé à mardi 14h. Merci de nous avoir prévenus, votre créneau de demain va profiter à un autre patient." },
      ],
    },
    {
      outcome: "info",
      summary: (n) => `${n} demandait les horaires du samedi et si le cabinet accepte la carte Vitale. Réponse donnée.`,
      transcript: (n) => [
        { who: "ia", text: "Cabinet Dentaire des Brotteaux, bonjour !" },
        { who: "patient", text: `Bonjour, ${n}. Vous êtes ouverts le samedi ?` },
        { who: "ia", text: "Oui, le samedi de 9h à 13h. Souhaitez-vous un rendez-vous ?" },
        { who: "patient", text: "Pas tout de suite, et vous prenez la carte Vitale ?" },
        { who: "ia", text: "Oui, le cabinet pratique le tiers payant sur la part Sécurité sociale. Bonne journée !" },
      ],
    },
    {
      outcome: "transfere",
      summary: (n) => `${n}, laboratoire de prothèse, demande à parler au Dr Ferraud. Appel transféré au cabinet.`,
      transcript: (n) => [
        { who: "ia", text: "Cabinet Dentaire des Brotteaux, bonjour !" },
        { who: "patient", text: `Bonjour, ${n} du laboratoire, j'ai une question sur une teinte pour le Dr Ferraud.` },
        { who: "ia", text: "Je vous mets en relation avec le cabinet, un instant s'il vous plaît." },
      ],
    },
    {
      outcome: "message",
      summary: (n) => `${n} demande une facture détaillée pour sa mutuelle. Message transmis à l'accueil.`,
      transcript: (n) => [
        { who: "ia", text: "Cabinet Dentaire des Brotteaux, bonjour !" },
        { who: "patient", text: `Bonjour, ${n}, il me faudrait une facture détaillée pour ma mutuelle.` },
        { who: "ia", text: "Je transmets votre demande à l'accueil, vous la recevrez par email sous 48 h. C'est bien la même adresse que d'habitude ?" },
        { who: "patient", text: "Oui, merci." },
      ],
    },
  ];
  const calls: Call[] = [];
  for (let i = 0; i < 46; i++) {
    const dayOff = -Math.floor(i / 6.5);
    const hour = pick(r, [7, 8, 9, 10, 11, 12, 12, 13, 13, 14, 16, 17, 18, 19, 20]);
    const when = at(today, dayOff, hour, Math.floor(r() * 59));
    if (when.getTime() > nowMs) when.setTime(nowMs - (i + 1) * 23 * 60000);
    const tpl = callTemplates[i % 9 < 4 ? 0 : i % 9 === 4 ? 1 : i % 9 === 5 ? 2 : i % 9 === 6 ? 3 : i % 9 === 7 ? 5 : 4];
    const p = patients[(i * 11 + 5) % patients.length];
    const name = tpl.outcome === "transfere" ? "Laboratoire Prothésia" : `${p.firstName} ${p.lastName}`;
    const dow = when.getDay();
    const hm = when.getHours() + when.getMinutes() / 60;
    calls.push({
      id: `c${i + 1}`,
      at: when.toISOString(),
      callerName: name,
      patientId: tpl.outcome === "transfere" ? undefined : p.id,
      phone: tpl.outcome === "transfere" ? "04 78 00 00 00" : p.phone,
      durationSec: 40 + Math.floor(r() * 150),
      outcome: tpl.outcome,
      summary: tpl.summary(name),
      transcript: tpl.transcript(tpl.outcome === "transfere" ? "Marc" : p.firstName),
      outOfHours: dow === 0 || hm < 8.5 || hm >= 19 || (hm >= 12.5 && hm < 14),
    });
  }
  calls.sort((a, b) => b.at.localeCompare(a.at));

  /* ---------- Messages envoyés ---------- */
  const messages: OutMessage[] = [];
  const upcoming = appointments.filter((a) => new Date(a.start).getTime() > nowMs && new Date(a.start).getTime() - nowMs < 2.5 * DAY);
  upcoming.slice(0, 26).forEach((a, i) => {
    const p = patients.find((x) => x.id === a.patientId)!;
    const d = new Date(a.start);
    messages.push({
      id: `m${i + 1}`,
      at: new Date(Math.min(nowMs - (i + 1) * 9 * 60000, d.getTime() - 26 * 3600000)).toISOString(),
      patientId: p.id,
      channel: "sms",
      kind: "rappel",
      body: `Cabinet des Brotteaux : rappel de votre RDV ${d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric" })} à ${d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}. Répondez OUI pour confirmer ou ANNULER.`,
      status: a.confirmedBySms ? "repondu" : "delivre",
      reply: a.confirmedBySms ? "OUI" : undefined,
    });
  });
  const recallTargets = patients.filter((p) => p.recallDue && new Date(p.recallDue).getTime() < nowMs).slice(0, 10);
  recallTargets.forEach((p, i) => {
    messages.push({
      id: `mc${i + 1}`,
      at: at(today, -((i % 6) + 1), 10, 0).toISOString(),
      patientId: p.id,
      channel: "sms",
      kind: "controle",
      body: `Bonjour ${p.firstName}, votre dernier contrôle date de plus d'un an. Réservez en 30 secondes ici : [lien de réservation]`,
      status: i % 3 === 0 ? "repondu" : "delivre",
      reply: i % 3 === 0 ? "Merci, je réserve ce week-end" : undefined,
    });
  });
  messages.sort((a, b) => b.at.localeCompare(a.at));

  /* ---------- Avis ---------- */
  const reviews: Review[] = [
    { id: "r1", author: "Camille R.", rating: 5, text: "Prise de rendez-vous ultra simple, j'ai eu un créneau le jour même pour une rage de dent. Dr Marchand très douce.", at: at(today, -1, 18, 40).toISOString(), suggestedReply: "Merci beaucoup Camille pour ce message ! Nous sommes ravis d'avoir pu vous soulager rapidement. À bientôt au cabinet, l'équipe des Brotteaux." },
    { id: "r2", author: "Hugo M.", rating: 3, text: "Soins de qualité mais 25 minutes d'attente en salle alors que j'étais à l'heure.", at: at(today, -2, 12, 15).toISOString(), suggestedReply: "Bonjour Hugo, merci pour votre retour et toutes nos excuses pour cette attente. Une urgence a décalé les rendez-vous ce jour-là ; nous prévenons désormais les patients par SMS en cas de retard. Au plaisir de vous revoir dans de meilleures conditions." },
    { id: "r3", author: "Nathalie D.", rating: 5, text: "Devis clair reçu directement sur mon téléphone, tout était expliqué. Je recommande.", at: at(today, -4, 21, 2).toISOString(), reply: "Merci Nathalie ! La transparence sur les devis nous tient à cœur. À très bientôt.", suggestedReply: "" },
    { id: "r4", author: "Patrick L.", rating: 5, text: "Implant posé sans douleur, suivi le lendemain par message. Au top.", at: at(today, -6, 9, 30).toISOString(), reply: "Merci Patrick pour votre confiance, ravie que tout se soit bien passé. Dr Marchand", suggestedReply: "" },
    { id: "r5", author: "Inès B.", rating: 4, text: "Équipe très gentille avec mon fils de 6 ans. Parking un peu compliqué.", at: at(today, -9, 17, 50).toISOString(), reply: "Merci Inès ! Petite astuce : le parking Brotteaux est à 2 minutes à pied. À bientôt.", suggestedReply: "" },
    { id: "r6", author: "Sophie G.", rating: 5, text: "Suivi aligneurs impeccable avec le Dr Benali, rappels par SMS pratiques.", at: at(today, -12, 19, 10).toISOString(), reply: "Merci Sophie, continuez comme ça, le sourire final approche !", suggestedReply: "" },
    { id: "r7", author: "Karim A.", rating: 5, text: "J'ai appelé un dimanche, l'assistante m'a trouvé un RDV pour le lundi matin. Efficace.", at: at(today, -15, 11, 0).toISOString(), reply: "Merci Karim ! Notre accueil répond 7j/7, ravi que cela vous ait servi.", suggestedReply: "" },
    { id: "r8", author: "Monique T.", rating: 5, text: "Dentiste à l'écoute, explications claires, je n'ai plus peur d'y aller.", at: at(today, -20, 16, 25).toISOString(), reply: "Merci Monique, c'est le plus beau compliment pour nous.", suggestedReply: "" },
  ];

  /* ---------- Boîte mail ---------- */
  const inbox: InboxMail[] = [
    { id: "e1", from: "Laboratoire Prothésia", fromEmail: "contact@prothesia-labo.fr", subject: "Couronne Mme Durand : livraison décalée", body: "Bonjour Docteur,\n\nSuite à un souci de cuisson, la couronne de Mme Durand sera livrée jeudi au lieu de mercredi. Merci de nous dire si cela pose problème pour le rendez-vous de pose.\n\nCordialement,\nMarc — Prothésia", at: at(today, 0, 8, 12).toISOString(), category: "Laboratoire", urgency: "haute", draft: "Bonjour Marc,\n\nMerci pour l'information. Le rendez-vous de pose de Mme Durand était prévu mercredi : nous le décalons à vendredi 10h et prévenons la patiente.\n\nBonne journée,\nCabinet Dentaire des Brotteaux", status: "a_valider" },
    { id: "e2", from: "Emma Petit", fromEmail: "emma.petit@exemple.fr", subject: "Facture pour ma mutuelle", body: "Bonjour,\n\nPourriez-vous m'envoyer la facture détaillée de mon soin du mois dernier ? Ma mutuelle me la demande.\n\nMerci d'avance,\nEmma Petit", at: at(today, 0, 7, 45).toISOString(), category: "Patient", urgency: "normale", draft: "Bonjour Madame Petit,\n\nVous trouverez ci-joint la facture détaillée de votre soin. N'hésitez pas à nous recontacter si votre mutuelle a besoin d'un autre document.\n\nBien cordialement,\nL'accueil du Cabinet Dentaire des Brotteaux", status: "a_valider" },
    { id: "e3", from: "Harmonie Mutuelle", fromEmail: "devis@harmonie-exemple.fr", subject: "Demande de devis normalisé — M. Lucas Bernard", body: "Madame, Monsieur,\n\nAfin d'étudier la prise en charge, merci de nous transmettre le devis normalisé pour l'implant de M. Lucas Bernard.\n\nService prestations", at: at(today, -1, 16, 20).toISOString(), category: "Mutuelle", urgency: "normale", draft: "Madame, Monsieur,\n\nVeuillez trouver ci-joint le devis normalisé de M. Lucas Bernard (implant et couronne, dent 36).\n\nCordialement,\nCabinet Dentaire des Brotteaux", status: "a_valider" },
    { id: "e4", from: "Hugo Leroy", fromEmail: "hugo.leroy@exemple.fr", subject: "Question sur mon devis aligneurs", body: "Bonjour,\n\nEst-ce qu'il est possible de payer le traitement par aligneurs en plusieurs fois ? Et combien de rendez-vous faut-il prévoir ?\n\nMerci,\nHugo", at: at(today, -1, 21, 5).toISOString(), category: "Patient", urgency: "haute", draft: "Bonjour Hugo,\n\nOui, le traitement peut être réglé en 3, 6 ou 10 fois sans frais. Comptez un rendez-vous de suivi toutes les 6 à 8 semaines, soit environ 8 rendez-vous sur 12 mois.\n\nLe Dr Benali peut en parler avec vous lors d'un appel de 10 minutes : souhaitez-vous qu'on vous rappelle ?\n\nBelle journée,\nCabinet Dentaire des Brotteaux", status: "a_valider" },
    { id: "e5", from: "Dentaria Fournitures", fromEmail: "commandes@dentaria-exemple.fr", subject: "Confirmation de votre commande n°48213", body: "Votre commande de consommables (gants, composite A2, aiguilles) a été expédiée. Livraison prévue demain.", at: at(today, -1, 10, 2).toISOString(), category: "Fournisseur", urgency: "basse", draft: "", status: "a_valider" },
  ];

  /* ---------- Liste d'attente ---------- */
  const waitlist: WaitEntry[] = [
    { id: "w1", patientId: patients[3].id, motif: "Contrôle et détartrage", wish: "Fin de journée, n'importe quel jour", addedAt: at(today, -4, 10, 0).toISOString(), practitionerId: "p1" },
    { id: "w2", patientId: patients[9].id, motif: "Soin de carie", wish: "Le plus tôt possible", addedAt: at(today, -2, 15, 0).toISOString(), practitionerId: "p1" },
    { id: "w3", patientId: patients[17].id, motif: "Blanchiment", wish: "Samedi matin", addedAt: at(today, -6, 9, 0).toISOString(), practitionerId: "p2" },
    { id: "w4", patientId: patients[22].id, motif: "Suivi aligneurs", wish: "Mercredi après-midi", addedAt: at(today, -1, 11, 0).toISOString(), practitionerId: "p3" },
    { id: "w5", patientId: patients[30].id, motif: "Bilan parodontal", wish: "Matin avant 10h", addedAt: at(today, -3, 18, 0).toISOString(), practitionerId: "p2" },
  ];

  /* ---------- Journal des automatisations ---------- */
  const runs: AutomationRun[] = [];
  let runN = 0;
  for (let d = 0; d < 7; d++) {
    for (const a of AUTOMATIONS) {
      const count = a.key === "secretariat" ? 6 : a.key === "rappels" ? 9 : a.key === "mails" ? 5 : a.key === "rapport" ? (d === 0 ? 1 : 0) : 2;
      for (let k = 0; k < count; k++) {
        const when = at(today, -d, 8 + Math.floor(r() * 11), Math.floor(r() * 59));
        if (when.getTime() > nowMs) continue;
        runs.push({ id: `run${++runN}`, key: a.key, at: when.toISOString(), status: r() < 0.985 ? "ok" : "erreur", detail: a.gain });
      }
    }
  }
  runs.sort((a, b) => b.at.localeCompare(a.at));

  /* ---------- Fil d'activité ---------- */
  const activity: Activity[] = [];
  calls.slice(0, 8).forEach((c) => activity.push({ id: `act-${c.id}`, at: c.at, kind: "appel", agent: "Secrétariat IA", text: c.summary }));
  messages.slice(0, 6).forEach((m) => {
    const p = patients.find((x) => x.id === m.patientId)!;
    activity.push({ id: `act-${m.id}`, at: m.at, kind: "sms", agent: "Rappels", text: `${m.kind === "controle" ? "Rappel de contrôle" : "Rappel de RDV"} envoyé à ${p.firstName} ${p.lastName}${m.reply ? ` — réponse « ${m.reply} »` : ""}` });
  });
  quotes.filter((q) => q.status === "signe").slice(0, 3).forEach((q) => {
    const p = patients.find((x) => x.id === q.patientId)!;
    activity.push({ id: `act-${q.id}`, at: q.signedAt!, kind: "devis", agent: "Devis", text: `${p.firstName} ${p.lastName} a signé en ligne « ${q.title} »` });
  });
  activity.sort((a, b) => b.at.localeCompare(a.at));

  const automations: Record<string, boolean> = Object.fromEntries(AUTOMATIONS.map((a) => [a.key, true]));

  return {
    version: DATA_VERSION,
    seededAt: now.toISOString(),
    practitioners: PRACTITIONERS,
    patients,
    appointments,
    quotes,
    calls,
    messages,
    reviews,
    inbox,
    waitlist,
    activity: activity.slice(0, 40),
    automations,
    runs: runs.slice(0, 400),
  };
}

export const quoteTotal = (q: Pick<Quote, "lines">) => q.lines.reduce((s, l) => s + l.amount, 0);
export const quoteCovered = (q: Pick<Quote, "lines">) => q.lines.reduce((s, l) => s + l.covered, 0);
