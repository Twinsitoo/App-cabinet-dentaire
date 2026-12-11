import { createHmac } from "node:crypto";

/**
 * Reçoit les demandes de démo et les diagnostics.
 * Si N8N_CONTACT_WEBHOOK_URL est défini, la demande est transmise au workflow n8n
 * (signée en HMAC-SHA256 avec N8N_WEBHOOK_SECRET, en-tête X-Signature), comme sur les autres projets.
 * Sinon, la demande est seulement journalisée côté serveur.
 */
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: "Requête illisible" }, { status: 400 });
  }

  const str = (k: string, max = 2000) => (typeof body[k] === "string" ? (body[k] as string).trim().slice(0, max) : "");
  const payload = {
    type: str("type", 40) || "contact",
    cabinet: str("cabinet", 160),
    name: str("name", 120),
    role: str("role", 80),
    phone: str("phone", 40),
    email: str("email", 160),
    city: str("city", 80),
    message: str("message", 4000),
    answers: typeof body.answers === "object" && body.answers ? body.answers : undefined,
    estimate: typeof body.estimate === "number" ? body.estimate : undefined,
    source: str("source", 80) || "site",
    receivedAt: new Date().toISOString(),
  };

  if (!payload.cabinet && !payload.name) return Response.json({ ok: false, error: "Indiquez au moins le cabinet ou votre nom." }, { status: 422 });
  if (!payload.phone && !payload.email) return Response.json({ ok: false, error: "Un téléphone ou un email est nécessaire pour vous recontacter." }, { status: 422 });
  if (str("website")) return Response.json({ ok: true }); // pot de miel anti-robots

  const url = process.env.N8N_CONTACT_WEBHOOK_URL;
  if (!url) {
    console.log("[contact] demande reçue (pas de webhook configuré)", payload.type, payload.cabinet);
    return Response.json({ ok: true, forwarded: false });
  }

  const raw = JSON.stringify(payload);
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (process.env.N8N_WEBHOOK_SECRET) headers["X-Signature"] = createHmac("sha256", process.env.N8N_WEBHOOK_SECRET).update(raw).digest("hex");
  try {
    const res = await fetch(url, { method: "POST", headers, body: raw, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return Response.json({ ok: true, forwarded: true });
  } catch (e) {
    console.error("[contact] échec du transfert n8n", e);
    return Response.json({ ok: true, forwarded: false });
  }
}
