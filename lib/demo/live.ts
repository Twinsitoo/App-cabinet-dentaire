"use client";

import { addAppointment, addCall, getDemo, logActivity, patientName, update } from "./store";
import { firstSlots } from "./slots";
import { MOTIFS } from "./catalog";
import { uid } from "@/lib/utils";

/**
 * Mode live : simule l'activité de l'IA pendant une démo en rendez-vous.
 * Chaque tick applique un vrai changement dans les données (agenda, devis, messages).
 */
let n = 0;

export function tickLive(): { title: string; text: string } | null {
  const d = getDemo();
  const kind = n++ % 5;
  const rand = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

  if (kind === 0) {
    // Appel entrant → RDV posé
    const p = rand(d.patients);
    const motif = rand(MOTIFS.filter((m) => m.online));
    const slot = firstSlots(d, p.practitionerId, motif.duration, 1)[0];
    if (!slot) return null;
    const when = `${slot.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric" })} à ${slot.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`;
    addAppointment({ patientId: p.id, practitionerId: p.practitionerId, start: slot.toISOString(), duration: motif.duration, motif: motif.label, status: "confirme", source: "telephone_ia" }, "Secrétariat IA");
    addCall({
      at: new Date().toISOString(),
      callerName: `${p.firstName} ${p.lastName}`,
      patientId: p.id,
      phone: p.phone,
      durationSec: 70 + Math.floor(Math.random() * 60),
      outcome: "rdv_pris",
      summary: `${p.firstName} ${p.lastName} : « ${motif.label} », RDV posé ${when}.`,
      transcript: [
        { who: "ia", text: "Cabinet Dentaire des Brotteaux, bonjour ! Comment puis-je vous aider ?" },
        { who: "patient", text: `Bonjour, c'est ${p.firstName} ${p.lastName}, je voudrais un rendez-vous pour ${motif.label.toLowerCase()}.` },
        { who: "ia", text: `Bien sûr. Je vous propose ${when}. Cela vous convient ?` },
        { who: "patient", text: "Parfait." },
        { who: "ia", text: "C'est noté, vous recevez un SMS de confirmation. Bonne journée !" },
      ],
      outOfHours: false,
    });
    return { title: "📞 Appel traité par l'IA", text: `${p.firstName} ${p.lastName} · ${motif.label} · RDV ${when}` };
  }

  if (kind === 1) {
    // Réponse OUI à un rappel
    const now = Date.now();
    const target = d.appointments.find((a) => a.status === "a_confirmer" && new Date(a.start).getTime() > now);
    if (!target) return null;
    const name = patientName(d, target.patientId);
    update((s) => ({
      ...s,
      appointments: s.appointments.map((a) => (a.id === target.id ? { ...a, status: "confirme", confirmedBySms: true, reminderSent: true } : a)),
      messages: [{ id: uid("m"), at: new Date().toISOString(), patientId: target.patientId, channel: "sms", kind: "rappel", body: `Rappel de votre RDV « ${target.motif} ». Répondez OUI pour confirmer.`, status: "repondu", reply: "OUI" }, ...s.messages],
    }));
    logActivity("sms", "Rappels", `${name} a confirmé son RDV par SMS (« OUI »)`);
    return { title: "✅ RDV confirmé par SMS", text: `${name} · ${target.motif} · ${new Date(target.start).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric" })}` };
  }

  if (kind === 2) {
    // Devis consulté ou signé
    const open = d.quotes.filter((q) => q.status === "relance" || q.status === "presente");
    const q = rand(open);
    if (!q) return null;
    const name = patientName(d, q.patientId);
    if (Math.random() < 0.5) {
      update((s) => ({ ...s, quotes: s.quotes.map((x) => (x.id === q.id ? { ...x, status: "signe", signedAt: new Date().toISOString(), viewedAt: x.viewedAt ?? new Date().toISOString() } : x)) }));
      const total = q.lines.reduce((a, l) => a + l.amount, 0);
      logActivity("devis", "Devis", `${name} a signé « ${q.title} » en ligne (${total.toLocaleString("fr-FR")} €)`);
      return { title: "✍️ Devis signé en ligne", text: `${name} · ${q.title} · ${total.toLocaleString("fr-FR")} €` };
    }
    update((s) => ({ ...s, quotes: s.quotes.map((x) => (x.id === q.id ? { ...x, viewedAt: new Date().toISOString() } : x)) }));
    logActivity("devis", "Devis", `${name} vient d'ouvrir son devis « ${q.title} »`);
    return { title: "👀 Devis consulté", text: `${name} regarde « ${q.title} » — relance programmée demain` };
  }

  if (kind === 3) {
    // Réservation en ligne
    const p = rand(d.patients);
    const motif = rand(MOTIFS.filter((m) => m.online));
    const slot = firstSlots(d, p.practitionerId, motif.duration, 2)[1];
    if (!slot) return null;
    addAppointment({ patientId: p.id, practitionerId: p.practitionerId, start: slot.toISOString(), duration: motif.duration, motif: motif.label, status: "confirme", source: "en_ligne" }, "RDV en ligne");
    return { title: "🗓️ RDV réservé en ligne", text: `${p.firstName} ${p.lastName} · ${motif.label} · ${slot.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric" })} ${slot.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}` };
  }

  // Nouvel avis
  const authors = ["Julie V.", "Marc D.", "Amandine R.", "Yassine K.", "Élodie P."];
  const author = rand(authors);
  update((s) => ({
    ...s,
    reviews: [
      {
        id: uid("r"),
        author,
        rating: 5,
        text: "Accueil au top, rendez-vous trouvé très vite et rappel par SMS la veille. Merci !",
        at: new Date().toISOString(),
        suggestedReply: `Merci beaucoup ${author.split(" ")[0]} pour votre message ! Toute l'équipe est ravie de vous avoir accueilli(e). À bientôt au cabinet.`,
      },
      ...s.reviews,
    ],
  }));
  logActivity("avis", "Avis Google", `Nouvel avis 5★ de ${author} — réponse proposée`);
  return { title: "⭐ Nouvel avis Google 5★", text: `${author} — réponse rédigée, à valider` };
}
