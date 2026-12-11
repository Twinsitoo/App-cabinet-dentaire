"use client";

import { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { toast } from "sonner";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";

export const LEADS_KEY = "twinia-dentaire-leads";

/** Garde une copie locale de chaque demande : sur le terrain, rien n'est perdu même sans réseau. */
export function saveLeadLocally(lead: Record<string, unknown>) {
  try {
    const list = JSON.parse(localStorage.getItem(LEADS_KEY) || "[]");
    list.unshift({ ...lead, savedAt: new Date().toISOString() });
    localStorage.setItem(LEADS_KEY, JSON.stringify(list.slice(0, 500)));
  } catch {
    /* ignore */
  }
}

export async function submitLead(lead: Record<string, unknown>) {
  saveLeadLocally(lead);
  try {
    const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(lead) });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || "Erreur");
    return true;
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    if (msg && !msg.includes("fetch")) {
      toast.error(msg);
      return false;
    }
    toast.message("Hors connexion : la demande est gardée sur cet appareil.");
    return true;
  }
}

export function ContactForm({ source = "site" }: { source?: string }) {
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    setBusy(true);
    const ok = await submitLead({ ...data, type: "demo", source });
    setBusy(false);
    if (ok) setSent(true);
  }

  if (sent)
    return (
      <div className="flex flex-col items-center gap-3 rounded-3xl border border-line bg-white p-10 text-center">
        <CheckCircle2 className="size-12 text-brand" />
        <p className="text-xl font-bold text-ink">Merci, c&apos;est noté !</p>
        <p className="max-w-sm text-sm text-ink-2">On vous rappelle sous 24 h ouvrées pour caler 30 minutes de démo sur votre cabinet, aux horaires qui vous arrangent (pause déjeuner ou fin de journée).</p>
      </div>
    );

  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-3xl border border-line bg-white p-6 sm:grid-cols-2 sm:p-8">
      <Field label="Cabinet">
        <Input name="cabinet" placeholder="Cabinet dentaire du Parc" required />
      </Field>
      <Field label="Votre nom">
        <Input name="name" placeholder="Dr Martin" required />
      </Field>
      <Field label="Fonction">
        <Select name="role" defaultValue="Praticien titulaire">
          <option>Praticien titulaire</option>
          <option>Praticien associé</option>
          <option>Assistante / secrétaire</option>
          <option>Directeur de centre</option>
          <option>Autre</option>
        </Select>
      </Field>
      <Field label="Ville">
        <Input name="city" placeholder="Lyon" />
      </Field>
      <Field label="Téléphone">
        <Input name="phone" type="tel" placeholder="06 00 00 00 00" />
      </Field>
      <Field label="Email">
        <Input name="email" type="email" placeholder="contact@cabinet.fr" />
      </Field>
      <div className="sm:col-span-2">
        <Field label="Ce qui vous ferait gagner le plus de temps (facultatif)">
          <Textarea name="message" placeholder="Le téléphone pendant les soins, les devis qui ne reviennent pas…" />
        </Field>
      </div>
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-ink-3">Vos coordonnées servent uniquement à vous recontacter au sujet de cette demande.</p>
        <Button type="submit" size="lg" icon={Send} disabled={busy}>
          {busy ? "Envoi…" : "Réserver ma démo"}
        </Button>
      </div>
    </form>
  );
}
