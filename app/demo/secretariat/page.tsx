"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Bot, CalendarCheck, Clock, Headphones, Mic, Moon, Phone, PhoneCall, PhoneIncoming, PhoneOff, Play, RotateCcw, Send, Square, User, Volume2, VolumeX, MessageCircle } from "lucide-react";
import { PageTitle } from "@/components/demo/shell";
import { WithDemo } from "@/components/demo/bits";
import { Badge, Button, Card, CardHeader, Input, Kpi, Modal, Tabs } from "@/components/ui";
import { CALL_OUTCOME } from "@/lib/demo/catalog";
import { addAppointment, addCall, findOrCreatePatient, getDemo, moveAppointment, logActivity } from "@/lib/demo/store";
import { botReply, buildScenarios, type BotState, type Scenario } from "@/lib/demo/scenarios";
import type { Call, CallOutcome, CallTurn, DemoData } from "@/lib/demo/types";
import { cn, fmtDate, fmtRelative, fmtTime, pct } from "@/lib/utils";

export default function SecretariatPage() {
  return <WithDemo>{(d) => <Secretariat d={d} />}</WithDemo>;
}

/* ---------------- Synthèse vocale (navigateur) ---------------- */
function useVoice(initial = false) {
  const [on, setOn] = useState(initial);
  const voices = useRef<SpeechSynthesisVoice[]>([]);
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const load = () => (voices.current = window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith("fr")));
    load();
    window.speechSynthesis.onvoiceschanged = load;
    return () => window.speechSynthesis.cancel();
  }, []);
  function speak(text: string, who: "ia" | "patient"): Promise<void> {
    return new Promise((resolve) => {
      if (!on || !("speechSynthesis" in window)) return resolve();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "fr-FR";
      const v = voices.current;
      const female = v.find((x) => /denise|julie|amelie|audrey|marie|female|femme|google français/i.test(x.name));
      const male = v.find((x) => /paul|henri|thomas|claude|male|homme/i.test(x.name) && x !== female);
      u.voice = (who === "ia" ? female ?? v[0] : male ?? v[1] ?? v[0]) ?? null;
      u.rate = who === "ia" ? 1.06 : 1.1;
      u.pitch = who === "ia" ? 1.05 : 0.9;
      // Certains navigateurs n'émettent jamais « onend » : on libère quand même la suite après un délai.
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(guard);
        resolve();
      };
      const guard = setTimeout(finish, 1500 + text.length * 75);
      u.onend = finish;
      u.onerror = finish;
      window.speechSynthesis.speak(u);
    });
  }
  const stop = () => "speechSynthesis" in window && window.speechSynthesis.cancel();
  return { on, setOn, speak, stop };
}

function Secretariat({ d }: { d: DemoData }) {
  const [tab, setTab] = useState<"simuler" | "essayer">("simuler");
  const [open, setOpen] = useState<Call | null>(null);
  const [filter, setFilter] = useState<CallOutcome | "tous">("tous");
  const week = Date.now() - 7 * 86_400_000;
  const calls7 = d.calls.filter((c) => new Date(c.at).getTime() > week);
  const ooh = calls7.filter((c) => c.outOfHours).length;
  const booked = calls7.filter((c) => c.outcome === "rdv_pris" || c.outcome === "urgence" || c.outcome === "rdv_deplace").length;
  const avg = calls7.length ? Math.round(calls7.reduce((s, c) => s + c.durationSec, 0) / calls7.length) : 0;
  const list = d.calls.filter((c) => filter === "tous" || c.outcome === filter).slice(0, 40);

  return (
    <>
      <PageTitle title="Secrétariat téléphonique IA" subtitle="Décroche 24h/24, même pendant les soins et la pause déjeuner. Chaque appel est résumé pour l'équipe." />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi label="Appels décrochés (7 j)" value={calls7.length} icon={PhoneIncoming} hint="100 % de décroché" />
        <Kpi label="Hors horaires / pause midi" value={ooh} icon={Moon} tone="violet" hint={`${pct(calls7.length ? (ooh / calls7.length) * 100 : 0)} des appels`} />
        <Kpi label="RDV posés par l'IA" value={booked} icon={CalendarCheck} tone="sky" hint="sans intervention de l'équipe" />
        <Kpi label="Durée moyenne" value={`${Math.floor(avg / 60)} min ${String(avg % 60).padStart(2, "0")}`} icon={Clock} tone="amber" hint="attente : 0 seconde" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1.25fr_1fr] [&>*]:min-w-0">
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
            <div>
              <h3 className="text-[15px] font-bold text-ink">Écouter l&apos;assistante</h3>
              <p className="text-xs text-ink-3">Les appels mettent réellement à jour l&apos;agenda de la démo.</p>
            </div>
            <Tabs value={tab} onChange={setTab} items={[{ value: "simuler", label: "Appels types", icon: Play }, { value: "essayer", label: "Essayez vous-même", icon: MessageCircle }]} />
          </div>
          {tab === "simuler" ? <Simulator d={d} /> : <TryIt />}
        </Card>

        <Card className="self-start">
          <CardHeader title="Journal des appels" subtitle="Résumé, transcription et action réalisée" icon={Headphones} />
          <div className="border-b border-line px-4 py-2">
            <div className="scrollbar-none flex gap-1 overflow-x-auto">
              {(["tous", "rdv_pris", "urgence", "rdv_deplace", "info", "message", "transfere"] as const).map((k) => (
                <button key={k} onClick={() => setFilter(k)} className={cn("shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold", filter === k ? "bg-ink text-white" : "text-ink-2 hover:bg-slate-100")}>
                  {k === "tous" ? "Tous" : CALL_OUTCOME[k].label}
                </button>
              ))}
            </div>
          </div>
          <ul className="max-h-[640px] divide-y divide-line overflow-y-auto">
            {list.map((c) => (
              <li key={c.id}>
                <button onClick={() => setOpen(c)} className="flex w-full items-start gap-3 px-5 py-3 text-left hover:bg-slate-50">
                  <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-700">
                    <PhoneCall className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-ink">{c.callerName}</span>
                      <Badge tone={CALL_OUTCOME[c.outcome].tone}>{CALL_OUTCOME[c.outcome].label}</Badge>
                      {c.outOfHours && <Badge tone="violet">Hors horaires</Badge>}
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-xs text-ink-2">{c.summary}</span>
                    <span className="mt-0.5 block text-[11px] text-ink-3">
                      {fmtDate(c.at, { weekday: "short", day: "numeric", month: "short" })} à {fmtTime(c.at)} · {Math.floor(c.durationSec / 60)} min {String(c.durationSec % 60).padStart(2, "0")} · {fmtRelative(c.at)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.callerName ?? ""} subtitle={open ? `${fmtDate(open.at, { weekday: "long", day: "numeric", month: "long" })} à ${fmtTime(open.at)} · ${open.phone}` : ""}>
        {open && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-teal-50 p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-teal-700">Résumé pour l&apos;équipe</p>
              <p className="mt-1 text-sm text-ink">{open.summary}</p>
            </div>
            <Transcript turns={open.transcript} />
            {open.patientId && (
              <Link href={`/demo/patients/${open.patientId}`} className="inline-flex text-sm font-semibold text-brand">Ouvrir la fiche patient →</Link>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}

function Transcript({ turns, typing }: { turns: CallTurn[]; typing?: "ia" | "patient" | null }) {
  return (
    <div className="space-y-2.5">
      {turns.map((t, i) => (
        <div key={i} className={cn("flex animate-fade-up gap-2", t.who === "patient" && "flex-row-reverse")}>
          <span className={cn("grid size-7 shrink-0 place-items-center rounded-full", t.who === "ia" ? "bg-ink text-teal-300" : "bg-slate-200 text-ink-2")}>
            {t.who === "ia" ? <Bot className="size-3.5" /> : <User className="size-3.5" />}
          </span>
          <p className={cn("max-w-[82%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed", t.who === "ia" ? "rounded-tl-sm bg-white text-ink ring-1 ring-line" : "rounded-tr-sm bg-brand text-white")}>{t.text}</p>
        </div>
      ))}
      {typing && (
        <div className={cn("flex gap-2", typing === "patient" && "flex-row-reverse")}>
          <span className={cn("grid size-7 place-items-center rounded-full", typing === "ia" ? "bg-ink text-teal-300" : "bg-slate-200 text-ink-2")}>
            {typing === "ia" ? <Bot className="size-3.5" /> : <User className="size-3.5" />}
          </span>
          <span className="flex items-center gap-1 rounded-2xl bg-white px-3.5 py-3 ring-1 ring-line">
            <span className="typing-dot size-1.5 rounded-full bg-ink-3" />
            <span className="typing-dot size-1.5 rounded-full bg-ink-3" />
            <span className="typing-dot size-1.5 rounded-full bg-ink-3" />
          </span>
        </div>
      )}
    </div>
  );
}

/* ---------------- Simulation d'appels types ---------------- */
function Simulator({ d }: { d: DemoData }) {
  const scenarios = useMemo(() => buildScenarios(d), [d]);
  const [key, setKey] = useState(scenarios[0].key);
  const [shown, setShown] = useState<CallTurn[]>([]);
  const [typing, setTyping] = useState<"ia" | "patient" | null>(null);
  const [state, setState] = useState<"idle" | "ringing" | "live" | "done">("idle");
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<Scenario | null>(null);
  const cancel = useRef(false);
  const voice = useVoice();
  const box = useRef<HTMLDivElement>(null);
  const sc = scenarios.find((s) => s.key === key)!;

  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight, behavior: "smooth" });
  }, [shown, typing]);
  useEffect(() => {
    if (state !== "live") return;
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, [state]);
  useEffect(() => () => { cancel.current = true; }, []);

  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

  async function play() {
    cancel.current = false;
    const s = buildScenarios(getDemo()).find((x) => x.key === key)!;
    setShown([]);
    setResult(null);
    setElapsed(0);
    setState("ringing");
    await wait(1400);
    if (cancel.current) return;
    setState("live");
    for (const turn of s.turns) {
      if (cancel.current) return;
      setTyping(turn.who);
      await wait(voice.on ? 500 : Math.min(2200, 600 + turn.text.length * 14));
      if (cancel.current) return;
      setTyping(null);
      setShown((x) => [...x, turn]);
      await voice.speak(turn.text, turn.who);
      await wait(voice.on ? 200 : 450);
    }
    if (cancel.current) return;
    finish(s);
  }

  function finish(s: Scenario) {
    setState("done");
    setResult(s);
    const patient = s.caller.existing ?? findOrCreatePatient({ firstName: s.caller.firstName, lastName: s.caller.lastName, phone: s.caller.phone, email: "" }, "telephone_ia");
    if (s.booking) {
      addAppointment({ patientId: patient.id, practitionerId: s.booking.practitionerId, start: s.booking.start.toISOString(), duration: s.booking.duration, motif: s.booking.motif, status: "confirme", source: "telephone_ia" }, "Secrétariat IA");
    }
    if (s.key === "decaler") {
      const next = getDemo().appointments.find((a) => a.patientId === patient.id && new Date(a.start).getTime() > Date.now());
      if (next) moveAppointment(next.id, new Date(new Date(next.start).getTime() + 7 * 86_400_000).toISOString());
      logActivity("rdv", "Liste d'attente", "Créneau libéré proposé par SMS aux 3 premiers patients de la liste d'attente");
    }
    addCall({ at: new Date().toISOString(), callerName: `${s.caller.firstName} ${s.caller.lastName}`, patientId: patient.id, phone: s.caller.phone, durationSec: 60 + s.turns.length * 12, outcome: s.outcome, summary: s.summary, transcript: s.turns, outOfHours: s.outOfHours });
    toast.success("Appel traité", { description: s.booking ? "RDV ajouté dans l'agenda + SMS de confirmation envoyé." : "Résumé transmis à l'équipe." });
  }

  function stop() {
    cancel.current = true;
    voice.stop();
    setTyping(null);
    setState("idle");
  }

  return (
    <div className="grid md:grid-cols-[230px_1fr]">
      <div className="space-y-1.5 border-b border-line p-3 md:border-b-0 md:border-r">
        {scenarios.map((s) => (
          <button
            key={s.key}
            disabled={state === "live" || state === "ringing"}
            onClick={() => { setKey(s.key); setShown([]); setResult(null); setState("idle"); }}
            className={cn("w-full rounded-xl px-3 py-2.5 text-left transition disabled:opacity-60", key === s.key ? "bg-ink text-white" : "hover:bg-slate-100")}
          >
            <span className="block text-sm font-semibold">{s.label}</span>
            <span className={cn("block text-[11px]", key === s.key ? "text-slate-300" : "text-ink-3")}>{s.hint}</span>
          </button>
        ))}
        <button onClick={() => voice.setOn(!voice.on)} className={cn("mt-2 flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold", voice.on ? "border-teal-300 bg-teal-50 text-teal-800" : "border-line text-ink-2")}>
          {voice.on ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />} Voix {voice.on ? "activée" : "coupée"}
        </button>
      </div>
      <div className="flex min-h-[520px] flex-col bg-slate-50/60">
        <div className="flex items-center gap-3 border-b border-line bg-white px-5 py-3">
          <span className={cn("grid size-10 place-items-center rounded-full", state === "live" ? "bg-teal-500 text-white" : state === "ringing" ? "animate-pulse bg-amber-400 text-white" : "bg-slate-100 text-ink-3")}>
            <Phone className="size-4.5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-ink">{sc.caller.existing ? `${sc.caller.firstName} ${sc.caller.lastName}` : "Numéro inconnu"} · {sc.caller.phone}</p>
            <p className="text-xs text-ink-3">
              {state === "idle" && "Prêt à décrocher"}
              {state === "ringing" && "Ça sonne… l'assistante décroche"}
              {state === "live" && `En ligne · ${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")}`}
              {state === "done" && "Appel terminé"}
            </p>
          </div>
          {state === "live" || state === "ringing" ? (
            <Button size="sm" variant="danger" icon={Square} onClick={stop}>Stop</Button>
          ) : (
            <Button size="sm" icon={Play} onClick={play}>{state === "done" ? "Rejouer" : "Lancer l'appel"}</Button>
          )}
        </div>
        <div ref={box} className="flex-1 overflow-y-auto p-5" style={{ maxHeight: 460 }}>
          {state === "idle" && shown.length === 0 && (
            <div className="grid h-full place-items-center py-16 text-center">
              <div>
                <PhoneIncoming className="mx-auto size-10 text-slate-300" />
                <p className="mt-3 text-sm font-semibold text-ink">Choisissez un appel type, puis lancez-le.</p>
                <p className="mx-auto mt-1 max-w-xs text-xs text-ink-3">Activez la voix pour l&apos;entendre comme au téléphone (selon les voix installées sur l&apos;appareil).</p>
              </div>
            </div>
          )}
          <Transcript turns={shown} typing={typing} />
          {result && (
            <div className="mt-5 animate-fade-up rounded-2xl border border-teal-200 bg-white p-4">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-teal-700">
                <CalendarCheck className="size-4" /> Ce que l&apos;IA a fait
              </p>
              <p className="mt-1.5 text-sm text-ink">{result.summary}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge tone={CALL_OUTCOME[result.outcome].tone}>{CALL_OUTCOME[result.outcome].label}</Badge>
                {result.booking && <Badge tone="sky">SMS de confirmation envoyé</Badge>}
                {result.outOfHours && <Badge tone="violet">Cabinet fermé : appel quand même traité</Badge>}
              </div>
              {result.booking && (
                <Link href="/demo/agenda" className="mt-3 inline-flex text-sm font-semibold text-brand">Voir le RDV dans l&apos;agenda →</Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Reconnaissance vocale (navigateur) ---------------- */
type RecResult = ArrayLike<{ transcript: string }> & { isFinal: boolean };
type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start(): void;
  abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<RecResult> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type RecognitionCtor = new () => Recognition;

function getRecognition(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/* ---------------- Essayez vous-même ---------------- */
const GREETING = "Cabinet Dentaire des Brotteaux, bonjour ! Je suis l'assistante du cabinet. Comment puis-je vous aider ?";

function TryIt() {
  const voice = useVoice(true);
  const [turns, setTurns] = useState<CallTurn[]>([{ who: "ia", text: GREETING }]);
  const [step, setStep] = useState<BotState["step"]>("start");
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const [listening, setListening] = useState(false);
  const [inCall, setInCall] = useState(false);
  const [micNote, setMicNote] = useState<string | null>(null);
  const [canListen] = useState(() => !!getRecognition());
  // Refs : les rappels de la reconnaissance vocale arrivent après coup, ils lisent l'état à jour ici.
  const turnsRef = useRef<CallTurn[]>(turns);
  const stateRef = useRef<BotState>({ step: "start" });
  const busy = useRef(false);
  const inCallRef = useRef(false);
  const recRef = useRef<Recognition | null>(null);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    box.current?.scrollTo({ top: box.current.scrollHeight, behavior: "smooth" });
  }, [turns, typing, text]);

  useEffect(
    () => () => {
      inCallRef.current = false;
      recRef.current?.abort();
    },
    [],
  );

  function push(t: CallTurn) {
    turnsRef.current = [...turnsRef.current, t];
    setTurns(turnsRef.current);
  }

  function endCall() {
    inCallRef.current = false;
    setInCall(false);
    recRef.current?.abort();
    recRef.current = null;
    setListening(false);
    voice.stop();
  }

  function listen() {
    const Ctor = getRecognition();
    if (!Ctor || busy.current) return;
    recRef.current?.abort();
    const rec = new Ctor();
    rec.lang = "fr-FR";
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    let final = "";
    let failed = false;
    rec.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) final += r[0].transcript;
        else interim += r[0].transcript;
      }
      setText((final + " " + interim).trim());
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        failed = true;
        setMicNote("Le micro est bloqué : autorisez-le dans le navigateur (icône à gauche de l'adresse), puis réessayez.");
      } else if (e.error === "audio-capture") {
        failed = true;
        setMicNote("Aucun micro détecté sur cet appareil.");
      } else if (e.error === "network") {
        failed = true;
        setMicNote("La reconnaissance vocale a besoin d'Internet. Vérifiez la connexion.");
      }
    };
    rec.onend = () => {
      recRef.current = null;
      setListening(false);
      const said = final.trim();
      if (said) send(said);
      else {
        if (!failed && inCallRef.current) setMicNote("Je n'ai rien entendu. Appuyez sur « Appeler » pour reprendre.");
        endCall();
      }
    };
    recRef.current = rec;
    setMicNote(null);
    setText("");
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  }

  async function startCall() {
    setMicNote(null);
    inCallRef.current = true;
    setInCall(true);
    if (stateRef.current.step === "done") reset();
    if (turnsRef.current.length === 1) {
      busy.current = true;
      await voice.speak(GREETING, "ia");
      busy.current = false;
    }
    if (inCallRef.current) listen();
  }

  function reset() {
    turnsRef.current = [{ who: "ia", text: GREETING }];
    setTurns(turnsRef.current);
    stateRef.current = { step: "start" };
    setStep("start");
    setText("");
  }

  function send(msg: string) {
    if (!msg.trim() || busy.current) return;
    busy.current = true;
    push({ who: "patient", text: msg });
    setText("");
    setTyping(true);
    setTimeout(async () => {
      const r = botReply(getDemo(), stateRef.current, msg);
      setTyping(false);
      push({ who: "ia", text: r.reply });
      stateRef.current = r.next;
      setStep(r.next.step);
      if (r.book) {
        const [firstName, ...rest] = r.book.name.split(/\s+/);
        const patient = findOrCreatePatient({ firstName: firstName || "Patient", lastName: rest.join(" ") || "Démo", phone: "", email: "" }, "telephone_ia");
        addAppointment({ patientId: patient.id, practitionerId: "p1", start: r.book.start, duration: 30, motif: r.book.motif, status: "confirme", source: "telephone_ia" }, "Secrétariat IA");
        addCall({ at: new Date().toISOString(), callerName: r.book.name, patientId: patient.id, phone: "—", durationSec: 90, outcome: r.book.urgent ? "urgence" : "rdv_pris", summary: `${r.book.name} : « ${r.book.motif} », RDV posé par l'assistante (essai en direct).`, transcript: turnsRef.current, outOfHours: false });
        toast.success("RDV ajouté dans l'agenda", { description: "Ouvrez l'agenda pour le voir." });
      }
      await voice.speak(r.reply, "ia");
      busy.current = false;
      if (!inCallRef.current) return;
      if (r.next.step === "done") endCall();
      else listen();
    }, 700);
  }

  const suggestions = step === "propose" ? ["Le premier", "Plutôt le deuxième"] : step === "ask_name" ? ["Julie Moreau"] : ["J'ai très mal à une dent", "Je voudrais un détartrage", "Vous êtes ouverts le samedi ?", "C'est remboursé ?", "Je dois décaler mon RDV"];

  return (
    <div className="flex min-h-[520px] flex-col bg-slate-50/60">
      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-white px-4 py-2.5">
        {inCall ? (
          <span className="flex items-center gap-2 text-xs font-semibold text-teal-800">
            <span className="size-2 animate-pulse rounded-full bg-teal-500" />
            {listening ? "À vous, l'assistante vous écoute…" : typing ? "L'assistante réfléchit…" : "L'assistante parle…"}
          </span>
        ) : (
          <span className="text-xs text-ink-3">{canListen ? "Appuyez sur « Appeler » et parlez comme au téléphone, ou tapez votre message." : "Tapez votre message comme un patient."}</span>
        )}
        <div className="ml-auto flex gap-1.5">
          <button onClick={() => voice.setOn(!voice.on)} className={cn("flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold", voice.on ? "border-teal-300 bg-teal-50 text-teal-800" : "border-line text-ink-2")}>
            {voice.on ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />} Voix
          </button>
          <button onClick={() => { endCall(); reset(); }} className="flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1 text-xs font-semibold text-ink-2 hover:text-ink">
            <RotateCcw className="size-3.5" /> Nouvel appel
          </button>
        </div>
      </div>
      <div ref={box} className="flex-1 overflow-y-auto p-5" style={{ maxHeight: 420 }}>
        <Transcript turns={turns} typing={typing ? "ia" : null} />
        {listening && text && <p className="mt-3 text-right text-sm italic text-ink-3">« {text} »</p>}
      </div>
      <div className="border-t border-line bg-white p-3">
        {micNote && <p className="mb-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">{micNote}</p>}
        <div className="scrollbar-none mb-2 flex gap-1.5 overflow-x-auto">
          {suggestions.map((s) => (
            <button key={s} onClick={() => send(s)} className="shrink-0 rounded-full border border-line px-3 py-1 text-xs font-semibold text-ink-2 hover:border-teal-300 hover:text-ink">
              {s}
            </button>
          ))}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex gap-2">
          {canListen &&
            (inCall ? (
              <Button type="button" variant="danger" icon={PhoneOff} onClick={endCall}>
                Raccrocher
              </Button>
            ) : (
              <Button type="button" icon={Mic} onClick={startCall}>
                Appeler
              </Button>
            ))}
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder={listening ? "Parlez…" : "Parlez comme un patient…"} readOnly={listening} />
          <Button type="submit" variant="secondary" icon={Send} aria-label="Envoyer" disabled={listening} />
        </form>
        <p className="mt-2 text-[11px] text-ink-3">
          Démo à règles : la voix passe par le navigateur (Chrome, Edge ou Safari). En production, l&apos;assistante répond sur votre numéro, comprend le langage naturel et suit vos consignes.
        </p>
      </div>
    </div>
  );
}
