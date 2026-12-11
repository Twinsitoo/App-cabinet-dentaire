"use client";

import { useSyncExternalStore } from "react";
import { buildSeed, DATA_VERSION, quoteTotal } from "./seed";
import type { Activity, ActivityKind, Appointment, ApptStatus, Call, DemoData, OutMessage, Patient, Quote } from "./types";
import { uid } from "@/lib/utils";
import { AUTOMATIONS } from "./automations";

/**
 * Store de la démo : tout vit dans le navigateur (localStorage), rien n'est envoyé.
 * Les onglets ouverts se synchronisent entre eux : réserver sur /rdv met l'agenda à jour en direct.
 */
const KEY = "twinia-dentaire-demo";

let state: DemoData | null = null;
const listeners = new Set<() => void>();

function load(): DemoData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoData;
      // Données régénérées chaque jour pour que l'agenda reste centré sur aujourd'hui.
      const sameDay = new Date(parsed.seededAt).toDateString() === new Date().toDateString();
      if (parsed.version === DATA_VERSION && sameDay) return parsed;
    }
  } catch {
    /* données illisibles : on repart de zéro */
  }
  const fresh = buildSeed();
  persist(fresh);
  return fresh;
}

function persist(d: DemoData) {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch {
    /* quota ou navigation privée : la démo continue en mémoire */
  }
}

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY && e.newValue) {
      try {
        state = JSON.parse(e.newValue);
        emit();
      } catch {
        /* ignore */
      }
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): DemoData {
  if (!state) state = load();
  return state;
}

export const getDemo = getSnapshot;

export function useDemo(): DemoData | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}

export function update(fn: (d: DemoData) => DemoData) {
  const next = fn(getSnapshot());
  state = next;
  persist(next);
  emit();
}

export function resetDemo() {
  state = buildSeed();
  persist(state);
  emit();
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

function withActivity(d: DemoData, kind: ActivityKind, agent: string, text: string): DemoData {
  const a: Activity = { id: uid("act"), at: new Date().toISOString(), kind, agent, text };
  return { ...d, activity: [a, ...d.activity].slice(0, 60) };
}

function withRun(d: DemoData, key: string, detail: string): DemoData {
  return { ...d, runs: [{ id: uid("run"), key, at: new Date().toISOString(), status: "ok" as const, detail }, ...d.runs].slice(0, 500) };
}

export const patientName = (d: DemoData, id?: string) => {
  const p = d.patients.find((x) => x.id === id);
  return p ? `${p.firstName} ${p.lastName}` : "Patient";
};

export function addPatient(p: Omit<Patient, "id" | "createdAt">): Patient {
  const patient: Patient = { ...p, id: uid("pt"), createdAt: new Date().toISOString() };
  update((d) => ({ ...d, patients: [patient, ...d.patients] }));
  return patient;
}

export function findOrCreatePatient(input: { firstName: string; lastName: string; phone: string; email: string }, source: Patient["source"]): Patient {
  const d = getSnapshot();
  const norm = (s: string) => s.replace(/\D/g, "");
  const existing = d.patients.find((p) => (input.phone && norm(p.phone) === norm(input.phone)) || (p.firstName.toLowerCase() === input.firstName.toLowerCase() && p.lastName.toLowerCase() === input.lastName.toLowerCase()));
  if (existing) return existing;
  return addPatient({
    ...input,
    birthYear: 1985,
    mutuelle: "À renseigner",
    practitionerId: "p1",
    lastVisit: null,
    recallDue: null,
    source,
    tags: ["Nouveau patient"],
    notes: "",
    smsOptIn: true,
  });
}

export function addAppointment(a: Omit<Appointment, "id" | "reminderSent" | "confirmedBySms">, agent = "Agenda"): Appointment {
  const appt: Appointment = { ...a, id: uid("a"), reminderSent: false, confirmedBySms: false };
  update((d) => {
    const when = new Date(a.start);
    const label = `${when.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "short" })} à ${when.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`;
    let next: DemoData = { ...d, appointments: [...d.appointments, appt] };
    next = withActivity(next, "rdv", agent, `RDV « ${a.motif} » pour ${patientName(d, a.patientId)} le ${label}`);
    const msg: OutMessage = {
      id: uid("m"),
      at: new Date().toISOString(),
      patientId: a.patientId,
      channel: "sms",
      kind: "confirmation",
      body: `Cabinet des Brotteaux : votre RDV « ${a.motif} » est confirmé le ${label}. Répondez ANNULER si besoin.`,
      status: "delivre",
    };
    next = { ...next, messages: [msg, ...next.messages] };
    return withRun(next, a.source === "en_ligne" ? "rdv_en_ligne" : a.source === "telephone_ia" ? "secretariat" : "rappels", `RDV créé pour ${patientName(d, a.patientId)}`);
  });
  return appt;
}

export function setApptStatus(id: string, status: ApptStatus) {
  update((d) => {
    const a = d.appointments.find((x) => x.id === id);
    if (!a) return d;
    let next = { ...d, appointments: d.appointments.map((x) => (x.id === id ? { ...x, status } : x)) };
    if (status === "annule" || status === "absent") {
      next = withActivity(next, "rdv", "Agenda", `${status === "annule" ? "Annulation" : "Absence"} de ${patientName(d, a.patientId)} : créneau proposé à la liste d'attente`);
    }
    return next;
  });
}

export function moveAppointment(id: string, start: string, practitionerId?: string) {
  update((d) => ({ ...d, appointments: d.appointments.map((x) => (x.id === id ? { ...x, start, practitionerId: practitionerId ?? x.practitionerId } : x)) }));
}

/** Un créneau libéré est proposé au premier patient compatible de la liste d'attente. */
export function fillFromWaitlist(apptId: string): string | null {
  const d = getSnapshot();
  const a = d.appointments.find((x) => x.id === apptId);
  if (!a) return null;
  const candidate = d.waitlist.find((w) => w.practitionerId === a.practitionerId) ?? d.waitlist[0];
  if (!candidate) return null;
  const name = patientName(d, candidate.patientId);
  update((s) => {
    const replacement: Appointment = {
      id: uid("a"),
      patientId: candidate.patientId,
      practitionerId: a.practitionerId,
      start: a.start,
      duration: a.duration,
      motif: candidate.motif,
      status: "confirme",
      source: "liste_attente",
      reminderSent: true,
      confirmedBySms: true,
    };
    let next: DemoData = {
      ...s,
      appointments: [...s.appointments.map((x) => (x.id === apptId ? { ...x, status: "annule" as const } : x)), replacement],
      waitlist: s.waitlist.filter((w) => w.id !== candidate.id),
      messages: [
        { id: uid("m"), at: new Date().toISOString(), patientId: candidate.patientId, channel: "sms" as const, kind: "liste_attente" as const, body: `Un créneau s'est libéré le ${new Date(a.start).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric" })} à ${new Date(a.start).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}. Répondez OUI pour le prendre.`, status: "repondu" as const, reply: "OUI" },
        ...s.messages,
      ],
    };
    next = withActivity(next, "rdv", "Liste d'attente", `Créneau libéré repris par ${name} (réponse OUI au SMS en 4 min)`);
    return withRun(next, "liste_attente", `Créneau repris par ${name}`);
  });
  return name;
}

export function addCall(c: Omit<Call, "id">) {
  update((d) => withRun(withActivity({ ...d, calls: [{ ...c, id: uid("c") }, ...d.calls] }, "appel", "Secrétariat IA", c.summary), "secretariat", c.summary));
}

/* ---- Devis ---- */
export function followUpQuote(id: string, channel: "sms" | "email" | "appel_ia", text: string, auto = false) {
  update((d) => {
    const q = d.quotes.find((x) => x.id === id);
    if (!q) return d;
    let next: DemoData = {
      ...d,
      quotes: d.quotes.map((x) => (x.id === id ? { ...x, status: x.status === "presente" ? "relance" : x.status, followUps: [...x.followUps, { at: new Date().toISOString(), channel, text, auto }] } : x)),
      messages: channel === "appel_ia" ? d.messages : [{ id: uid("m"), at: new Date().toISOString(), patientId: q.patientId, channel, kind: "relance_devis" as const, body: text, status: "delivre" as const }, ...d.messages],
    };
    next = withActivity(next, "devis", "Relance devis", `Relance ${channel === "appel_ia" ? "par appel IA" : channel === "sms" ? "par SMS" : "par email"} : « ${q.title} » (${patientName(d, q.patientId)})`);
    return withRun(next, "devis", `Relance ${q.title}`);
  });
}

export function setQuoteStatus(id: string, status: Quote["status"], extra?: Partial<Quote>) {
  update((d) => {
    const q = d.quotes.find((x) => x.id === id);
    if (!q) return d;
    let next: DemoData = {
      ...d,
      quotes: d.quotes.map((x) => (x.id === id ? { ...x, status, signedAt: status === "signe" ? new Date().toISOString() : x.signedAt, ...extra } : x)),
    };
    if (status === "signe") next = withActivity(next, "devis", "Devis", `${patientName(d, q.patientId)} a signé « ${q.title} » (${quoteTotal(q).toLocaleString("fr-FR")} €)`);
    return next;
  });
}

export function markQuoteViewed(id: string) {
  update((d) => ({ ...d, quotes: d.quotes.map((x) => (x.id === id && !x.viewedAt ? { ...x, viewedAt: new Date().toISOString() } : x)) }));
}

export function addQuote(q: Omit<Quote, "id" | "createdAt" | "followUps" | "status">) {
  const quote: Quote = { ...q, id: uid("d"), createdAt: new Date().toISOString(), followUps: [], status: "presente" };
  update((d) => withActivity({ ...d, quotes: [quote, ...d.quotes] }, "devis", "Devis", `Devis « ${q.title} » envoyé par SMS à ${patientName(d, q.patientId)}`));
  return quote;
}

/* ---- Avis, mails, messages ---- */
export function replyReview(id: string, reply: string) {
  update((d) => withActivity({ ...d, reviews: d.reviews.map((r) => (r.id === id ? { ...r, reply } : r)) }, "avis", "Avis Google", "Réponse publiée sur un avis Google"));
}

export function setMailStatus(id: string, status: "envoye" | "archive", draft?: string) {
  update((d) => {
    const m = d.inbox.find((x) => x.id === id);
    let next = { ...d, inbox: d.inbox.map((x) => (x.id === id ? { ...x, status, draft: draft ?? x.draft } : x)) };
    if (m && status === "envoye") next = withActivity(next, "mail", "Assistant mails", `Réponse envoyée à ${m.from} : « ${m.subject} »`);
    return next;
  });
}

export function sendCampaign(patientIds: string[], kind: OutMessage["kind"], body: (p: Patient) => string) {
  update((d) => {
    const msgs: OutMessage[] = patientIds.map((id) => {
      const p = d.patients.find((x) => x.id === id)!;
      return { id: uid("m"), at: new Date().toISOString(), patientId: id, channel: "sms", kind, body: body(p), status: "delivre" };
    });
    const next = withActivity({ ...d, messages: [...msgs, ...d.messages] }, "sms", "Rappels", `${msgs.length} rappel(s) de contrôle envoyé(s)`);
    return withRun(next, "controles", `${msgs.length} SMS envoyés`);
  });
}

export function toggleAutomation(key: string, on: boolean) {
  update((d) => ({ ...d, automations: { ...d.automations, [key]: on } }));
}

export function runAutomation(key: string) {
  const def = AUTOMATIONS.find((a) => a.key === key);
  update((d) => withRun(withActivity(d, "auto", def?.name ?? key, `Exécution manuelle : ${def?.gain ?? ""}`), key, "Exécution manuelle"));
}

export function logActivity(kind: ActivityKind, agent: string, text: string) {
  update((d) => withActivity(d, kind, agent, text));
}
