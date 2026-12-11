import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const eur = (n: number, digits = 0) =>
  n.toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: digits, minimumFractionDigits: digits });

export const num = (n: number, digits = 0) => n.toLocaleString("fr-FR", { maximumFractionDigits: digits });

export const pct = (n: number, digits = 0) => `${num(n, digits)} %`;

const DAY = 86_400_000;
export const startOfDay = (d: Date | number) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
export const addDays = (d: Date | number, n: number) => new Date(new Date(d).getTime() + n * DAY);
export const sameDay = (a: Date | string, b: Date | string) => startOfDay(new Date(a)).getTime() === startOfDay(new Date(b)).getTime();

export function fmtTime(d: string | Date) {
  return new Date(d).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}
export function fmtDate(d: string | Date, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) {
  return new Date(d).toLocaleDateString("fr-FR", opts);
}
export function fmtDateLong(d: string | Date) {
  return new Date(d).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
}
export function fmtRelative(d: string | Date) {
  const diff = Date.now() - new Date(d).getTime();
  const abs = Math.abs(diff);
  const fut = diff < 0;
  const m = Math.round(abs / 60000);
  if (m < 1) return "à l'instant";
  if (m < 60) return fut ? `dans ${m} min` : `il y a ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return fut ? `dans ${h} h` : `il y a ${h} h`;
  const j = Math.round(h / 24);
  if (j < 31) return fut ? `dans ${j} j` : `il y a ${j} j`;
  const mo = Math.round(j / 30);
  return fut ? `dans ${mo} mois` : `il y a ${mo} mois`;
}
export function daysBetween(a: string | Date, b: string | Date) {
  return Math.round((startOfDay(new Date(b)).getTime() - startOfDay(new Date(a)).getTime()) / DAY);
}

export function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;
}

export function initials(name: string) {
  return name
    .replace(/^Dr\.?\s+/i, "")
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
