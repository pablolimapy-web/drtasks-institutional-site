"use client";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Vapi from "@vapi-ai/web";
import { homeCommercialModules, type HomeCommercialModuleId } from "@/lib/homeCommercialNarrative";
import { homeModuleDetails } from "@/lib/homeModuleDetails";
import { moduleFromIntent, resolveModule } from "@/lib/evaModuleIntent";
import { EvaMark } from "./EvaMark";
import styles from "./EvaCallWidget.module.css";

// The module demos are heavy: load them only when Eva actually shows one.
const EvaModuleStage = dynamic(() => import("./EvaModuleStage").then((mod) => mod.EvaModuleStage), { ssr: false });

type WidgetOrigin = "float" | "hero" | "header" | "final" | "external";
type WidgetMode = "call" | "chat";
type CallState = "idle" | "permission" | "calling" | "connected" | "ended" | "error" | "chat";
type TranscriptRole = "assistant" | "user";

type TranscriptLine = {
  id: string;
  role: TranscriptRole;
  text: string;
};

type LeadData = {
  name: string;
  segment: string;
  whatsapp: string;
  bestTime: string;
  intent?: "red" | "yellow" | "green";
};

type RuntimeConfig = {
  tenantId?: string;
  agentName?: string;
  primaryColor?: string;
  position?: "right" | "left";
  mode?: WidgetMode;
  textFallback?: boolean;
  launcherText?: string;
  publicKey?: string;
  assistantId?: string;
};

type VapiMessage = {
  type?: string;
  role?: string;
  transcript?: string;
  transcriptType?: string;
  toolCallList?: Array<{
    function?: { name?: string; arguments?: unknown };
    name?: string;
    arguments?: unknown;
  }>;
  toolCalls?: Array<{
    function?: { name?: string; arguments?: unknown };
    name?: string;
    arguments?: unknown;
  }>;
};

type Handoff = { nome: string; motivo: string };

// Team WhatsApp (digits only, with country code). Empty → hand-off falls back to /demo.
const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_EVA_WHATSAPP_NUMBER || "").replace(/\D/g, "");
const HANDOFF_PATTERN = /(atendente|humano|pessoa|algu[eé]m da equipe|whats|zap|suporte|falar com (o )?comercial)/i;

// Turns http(s) URLs in Eva's replies into links.
function linkify(text: string) {
  return text.split(/(https?:\/\/[^\s)]+)/g).map((part, i) =>
    /^https?:\/\//.test(part)
      ? <a key={i} href={part.replace(/[.,;!?]+$/, "")} target="_blank" rel="noopener noreferrer">{part}</a>
      : part,
  );
}

type ModuleId = HomeCommercialModuleId;

function moduleLabel(id: ModuleId) {
  return homeCommercialModules.find((item) => item.id === id)?.label ?? "FluxOS";
}

function whatsappUrl(handoff: Handoff) {
  const parts = ["Olá! Vim pelo site do DR TASKS (conversa com a Eva)."];
  if (handoff.nome) parts.push(`Nome: ${handoff.nome}.`);
  if (handoff.motivo) parts.push(`Assunto: ${handoff.motivo}.`);
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(parts.join(" "))}`;
}

type DataLayerWindow = Window & {
  dataLayer?: Array<Record<string, unknown>>;
  DrTasksWidget?: RuntimeConfig & {
    open?: (origin?: WidgetOrigin) => void;
    close?: () => void;
  };
};

const envConfig: Required<Pick<RuntimeConfig, "tenantId" | "agentName" | "primaryColor" | "position" | "mode" | "textFallback" | "launcherText">> & Pick<RuntimeConfig, "publicKey" | "assistantId"> = {
  tenantId: process.env.NEXT_PUBLIC_EVA_TENANT_ID || "drtasks-site",
  agentName: process.env.NEXT_PUBLIC_EVA_AGENT_NAME || "Eva",
  primaryColor: process.env.NEXT_PUBLIC_EVA_PRIMARY_COLOR || "#1d4ed8",
  position: "right",
  mode: "call",
  textFallback: true,
  launcherText: "Falar com a Eva",
  publicKey: process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY,
  assistantId: process.env.NEXT_PUBLIC_VAPI_ASSISTANT_ID,
};

function nowId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function safeObject(value: unknown): Record<string, unknown> | null {
  if (!value) return null;
  if (typeof value === "object") return value as Record<string, unknown>;
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return typeof parsed === "object" && parsed ? parsed as Record<string, unknown> : null;
    } catch {
      return null;
    }
  }
  return null;
}

function secondsLabel(total: number) {
  const minutes = Math.floor(total / 60).toString().padStart(2, "0");
  const seconds = (total % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function pushAnalytics(event: string, payload: Record<string, unknown>) {
  if (typeof window === "undefined") return;
  const target = window as DataLayerWindow;
  target.dataLayer = target.dataLayer || [];
  target.dataLayer.push({ event, ...payload });
}

function createRingtone() {
  if (typeof window === "undefined") return () => undefined;
  const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return () => undefined;

  let stopped = false;
  const context = new AudioContextClass();
  const playPulse = () => {
    if (stopped) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(440, context.currentTime);
    oscillator.frequency.linearRampToValueAtTime(520, context.currentTime + 0.16);
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.045, context.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.32);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.34);
  };
  playPulse();
  const timer = window.setInterval(playPulse, 950);
  return () => {
    stopped = true;
    window.clearInterval(timer);
    void context.close().catch(() => undefined);
  };
}

const FALLBACK_ANSWERS: [RegExp, string][] = [
  [/(cust|pre[cç]o|valor|plano|quanto)/i, "Os valores ainda não estão publicados: os primeiros planos estão em validação. Na demonstração entendemos o tamanho da sua operação e apresentamos as condições para o seu cenário."],
  [/(construtor|obra|engenharia|reforma)/i, "Sim! O DR TASKS nasceu para operações com obras: cada OS, etapa, aprovação, pagamento e conciliação bancária fica ligada à obra de origem, com responsável e prazo visíveis."],
  [/(funciona|o que [eé]|como)/i, "O DR TASKS conecta a operação de ponta a ponta: a ordem de serviço abre o trabalho, as etapas mostram onde cada obra está, as aprovações ficam registradas e o financeiro acompanha do pedido à conciliação, tudo no mesmo rastro."],
];

function fallbackAnswer(text: string) {
  const match = FALLBACK_ANSWERS.find(([pattern]) => pattern.test(text));
  return match ? match[1] : "Boa pergunta! Para te responder com precisão, o melhor caminho é uma demonstração rápida com um especialista. Use \"Agendar demonstração\" aqui embaixo.";
}

export function EvaCallWidget() {
  const [open, setOpen] = useState(false);
  // "mini" is the small card above the launcher; "full" is the side panel.
  const [view, setView] = useState<"mini" | "full">("mini");
  const [callState, setCallState] = useState<CallState>("idle");
  const [origin, setOrigin] = useState<WidgetOrigin>("float");
  const [muted, setMuted] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [evaSpeaking, setEvaSpeaking] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [caption, setCaption] = useState("Estou pronta para entender sua operação.");
  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [lead, setLead] = useState<LeadData>({ name: "", segment: "", whatsapp: "", bestTime: "" });
  const [leadSaved, setLeadSaved] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const [chatId, setChatId] = useState<string | undefined>();
  const threadRef = useRef<HTMLDivElement>(null);
  const [handoff, setHandoff] = useState<Handoff | null>(null);
  const [demoModule, setDemoModule] = useState<ModuleId | null>(null);
  // Visitor answered (or skipped) the post-call form; independent of CRM success.
  const [leadStep, setLeadStep] = useState<"open" | "sent" | "skipped">("open");
  // Voice needs getUserMedia, which browsers only expose on HTTPS/localhost.
  const [voiceSupported, setVoiceSupported] = useState(true);
  useEffect(() => {
    setVoiceSupported(Boolean(window.isSecureContext && navigator.mediaDevices?.getUserMedia));
  }, []);

  const vapiRef = useRef<Vapi | null>(null);
  const ringtoneStopRef = useRef<(() => void) | null>(null);
  const callStartedAtRef = useRef<number | null>(null);
  const connectedAtRef = useRef<number | null>(null);
  const pendingPartialRef = useRef<string | null>(null);

  const config = useMemo(() => {
    if (typeof window === "undefined") return envConfig;
    const runtime = (window as DataLayerWindow).DrTasksWidget || {};
    return { ...envConfig, ...runtime };
  }, [open]);

  const analytics = useCallback((event: string, extra: Record<string, unknown> = {}) => {
    pushAnalytics(event, {
      tenantId: config.tenantId,
      timestamp: new Date().toISOString(),
      ...extra,
    });
  }, [config.tenantId]);

  const stopRingtone = useCallback(() => {
    ringtoneStopRef.current?.();
    ringtoneStopRef.current = null;
  }, []);

  const persistLead = useCallback(async (data: LeadData, reason: string) => {
    if (!data.name && !data.whatsapp) return;
    try {
      const response = await fetch("/api/eva/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: config.tenantId,
          source: origin,
          reason,
          lead: data,
          transcript,
          durationSeconds: elapsed,
          createdAt: new Date().toISOString(),
        }),
      });
      if (response.ok) {
        setLeadSaved(true);
        analytics("lead_captured", { intent: data.intent || "yellow" });
        if (data.bestTime) analytics("meeting_scheduled", { period: data.bestTime, contact: data.whatsapp });
      }
    } catch {
      // The visitor must never lose the conversation UI because CRM forwarding failed.
    }
  }, [analytics, config.tenantId, elapsed, origin, transcript]);

  const showModule = useCallback((id: ModuleId, source: string) => {
    setDemoModule(id);
    setView("full");
    setOpen(true);
    analytics("eva_module_demo", { module: id, source });
  }, [analytics]);

  const handleToolCalls = useCallback((message: VapiMessage) => {
    const calls = message.toolCallList || message.toolCalls || [];
    calls.forEach((call) => {
      const name = call.function?.name || call.name;
      const args = safeObject(call.function?.arguments ?? call.arguments);
      if (!args || !name) return;

      if (name === "mostrar_modulo") {
        showModule(resolveModule(args.modulo ?? args.module) ?? "fluxos", "assistant_tool");
        return;
      }

      if (name === "capture_lead" || name === "lead_captured") {
        const next: LeadData = {
          name: String(args.name || ""),
          segment: String(args.segment || ""),
          whatsapp: String(args.whatsapp || args.phone || ""),
          bestTime: String(args.bestTime || args.best_time || ""),
          intent: ["red", "yellow", "green"].includes(String(args.intent)) ? String(args.intent) as LeadData["intent"] : "yellow",
        };
        setLead(next);
        void persistLead(next, "assistant_tool");
      }

      if (name === "encaminhar_whatsapp") {
        const next: Handoff = { nome: String(args.nome || ""), motivo: String(args.motivo || "") };
        setHandoff(next);
        analytics("whatsapp_handoff", { origin: "assistant_tool" });
        const phone = String(args.telefone || "");
        if (phone || next.nome) {
          setLead((current) => {
            const merged = { ...current, name: current.name || next.nome, whatsapp: current.whatsapp || phone };
            void persistLead(merged, "whatsapp_handoff");
            return merged;
          });
        }
      }

      if (name === "meeting_scheduled") {
        const nextTime = String(args.bestTime || args.best_time || args.period || "");
        setLead((current) => {
          const next = { ...current, bestTime: nextTime };
          void persistLead(next, "meeting_tool");
          return next;
        });
      }
    });
  }, [analytics, persistLead, showModule]);

  const ensureVapi = useCallback(async () => {
    if (vapiRef.current) return vapiRef.current;
    if (!config.publicKey || !config.assistantId) {
      throw new Error("Configure NEXT_PUBLIC_VAPI_PUBLIC_KEY e NEXT_PUBLIC_VAPI_ASSISTANT_ID para ativar a Eva ao vivo.");
    }

    const client = new Vapi(config.publicKey);

    client.on("call-start", () => {
      stopRingtone();
      connectedAtRef.current = Date.now();
      setCallState("connected");
      setCaption(`Oi, eu sou a ${config.agentName}. Me conta como vocês acompanham as obras hoje.`);
      analytics("call_connected", {
        connectTimeMs: callStartedAtRef.current ? Date.now() - callStartedAtRef.current : undefined,
      });
    });

    client.on("call-end", () => {
      stopRingtone();
      setEvaSpeaking(false);
      setCallState("ended");
      analytics("call_ended", {
        duration: connectedAtRef.current ? Math.round((Date.now() - connectedAtRef.current) / 1000) : elapsed,
        endedBy: "unknown",
      });
    });

    client.on("speech-start", () => setEvaSpeaking(true));
    client.on("speech-end", () => setEvaSpeaking(false));

    client.on("message", (raw: VapiMessage) => {
      if (raw.type === "transcript" && raw.transcript && (raw.role === "assistant" || raw.role === "user")) {
        const role = raw.role as TranscriptRole;
        const text = raw.transcript.trim();
        if (!text) return;
        setCaption(text);
        if (raw.transcriptType === "partial") {
          pendingPartialRef.current = text;
        } else {
          pendingPartialRef.current = null;
          setTranscript((current) => [...current, { id: nowId(role), role, text }]);
        }
      }
      if (raw.type === "tool-calls" || raw.toolCallList || raw.toolCalls) handleToolCalls(raw);
    });

    client.on("error", (error: unknown) => {
      stopRingtone();
      if (process.env.NODE_ENV !== "production") console.warn("[Eva] call error:", error);
      setErrorMessage("Não foi possível conectar a chamada agora. Tente de novo ou continue por texto.");
      setCallState("error");
    });

    vapiRef.current = client;
    return client;
  }, [analytics, config.agentName, config.assistantId, config.publicKey, elapsed, handleToolCalls, stopRingtone]);

  const switchToText = useCallback(() => {
    stopRingtone();
    setCallState("chat");
    setCaption("Sem microfone. Podemos continuar por texto.");
    analytics("text_fallback");
  }, [analytics, stopRingtone]);

  const beginCall = useCallback(async (source: WidgetOrigin) => {
    setOrigin(source);
    setOpen(true);
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      // No microphone API here: just open the text conversation.
      setVoiceSupported(false);
      return;
    }
    setErrorMessage("");
    setShowTranscript(false);
    setMuted(false);
    setEvaSpeaking(false);
    setElapsed(0);
    setCallState("permission");
    callStartedAtRef.current = Date.now();
    connectedAtRef.current = null;
    analytics("call_started", { origin: source });
    ringtoneStopRef.current?.();
    ringtoneStopRef.current = createRingtone();

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      analytics("mic_granted");
      setCallState("calling");
      setCaption(`Chamando ${config.agentName}…`);
      const client = await ensureVapi();
      await client.start(config.assistantId || "", {
        variableValues: {
          tenantId: config.tenantId,
          source,
        },
      });
    } catch (error) {
      stopRingtone();
      const permissionDenied = error instanceof DOMException && ["NotAllowedError", "PermissionDeniedError"].includes(error.name);
      if (permissionDenied) {
        analytics("mic_denied");
        if (config.textFallback) {
          switchToText();
          return;
        }
      }
      if (process.env.NODE_ENV !== "production") console.warn("[Eva] call start error:", error);
      setErrorMessage("Não foi possível iniciar a chamada agora. Tente de novo ou continue por texto.");
      setCallState("error");
    }
  }, [analytics, config.agentName, config.assistantId, config.tenantId, config.textFallback, ensureVapi, stopRingtone, switchToText]);

  // Opens the panel on the text conversation; voice starts only from "Ligar".
  const openPanel = useCallback((source: WidgetOrigin, nextView: "mini" | "full" = "full") => {
    setOrigin(source);
    setView(nextView);
    setOpen(true);
  }, []);

  useEffect(() => {
    if (callState !== "connected") return;
    const timer = window.setInterval(() => {
      if (!connectedAtRef.current) return;
      setElapsed(Math.floor((Date.now() - connectedAtRef.current) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [callState]);

  useEffect(() => {
    const target = window as DataLayerWindow;
    const previous = target.DrTasksWidget || {};
    target.DrTasksWidget = {
      ...previous,
      open: (source: WidgetOrigin = "external") => openPanel(source),
      close: () => setOpen(false),
    };

    const clickHandler = (event: MouseEvent) => {
      const element = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-eva-trigger]");
      if (!element) return;
      event.preventDefault();
      const source = (element.dataset.evaTrigger as WidgetOrigin | undefined) || "external";
      openPanel(source);
    };
    document.addEventListener("click", clickHandler);
    return () => document.removeEventListener("click", clickHandler);
  }, [openPanel]);

  useEffect(() => () => {
    stopRingtone();
    vapiRef.current?.stop();
  }, [stopRingtone]);

  // Keep the latest message in view.
  useEffect(() => {
    const thread = threadRef.current;
    if (thread) thread.scrollTop = thread.scrollHeight;
  }, [transcript, chatBusy, errorMessage, callState]);

  const toggleMute = () => {
    const next = !muted;
    vapiRef.current?.setMuted(next);
    setMuted(next);
  };

  const requestEnd = () => {
    if (callState === "connected" && !leadSaved && (!lead.name || !lead.whatsapp)) {
      vapiRef.current?.stop();
      stopRingtone();
      setShowTranscript(false);
      setCallState("ended");
      setCaption("Antes de encerrar, deixe seu contato para continuarmos daqui.");
      analytics("call_ended", { duration: elapsed, endedBy: "visitor" });
      return;
    }
    vapiRef.current?.stop();
    stopRingtone();
    setCallState("ended");
    analytics("call_ended", { duration: elapsed, endedBy: "visitor" });
  };

  const closeWidget = () => {
    if (["permission", "calling", "connected"].includes(callState)) {
      vapiRef.current?.stop();
      analytics("call_ended", { duration: elapsed, endedBy: "visitor_close" });
    }
    stopRingtone();
    setOpen(false);
    setDemoModule(null);
    setCallState("idle");
  };

  const submitLead = async (event: FormEvent) => {
    event.preventDefault();
    setLeadStep("sent");
    await persistLead(lead, "visitor_form");
    vapiRef.current?.stop();
    setCallState("ended");
    setCaption("Perfeito. A conversa ficou registrada para o próximo contato.");
  };

  const sendChat = async (event: FormEvent) => {
    event.preventDefault();
    const text = chatInput.trim();
    if (!text || chatBusy) return;
    setChatInput("");
    await sendText(text);
  };

  const sendText = async (text: string) => {
    if (!text || chatBusy) return;
    setErrorMessage("");
    setTranscript((current) => [...current, { id: nowId("user"), role: "user", text }]);
    setChatBusy(true);
    // Open the demo right away when the visitor clearly asks to see the product,
    // instead of waiting for (or depending on) the assistant's tool call.
    const intentModule = moduleFromIntent(text);
    if (intentModule) showModule(intentModule, "visitor_intent");
    try {
      const response = await fetch("/api/eva/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: text, previousChatId: chatId, tenantId: config.tenantId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error || "A Eva não conseguiu responder agora.");
      if (data.chatId) setChatId(data.chatId);
      if (data.handoff) setHandoff({ nome: String(data.handoff.nome || ""), motivo: String(data.handoff.motivo || text) });
      const toolModule = data.show ? resolveModule(data.show.modulo) ?? "fluxos" : null;
      if (toolModule && toolModule !== intentModule) showModule(toolModule, "assistant_tool");
      const shown = toolModule ?? intentModule;
      const answer = String(
        data.response
          || (shown ? `Claro! Abri a demonstração do módulo ${moduleLabel(shown)} funcionando. Quer que eu explique alguma parte?` : "Posso continuar te ajudando por aqui."),
      );
      setCaption(answer);
      setTranscript((current) => [...current, { id: nowId("assistant"), role: "assistant", text: answer }]);
    } catch (error) {
      // Provider errors (billing, quotas, network) are not for visitors:
      // answer from the site's own copy instead.
      if (process.env.NODE_ENV !== "production") console.warn("[Eva] chat error:", error);
      const wantsHuman = HANDOFF_PATTERN.test(text);
      const answer = wantsHuman
        ? (WHATSAPP_NUMBER ? "Claro! Toque no botão abaixo para continuar com nossa equipe pelo WhatsApp." : "Claro! Toque no botão abaixo para agendar um horário com nossa equipe.")
        : intentModule
          ? `Claro! Abri a demonstração do módulo ${moduleLabel(intentModule)}. ${homeModuleDetails[intentModule].what} Dá pra trocar de módulo pelas abas da demonstração.`
          : fallbackAnswer(text);
      if (wantsHuman) {
        setHandoff({ nome: lead.name, motivo: text });
        analytics("whatsapp_handoff", { origin: "text_fallback" });
      }
      setTranscript((current) => [...current, { id: nowId("assistant"), role: "assistant", text: answer }]);
    } finally {
      setChatBusy(false);
    }
  };

  const inCall = callState === "permission" || callState === "calling" || callState === "connected";
  const needsLeadForm = callState === "ended" && leadStep === "open" && !leadSaved && (!lead.name || !lead.whatsapp);
  const callEnded = callState === "ended" || callState === "error";
  const status = callState === "permission"
    ? "Permita o microfone"
    : callState === "calling"
      ? `Chamando ${config.agentName}…`
      : callState === "connected"
        ? `Em chamada ${secondsLabel(elapsed)}`
        : callState === "chat"
          ? "Conversa por texto"
          : callState === "ended"
            ? "Chamada encerrada"
            : callState === "error"
              ? "Não foi possível conectar"
              : "Especialista IA";

  const launcherPrimary = callState === "connected"
    ? `${config.agentName} · ${secondsLabel(elapsed)}`
    : callState === "calling" || callState === "permission"
      ? `Chamando ${config.agentName}…`
      : callState === "ended"
        ? "Ligar novamente"
        : config.launcherText;

  const stageTitle = evaSpeaking
    ? `${config.agentName} está falando`
    : callState === "permission"
      ? "Vamos iniciar a conversa"
      : callState === "calling"
        ? `Chamando ${config.agentName}…`
        : callState === "connected"
          ? `Você está com a ${config.agentName}`
          : callState === "ended"
            ? "Conversa encerrada"
            : callState === "error"
              ? "Não foi possível conectar"
              : `${config.agentName}, especialista IA`;

  // Voice calls run inside the mini card; only the post-call contact form needs the panel.
  const startMiniCall = () => {
    setLeadStep("open");
    void beginCall(origin);
  };

  useEffect(() => {
    if (needsLeadForm && view === "mini") setView("full");
  }, [needsLeadForm, view]);

  return (
    <>
      {!open && <button
        type="button"
        className={`${styles.launcher} ${config.position === "left" ? styles.launcherLeft : ""} ${callState === "connected" ? styles.launcherLive : ""}`}
        style={{ "--eva-accent": config.primaryColor } as React.CSSProperties}
        onClick={() => openPanel("float", "mini")}
        aria-label={`${launcherPrimary}. Conversar com ${config.agentName}`}
      >
        <span className={styles.launcherIcon} aria-hidden="true">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
            <path d="M12 3C6.9 3 3 6.6 3 11c0 2.2 1 4.2 2.6 5.6-.2 1.5-.9 2.9-2 3.9-.2.2-.1.5.2.5 2.2 0 4-.8 5.3-1.8 1 .3 1.9.4 2.9.4 5.1 0 9-3.6 9-8s-3.9-8-9-8Z" />
          </svg>
        </span>
        <span className={styles.launcherText}>{launcherPrimary}</span>
      </button>}

      {open && view === "mini" && (
        <section
          className={`${styles.mini} ${config.position === "left" ? styles.miniLeft : ""}`}
          role="dialog"
          aria-labelledby="eva-mini-title"
          style={{ "--eva-accent": config.primaryColor } as React.CSSProperties}
        >
          <header className={styles.miniHead}>
            <div>
              <strong id="eva-mini-title">{config.agentName}</strong>
              <span>especialista Dr.Tasks</span>
            </div>
            <div className={styles.miniTools}>
              <button type="button" onClick={() => setView("full")} aria-label="Expandir" title="Expandir">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" /></svg>
              </button>
              <button type="button" onClick={closeWidget} aria-label="Fechar" title="Fechar">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
              </button>
            </div>
          </header>

          <div className={`${styles.miniMedia} ${inCall ? styles.miniMediaLive : ""}`}>
            {callState === "connected" && (
              <span className={styles.miniBadge}><i />{secondsLabel(elapsed)}</span>
            )}
            <span className={`${styles.miniOrb} ${evaSpeaking ? styles.miniOrbTalking : ""} ${callState === "calling" || callState === "permission" ? styles.miniOrbRinging : ""}`}>
              <EvaMark size={84} state={evaSpeaking ? "talking" : callState === "calling" || callState === "permission" ? "ringing" : "idle"} />
            </span>
            {inCall ? (
              <>
                <p className={styles.miniCaption} aria-live="polite">
                  {callState === "connected"
                    ? (evaSpeaking ? caption : muted ? "Microfone silenciado" : "Pode falar, estou ouvindo")
                    : callState === "permission" ? "Permita o microfone no navegador" : `Chamando ${config.agentName}…`}
                </p>
                <div className={styles.miniCallControls}>
                  <button type="button" className={`${styles.miniRound} ${muted ? styles.miniRoundOn : ""}`} onClick={toggleMute} disabled={callState !== "connected"} aria-label={muted ? "Ativar microfone" : "Silenciar microfone"} aria-pressed={muted}>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" />{muted ? <path d="M4 4l16 16" /> : null}</svg>
                  </button>
                  <button type="button" className={`${styles.miniRound} ${styles.miniHang}`} onClick={requestEnd} aria-label="Encerrar chamada">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: "rotate(135deg)" }}><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z" /></svg>
                  </button>
                </div>
              </>
            ) : voiceSupported ? (
              <button type="button" className={styles.speakNow} onClick={startMiniCall}>
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
                {callEnded ? "Ligar de novo" : "Falar agora"}
              </button>
            ) : null}
          </div>
          {callState === "ended" && !needsLeadForm && <p className={styles.miniNote}>Chamada encerrada · {secondsLabel(elapsed)}</p>}
          {errorMessage && <p className={`${styles.miniNote} ${styles.miniNoteError}`} role="status">{errorMessage}</p>}

          <div className={styles.miniActions}>
            <a href="/demo" onClick={() => analytics("mini_demo_click")}>Agendar demonstração</a>
            <button type="button" onClick={() => { setView("full"); void sendText("Como funciona o DR TASKS?"); }}>Como funciona o DR TASKS?</button>
          </div>

          <form className={styles.miniComposer} onSubmit={(event) => { setView("full"); void sendChat(event); }}>
            <input value={chatInput} onChange={(event) => setChatInput(event.target.value)} placeholder={`Pergunte à ${config.agentName}`} aria-label={`Mensagem para ${config.agentName}`} />
            {voiceSupported && (
              <button type="button" className={styles.miniMic} onClick={startMiniCall} disabled={inCall} aria-label="Falar por voz">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
              </button>
            )}
            <button type="submit" className={styles.miniSend} disabled={chatBusy || !chatInput.trim()} aria-label="Enviar">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </button>
          </form>

          <p className={styles.miniLegal}>Esta conversa pode ser registrada para melhorar o atendimento. Veja nossa <a href="/privacidade">Política de Privacidade</a>.</p>
        </section>
      )}

      {open && view === "full" && (
        <div className={`${styles.layer} ${styles.sheetLayer}`} role="presentation">
          <button className={styles.backdrop} type="button" aria-label="Fechar chamada" onClick={closeWidget} />
          <section
            className={`${styles.widget} ${styles.panel} ${styles.sheet} ${demoModule ? styles.sheetWide : ""}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="eva-widget-title"
            style={{ "--eva-accent": config.primaryColor } as React.CSSProperties}
          >
            {demoModule && (
              <EvaModuleStage
                moduleId={demoModule}
                onSelect={(id) => showModule(id, "stage_tab")}
                onClose={() => setDemoModule(null)}
              />
            )}
            <div className={styles.chatCol}>
            <header className={styles.panelHead}>
              <div className={styles.headIdentity}>
                <span className={styles.headAvatar} aria-hidden="true"><EvaMark size={40} compact state={evaSpeaking ? "talking" : "idle"} /><i /></span>
                <div>
                  <strong id="eva-widget-title">{config.agentName}</strong>
                  <span>Especialista Dr.Tasks · online</span>
                </div>
              </div>
              <div className={styles.panelTools}>
              <button type="button" className={styles.panelClose} onClick={() => setView("mini")} aria-label="Reduzir" title="Reduzir">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7" /></svg>
              </button>
              <button type="button" className={styles.panelClose} onClick={closeWidget} aria-label="Fechar" title="Fechar">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
              </button>
              </div>
            </header>

            {voiceSupported && <div className={`${styles.callBar} ${inCall ? styles.callBarLive : ""}`}>
              <span className={styles.callGlyph} aria-hidden="true">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z" />
                </svg>
              </span>
              <div className={styles.callText}>
                <strong>{inCall ? status : callState === "ended" ? "Ligação encerrada" : "Prefere falar por voz?"}</strong>
                <small>
                  {callState === "connected"
                    ? (evaSpeaking ? `${config.agentName} está falando` : "Pode falar, estou ouvindo")
                    : inCall ? "Conectando pelo navegador" : callState === "ended" ? `Duração ${secondsLabel(elapsed)}` : "Ligação pelo navegador, sem custo"}
                </small>
              </div>
              {callState === "connected" && (
                <span className={`${styles.callWave} ${evaSpeaking ? styles.callWaveTalking : ""}`} aria-hidden="true"><i /><i /><i /><i /></span>
              )}
              {inCall ? (
                <div className={styles.callActions}>
                  <button type="button" className={`${styles.roundButton} ${muted ? styles.roundButtonOn : ""}`} onClick={toggleMute} disabled={callState !== "connected"} aria-label={muted ? "Ativar microfone" : "Silenciar microfone"} aria-pressed={muted}>
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" />{muted ? <path d="M4 4l16 16" /> : null}
                    </svg>
                  </button>
                  <button type="button" className={`${styles.roundButton} ${styles.hangButton}`} onClick={requestEnd} aria-label="Encerrar chamada">
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ transform: "rotate(135deg)" }}>
                      <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z" />
                    </svg>
                  </button>
                </div>
              ) : (
                <button type="button" className={`${styles.callButton} ${callEnded ? styles.callButtonGhost : ""}`} onClick={() => { setLeadStep("open"); void beginCall(origin); }}>
                  {callState === "ended" || callState === "error" ? "Ligar de novo" : "Ligar"}
                </button>
              )}
            </div>}

            <div ref={threadRef} className={styles.thread} aria-live="polite">
                  <div className={styles.evaRow}>
                    <span className={styles.miniAvatar} aria-hidden="true"><EvaMark size={28} compact /></span>
                    <p className={styles.evaBubble}>Olá! Sou a {config.agentName}, especialista da Dr.Tasks. Me conta como funciona sua operação que eu te mostro como podemos ajudar.</p>
                  </div>
                  {!transcript.some((line) => line.role === "user") && (
                    <div className={styles.suggestions}>
                      {["Me mostra o sistema", "Como funciona o DR TASKS?", "Atende construtoras?", "Quanto custa?"].map((question) => (
                        <button key={question} type="button" onClick={() => void sendText(question)} disabled={chatBusy}>{question}</button>
                      ))}
                    </div>
                  )}
                  {callState === "permission" && <p className={styles.note}>Permita o microfone no navegador para a {config.agentName} entrar na chamada.</p>}
                  {transcript.map((line) => line.role === "user" ? (
                    <p key={line.id} className={styles.userBubble}>{line.text}</p>
                  ) : (
                    <div key={line.id} className={styles.evaRow}>
                      <span className={styles.miniAvatar} aria-hidden="true"><EvaMark size={28} compact /></span>
                      <p className={styles.evaBubble}>{linkify(line.text)}</p>
                    </div>
                  ))}
                  {chatBusy && (
                    <div className={styles.evaRow}>
                      <span className={styles.miniAvatar} aria-hidden="true"><EvaMark size={28} compact /></span>
                      <p className={`${styles.evaBubble} ${styles.typing}`} aria-label={`${config.agentName} está digitando`}><i /><i /><i /></p>
                    </div>
                  )}
                  {handoff && (
                    <div className={styles.handoffCard}>
                      <strong>Falar com a equipe</strong>
                      <p>{WHATSAPP_NUMBER ? "Continue o atendimento com uma pessoa da equipe DR TASKS." : "Agende um horário com uma pessoa da equipe DR TASKS."}</p>
                      <a
                        className={`${styles.handoffButton} ${WHATSAPP_NUMBER ? "" : styles.handoffButtonDemo}`}
                        href={WHATSAPP_NUMBER ? whatsappUrl(handoff) : "/demo"}
                        target={WHATSAPP_NUMBER ? "_blank" : undefined}
                        rel={WHATSAPP_NUMBER ? "noopener noreferrer" : undefined}
                        onClick={() => analytics("whatsapp_handoff_click")}
                      >
                        {WHATSAPP_NUMBER ? "Continuar no WhatsApp" : "Agendar com a equipe"}
                      </a>
                    </div>
                  )}
                  {leadStep === "sent" && (
                    <div className={styles.evaRow}>
                      <span className={styles.miniAvatar} aria-hidden="true"><EvaMark size={28} compact /></span>
                      <p className={styles.evaBubble}>Obrigada{lead.name ? `, ${lead.name.split(" ")[0]}` : ""}! Um especialista vai te chamar{lead.whatsapp ? ` no WhatsApp ${lead.whatsapp}` : ""} para continuar.</p>
                    </div>
                  )}
                  {needsLeadForm && (
                    <form className={styles.leadCard} onSubmit={submitLead}>
                      <div className={styles.leadHead}>
                        <span className={styles.leadIcon} aria-hidden="true">
                          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
                        </span>
                        <div>
                          <strong>Quer continuar com um especialista?</strong>
                          <p>Deixe seu contato e retomamos de onde a conversa parou.</p>
                        </div>
                      </div>
                      <label><span>Nome</span><input required autoComplete="name" value={lead.name} onChange={(e) => setLead({ ...lead, name: e.target.value })} placeholder="Seu nome" /></label>
                      <label><span>WhatsApp</span><input required type="tel" autoComplete="tel" value={lead.whatsapp} onChange={(e) => setLead({ ...lead, whatsapp: e.target.value })} inputMode="tel" placeholder="(00) 00000-0000" /></label>
                      <div className={styles.leadRow}>
                        <label><span>Segmento <em>opcional</em></span><input value={lead.segment} onChange={(e) => setLead({ ...lead, segment: e.target.value })} placeholder="Construtora…" /></label>
                        <label><span>Melhor horário <em>opcional</em></span><input value={lead.bestTime} onChange={(e) => setLead({ ...lead, bestTime: e.target.value })} placeholder="Amanhã, 10h" /></label>
                      </div>
                      <button type="submit" className={styles.leadSubmit}>Quero ser contatado</button>
                      <button type="button" className={styles.leadSkip} onClick={() => setLeadStep("skipped")}>Agora não</button>
                    </form>
                  )}
                  {errorMessage && <p className={styles.note} role="status">{errorMessage}</p>}

            </div>

            <footer className={styles.panelFoot}>
              <form className={styles.composer} onSubmit={sendChat}>
                <input value={chatInput} onChange={(event) => setChatInput(event.target.value)} placeholder={`Escreva para a ${config.agentName}…`} aria-label={`Mensagem para ${config.agentName}`} />
                <button type="submit" disabled={chatBusy || !chatInput.trim()} aria-label="Enviar">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M6 11l6-6 6 6" /></svg>
                </button>
              </form>
              <div className={styles.footMeta}>
                <a href="/demo">Agendar demonstração →</a>
                <small>Ao continuar, você aceita a <a href="/privacidade">Política de Privacidade</a>.</small>
              </div>
            </footer>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
