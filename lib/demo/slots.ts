import type { DemoData } from "./types";

export const OPENING = {
  weekday: [
    [8 * 60 + 30, 12 * 60 + 30],
    [14 * 60, 19 * 60],
  ] as [number, number][],
  saturday: [[9 * 60, 13 * 60]] as [number, number][],
};

/** Plage gardée chaque jour de semaine pour les urgences (minutes depuis minuit). */
export const URGENT_SLOT = [11 * 60 + 30, 12 * 60] as const;

export const DAY_START = 8 * 60;
export const DAY_END = 19 * 60 + 30;

export function blocksFor(date: Date): [number, number][] {
  const dow = date.getDay();
  if (dow === 0) return [];
  return dow === 6 ? OPENING.saturday : OPENING.weekday;
}

/** Créneaux réellement libres pour un praticien, sur les prochains jours ouvrés. */
export function freeSlots(d: DemoData, practitionerId: string, duration: number, opts: { days?: number; from?: Date; step?: number; max?: number; urgent?: boolean } = {}) {
  const { days = 10, step = 15, max = 200 } = opts;
  const from = opts.from ?? new Date();
  const out: Date[] = [];
  const busy = d.appointments
    .filter((a) => a.practitionerId === practitionerId && a.status !== "annule")
    .map((a) => [new Date(a.start).getTime(), new Date(a.start).getTime() + a.duration * 60000] as const);
  const earliest = from.getTime() + 60 * 60000; // au moins 1 h de délai
  for (let i = 0; i <= days && out.length < max; i++) {
    const day = new Date(from);
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() + i);
    for (const [s, e] of blocksFor(day)) {
      for (let t = s; t + duration <= e; t += step) {
        const start = new Date(day);
        start.setHours(Math.floor(t / 60), t % 60, 0, 0);
        const st = start.getTime();
        const en = st + duration * 60000;
        if (st < earliest) continue;
        if (busy.some(([bs, be]) => st < be && en > bs)) continue;
        const weekday = day.getDay() !== 6;
        const overlapsUrgent = weekday && t < URGENT_SLOT[1] && t + duration > URGENT_SLOT[0];
        // Urgence : la plage réservée, sinon n'importe quel trou le jour même ou le samedi.
        const sameDayAsFrom = day.toDateString() === from.toDateString();
        if (opts.urgent ? weekday && !sameDayAsFrom && t !== URGENT_SLOT[0] : overlapsUrgent) continue;
        out.push(start);
        if (out.length >= max) break;
      }
    }
  }
  return out;
}

export function firstSlots(d: DemoData, practitionerId: string, duration: number, count = 3, urgent = false) {
  const all = freeSlots(d, practitionerId, duration, { days: 7, step: 15, urgent });
  // Espacer les propositions : pas deux créneaux le même demi-jour.
  const picked: Date[] = [];
  for (const s of all) {
    if (picked.some((p) => p.toDateString() === s.toDateString() && (p.getHours() < 13) === (s.getHours() < 13))) continue;
    picked.push(s);
    if (picked.length >= count) break;
  }
  return picked;
}
