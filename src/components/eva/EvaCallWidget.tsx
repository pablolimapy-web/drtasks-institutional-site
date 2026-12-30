"use client";

import { lockPageScroll } from "@/lib/site20Accessibility";
import { normalizeWhatsAppNumber } from "@/lib/whatsappContact";

import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Vapi from "@vapi-ai/web";
import { homeCommercialModules, type HomeCommercialModuleId } from "@/lib/homeCommercialNarrative";
import { homeModuleDetails } from "@/lib/homeModuleDetails";
import { moduleFromIntent, resolveModule } from "@/lib/evaModuleIntent";
import { EvaMark } from "./EvaMark";
import styles from "./EvaCallWidget.module.css";
import { EvaVoiceWave, EvaVoiceCaption } from "./EvaVoiceMotion";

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
  source?: "guide";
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

type Handoff = { source: "assistant" | "visitor" | "ended" };

// Team WhatsApp (digits only, with country code). Empty → hand-off falls back to /demo.
const WHATSAPP_NUMBER = normalizeWhatsAppNumber(process.env.NEXT_PUBLIC_EVA_WHATSAPP_NUMBER);
const VOICE_ENABLED = process.env.NEXT_PUBLIC_EVA_VOICE_ENABLED === "true";
const HANDOFF_PATTERN = /(atendente|humano|pessoa|algu[eé]m da equipe|whats|zap|suporte|falar com (o )?comercial)/i;

type ModuleId = HomeCommercialModuleId;

function moduleLabel(id: ModuleId) {
  return homeCommercialModules.find((item) => item.id === id)?.label ?? "FluxOS";
}

function whatsappUrl() {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Olá! Vim pelo site do DR TASKS e quero conversar com a equipe.")}`;
}

type DataLayerWindow = Window & {
  dataLayer?: Array<Record<string, unknown>>;
  DrTasksWidget?: RuntimeConfig & {
    open?: (origin?: WidgetOrigin) => void;
    close?: () => void;
  };
};

const envConfig: Required<Pick<RuntimeConfig, "tenantId" | "agentName" | "primaryColor" | "position" | "mode" | "textFallback" | "launcherText">> & Pick<RuntimeConfig, "publicKey" | "assistantId"> = {
  tenantId: "drtasks-site",
  agentName: process.env.NEXT_PUBLIC_EVA_AGENT_NAME || "Eva",
  primaryColor: process.env.NEXT_PUBLIC_EVA_PRIMARY_COLOR || "#1d4ed8",
  position: "right",
  mode: "call",
  textFallback: true,
  launcherText: "Tire dúvidas com a Eva",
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
    oscillator.frequency.setValueAtTime(425, context.currentTime);
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.linearRampToValueAtTime(0.06, context.currentTime + 0.03);
    gain.gain.setValueAtTime(0.06, context.currentTime + 0.95);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 1);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 1.02);
  };
  void context.resume().catch(() => undefined);
  playPulse();
  const timer = window.setInterval(playPulse, 1600);
  return () => {
    stopped = true;
    window.clearInterval(timer);
    void context.close().catch(() => undefined);
  };
}

const FALLBACK_ANSWERS: [RegExp, string][] = [
  [/(cust|pre[cç]o|valor|plano|quanto)/i, "Consulte os planos e as condições comerciais atualizadas em /planos. Nossa equipe pode ajudar a escolher a opção para sua operação."],
  [/(construtor|obra|engenharia|reforma)/i, "Sim! O DR TASKS nasceu para operações com obras: cada OS, etapa, aprovação, pagamento e conciliação bancária fica ligada à obra de origem, com responsável e prazo visíveis."],
  [/(funciona|o que [eé]|como)/i, "O DR TASKS conecta a operação de ponta a ponta: a ordem de serviço abre o trabalho, as etapas mostram onde cada obra está, as aprovações ficam registradas e o financeiro acompanha do pedido à conciliação, tudo no mesmo rastro."],
];

function fallbackAnswer(text: string) {
  const match = FALLBACK_ANSWERS.find(([pattern]) => pattern.test(text));
  return match ? match[1] : "Boa pergunta! Para te responder com precisão, o melhor caminho é uma demonstração rápida com um especialista. Use \"Agendar demonstração\" aqui embaixo.";
}

export function EvaCallWidget() {
  const [open, setOpen] = useState(false);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const miniRef = useRef<HTMLElement>(null);
  const fullRef = useRef<HTMLDialogElement>(null);
  const wasOpen = useRef(false);
  const [launcherReady, setLauncherReady] = useState(false);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setLauncherReady(true);
      return;
    }
    const timer = window.setTimeout(() => setLauncherReady(true), 3500);
    return () => window.clearTimeout(timer);
  }, []);
  // "mini" is the small card above the launcher; "full" is the side panel.
  const [view, setView] = useState<"mini" | "full">("mini");
  const [callState, setCallState] = useState<CallState>("idle");
  const [origin, setOrigin] = useState<WidgetOrigin>("float");
  const [muted, setMuted] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [evaSpeaking, setEvaSpeaking] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [, setCaption] = useState("Estou pronta para entender sua operação.");
  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);
  const [errorMessage, setErrorMessage] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [chatBusy, setChatBusy] = useState(false);
  const [chatId, setChatId] = useState<string | undefined>();
  const threadRef = useRef<HTMLDivElement>(null);
  const chatAbortRef = useRef<AbortController | null>(null);
  const [handoff, setHandoff] = useState<Handoff | null>(null);
  const [demoModule, setDemoModule] = useState<ModuleId | null>(null);
  // Voice needs getUserMedia, which browsers only expose on HTTPS/localhost.
  const [voiceSupported, setVoiceSupported] = useState(false);
  useEffect(() => {
    setVoiceSupported(Boolean(window.isSecureContext && navigator.mediaDevices?.getUserMedia));
  }, []);

  const vapiRef = useRef<Vapi | null>(null);
  const attemptRef = useRef(0);
  const startingRef = useRef(false);
  const connectTimeoutRef = useRef<number | null>(null);
  const volumeRef = useRef(0);
  const [voiceCaption, setVoiceCaption] = useState("");
  const ringtoneStopRef = useRef<(() => void) | null>(null);
  const callStartedAtRef = useRef<number | null>(null);
  const connectedAtRef = useRef<number | null>(null);
  const pendingPartialRef = useRef<string | null>(null);

  const config = useMemo(() => {
    if (typeof window === "undefined") return envConfig;
    const runtime = (window as DataLayerWindow).DrTasksWidget || {};
    // External launchers may customize presentation, never credentials or tenant scope.
    return { ...envConfig, ...runtime, tenantId: envConfig.tenantId, publicKey: envConfig.publicKey, assistantId: envConfig.assistantId };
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

  const showModule = useCallback((id: ModuleId, source: string) => {
    setDemoModule(id);
    setView("full");
    setOpen(true);
    analytics("eva_module_demo", { module: id, source });
  }, [analytics]);

  const handleToolCalls = useCallback((message: VapiMessage) => {
    const calls = message.toolCallList || message.toolCalls || [];
    if (!Array.isArray(calls)) return;
    calls.forEach((call) => {
      const name = call?.function?.name || call?.name;
      const args = safeObject(call?.function?.arguments ?? call?.arguments);
      if (name === "mostrar_modulo" && args) {
        const candidate = args.modulo ?? args.module;
        const module = typeof candidate === "string" && candidate.length <= 80 ? resolveModule(candidate) : null;
        if (module) showModule(module, "assistant_tool");
      }
      if (name === "encaminhar_whatsapp") {
        setHandoff({ source: "assistant" });
        setView("full");
        analytics("whatsapp_handoff", { origin: "assistant_tool" });
      }
      // Legacy lead/meeting tools deliberately ignored: no CRM or promise of a booking.
    });
  }, [analytics, showModule]);

  const clearConnectTimeout = useCallback(() => {
    if (connectTimeoutRef.current !== null) window.clearTimeout(connectTimeoutRef.current);
    connectTimeoutRef.current = null;
  }, []);

  const stopVoice = useCallback(() => {
    // Invalidate before stopping: the SDK can emit call-end during stop().
    attemptRef.current += 1;
    startingRef.current = false;
    clearConnectTimeout();
    stopRingtone();
    volumeRef.current = 0;
    window.dispatchEvent(new CustomEvent("site16:eva-voice", { detail: false }));
    const client = vapiRef.current;
    vapiRef.current = null;
    try { client?.stop(); } catch { /* Already disconnected. */ }
  }, [clearConnectTimeout, stopRingtone]);

  const ensureVapi = useCallback(async () => {
    if (!config.publicKey || !config.assistantId) {
      throw new Error("Configure NEXT_PUBLIC_VAPI_PUBLIC_KEY e NEXT_PUBLIC_VAPI_ASSISTANT_ID para ativar a Eva ao vivo.");
    }
    const client = new Vapi(config.publicKey);
    vapiRef.current = client;
    const active = () => vapiRef.current === client;
    client.on("call-start", () => {
      if (!active()) { try { client.stop(); } catch { /* Already disconnected. */ } return; }
      clearConnectTimeout();
      stopRingtone();
      connectedAtRef.current = Date.now();
      setCallState("connected");
      analytics("call_connected", {
        connectTimeMs: callStartedAtRef.current ? Date.now() - callStartedAtRef.current : undefined,
      });
    });
    client.on("call-end", () => {
      if (!active()) return;
      const wasConnected = connectedAtRef.current !== null;
      const duration = connectedAtRef.current ? Math.floor((Date.now() - connectedAtRef.current) / 1000) : 0;
      vapiRef.current = null;
      attemptRef.current += 1;
      startingRef.current = false;
      clearConnectTimeout();
      stopRingtone();
      volumeRef.current = 0;
      setEvaSpeaking(false);
      setElapsed(duration);
      window.dispatchEvent(new CustomEvent("site16:eva-voice", { detail: false }));
      setCallState(wasConnected ? "ended" : "error");
      if (wasConnected) setHandoff({ source: "ended" });
      if (!wasConnected) setErrorMessage("A chamada terminou antes de conectar. Tente novamente ou continue por texto.");
      analytics("call_ended", { duration, endedBy: "unknown" });
    });
    client.on("speech-start", () => { if (active()) setEvaSpeaking(true); });
    client.on("speech-end", () => { if (active()) { setEvaSpeaking(false); volumeRef.current = 0; } });
    client.on("volume-level", (level: number) => {
      if (active()) volumeRef.current = Number.isFinite(level) ? Math.max(0, Math.min(1, level)) : 0;
    });
    client.on("message", (raw: VapiMessage) => {
      if (!active()) return;
      if (raw?.type === "transcript" && typeof raw.transcript === "string" && (raw.role === "assistant" || raw.role === "user")) {
        const role = raw.role as TranscriptRole;
        const text = raw.transcript.trim().slice(0, 8000);
        if (!text) return;
        setCaption(text);
        if (role === "assistant") setVoiceCaption(text);
        if (raw.transcriptType === "partial") {
          pendingPartialRef.current = text;
        } else {
          pendingPartialRef.current = null;
          setTranscript((current) => [...current.slice(-99), { id: nowId(role), role, text }]);
        }
      }
      if (raw && (raw.type === "tool-calls" || raw.toolCallList || raw.toolCalls)) handleToolCalls(raw);
    });
    client.on("error", (error: unknown) => {
      if (!active()) return;
      stopVoice();
      setEvaSpeaking(false);
      // Do not expose SDK error payloads or conversation data in the console.
      setErrorMessage("Não foi possível conectar a chamada agora. Tente de novo ou continue por texto.");
      setCallState("error");
    });
    return client;
  }, [analytics, clearConnectTimeout, config.assistantId, config.publicKey, handleToolCalls, stopRingtone, stopVoice]);

  const switchToText = useCallback(() => {
    stopVoice();
    setEvaSpeaking(false);
    setCallState("chat");
    setCaption("Sem microfone. Podemos continuar por texto.");
    setView("full");
    analytics("text_fallback");
  }, [analytics, stopVoice]);

  const beginCall = useCallback(async (source: WidgetOrigin) => {
    window.dispatchEvent(new Event("site13:pause-narration"));
    if (startingRef.current || vapiRef.current || chatAbortRef.current) return;
    setOrigin(source);
    setOpen(true);
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      setVoiceSupported(false);
      switchToText();
      return;
    }
    if (!VOICE_ENABLED || !config.publicKey || !config.assistantId) {
      setErrorMessage("O atendimento por voz ainda não está configurado. Você pode continuar por texto.");
      setCallState("error");
      return;
    }
    const attempt = ++attemptRef.current;
    startingRef.current = true;
    setErrorMessage("");
    setVoiceCaption("");
    setShowTranscript(false);
    setMuted(false);
    setEvaSpeaking(false);
    setElapsed(0);
    volumeRef.current = 0;
    setCallState("permission");
    window.dispatchEvent(new CustomEvent("site16:eva-voice", { detail: true }));
    callStartedAtRef.current = Date.now();
    connectedAtRef.current = null;
    analytics("call_started", { origin: source });
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
      if (attempt !== attemptRef.current) return;
      analytics("mic_granted");
      setCallState("calling");
      setCaption(`Chamando ${config.agentName}…`);
      try { ringtoneStopRef.current = createRingtone(); } catch { /* Audio policy must not block a call. */ }
      connectTimeoutRef.current = window.setTimeout(() => {
        if (attempt !== attemptRef.current) return;
        stopVoice();
        setEvaSpeaking(false);
        setCallState("error");
        setErrorMessage("A chamada demorou para conectar. Tente novamente ou continue por texto.");
      }, 30000);
      const client = await ensureVapi();
      if (attempt !== attemptRef.current) { client.stop(); return; }
      await client.start(config.assistantId || "", {
        variableValues: { tenantId: "drtasks-site", source },
      });
      if (attempt !== attemptRef.current) client.stop();
    } catch (error) {
      if (attempt !== attemptRef.current) return;
      stopVoice();
      const permissionDenied = error instanceof DOMException && ["NotAllowedError", "PermissionDeniedError"].includes(error.name);
      if (permissionDenied) {
        analytics("mic_denied");
        if (config.textFallback) { switchToText(); setErrorMessage("Microfone não autorizado. Continue por texto."); return; }
      }
      // Keep provider error details out of the browser console.
      setErrorMessage("Não foi possível iniciar a chamada agora. Tente de novo ou continue por texto.");
      setCallState("error");
    } finally {
      if (attempt === attemptRef.current) startingRef.current = false;
    }
  }, [analytics, config.agentName, config.assistantId, config.publicKey, config.tenantId, config.textFallback, ensureVapi, stopVoice, switchToText]);

  // Opens the panel on the text conversation; voice starts only from "Ligar".
  const openPanel = useCallback((source: WidgetOrigin, nextView: "mini" | "full" = "full") => {
    // Capture the invoking element before it disappears/re-renders.
    if (!wasOpen.current) returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    window.dispatchEvent(new Event("site13:pause-narration"));
    setOrigin(source);
    setView(nextView);
    setOpen(true);
  }, []);

  useEffect(() => {
    if (callState !== "connected") return;
    const timer = window.setInterval(() => {
      if (!connectedAtRef.current) return;
      const duration = Math.floor((Date.now() - connectedAtRef.current) / 1000);
      setElapsed(duration);
      if (duration >= 600) {
        stopVoice();
        setEvaSpeaking(false);
        setCallState("ended");
        setHandoff({ source: "ended" });
        setErrorMessage("A chamada chegou ao limite de 10 minutos. Continue por texto ou com a equipe.");
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [callState, stopVoice]);

  const resetChat = useCallback(() => {
    chatAbortRef.current?.abort();
    chatAbortRef.current = null;
    setChatBusy(false);
    setChatId(undefined);
    setChatInput("");
    setTranscript([]);
    setHandoff(null);
    setErrorMessage("");
    setVoiceCaption("");
    setElapsed(0);
    setMuted(false);
  }, []);

  useEffect(() => {
    const target = window as DataLayerWindow;
    const previous = target.DrTasksWidget || {};
    target.DrTasksWidget = {
      ...previous,
      open: (source: WidgetOrigin = "external") => openPanel(source),
      close: () => { stopVoice(); resetChat(); setEvaSpeaking(false); setOpen(false); setCallState("idle"); setDemoModule(null); },
    };

    const clickHandler = (event: MouseEvent) => {
      const element = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-eva-trigger]");
      if (!element) return;
      event.preventDefault();
      const source = (element.dataset.evaTrigger as WidgetOrigin | undefined) || "external";
      openPanel(source);
    };
    document.addEventListener("click", clickHandler);
    return () => {
      document.removeEventListener("click", clickHandler);
      target.DrTasksWidget = previous;
    };
  }, [openPanel, resetChat, stopVoice]);

  useEffect(() => {
    const onPageHide = () => { stopVoice(); resetChat(); setEvaSpeaking(false); setCallState("idle"); setOpen(false); setDemoModule(null); };
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      stopVoice();
      chatAbortRef.current?.abort();
      chatAbortRef.current = null;
    };
  }, [resetChat, stopVoice]);

  // Keep the latest message in view.
  useEffect(() => {
    const thread = threadRef.current;
    if (thread) thread.scrollTop = thread.scrollHeight;
  }, [transcript, chatBusy, errorMessage, callState]);

  const toggleMute = () => {
    const client = vapiRef.current;
    if (!client || callState !== "connected") return;
    try {
      client.setMuted(!muted);
      setMuted(!muted);
    } catch { setErrorMessage("Não foi possível alterar o microfone. Você pode encerrar a chamada."); }
  };

  const requestEnd = () => {
    stopVoice();
    setEvaSpeaking(false);
    setShowTranscript(false);
    if (callState === "permission" || callState === "calling") {
      setCallState("idle");
      return;
    }
    setCallState("ended");
    setHandoff({ source: "ended" });
    analytics("call_ended", { duration: elapsed, endedBy: "visitor" });
  };

  const closeWidget = () => {
    if (["permission", "calling", "connected"].includes(callState)) {
      analytics("call_ended", { duration: elapsed, endedBy: "visitor_close" });
    }
    stopVoice();
    resetChat();
    setEvaSpeaking(false);
    setOpen(false);
    setDemoModule(null);
    setCallState("idle");
  };

  useEffect(() => {
    if (!open) {
      if (wasOpen.current) {
        const previous = returnFocus.current;
        if (previous?.isConnected && previous.getClientRects().length) previous.focus({preventScroll:true});
        else launcherRef.current?.focus({preventScroll:true});
      }
      wasOpen.current = false;
      returnFocus.current = null;
      return;
    }
    wasOpen.current = true;
    if (view === "mini") {
      // Non-modal card: focus enters it, but normal Tab may leave it.
      miniRef.current?.querySelector<HTMLButtonElement>('[aria-label="Fechar"]')?.focus({preventScroll:true});
      return;
    }
    const dialog = fullRef.current;
    if (!dialog) return;
    // Native top-layer dialog makes the rest of the page inert.
    if (!dialog.open) dialog.showModal();
    dialog.querySelector<HTMLButtonElement>('[aria-label="Fechar"]')?.focus({preventScroll:true});
    const release = lockPageScroll();
    return () => {
      if (dialog.open) dialog.close();
      release();
    };
  }, [open, view]);

  const sendChat = async (event: FormEvent) => {
    event.preventDefault();
    const text = chatInput.trim();
    if (!text || chatBusy || chatAbortRef.current || callState === "permission" || callState === "calling") return;
    setChatInput("");
    await sendText(text);
  };

  const sendText = async (text: string) => {
    if (!text || text.length > 4000 || chatAbortRef.current || chatBusy) return;
    setErrorMessage("");
    if (callState === "permission" || callState === "calling") return;
    if (callState === "connected") {
      const client = vapiRef.current;
      if (!client) { setChatInput(text); setErrorMessage("A chamada foi encerrada. Envie novamente para continuar por texto."); return; }
      try {
        client.send({ type: "add-message", message: { role: "user", content: text }, triggerResponseEnabled: true });
        setTranscript((current) => [...current.slice(-99), { id: nowId("user"), role: "user", text }]);
      } catch {
        setChatInput(text);
        setErrorMessage("Não foi possível enviar a mensagem na chamada. Tente novamente.");
      }
      return;
    }
    setTranscript((current) => [...current.slice(-99), { id: nowId("user"), role: "user", text }]);
    const controller = new AbortController();
    chatAbortRef.current = controller;
    const timer = window.setTimeout(() => controller.abort("timeout"), 20000);
    setChatBusy(true);
    setCallState("chat");
    // Open the demo right away when the visitor clearly asks to see the product,
    // instead of waiting for (or depending on) the assistant's tool call.
    const intentModule = moduleFromIntent(text);
    if (intentModule) showModule(intentModule, "visitor_intent");
    try {
      const response = await fetch("/api/eva/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: text, previousChatId: chatId }),
        signal: controller.signal,
      });
      const data = await response.json();
      if (controller.signal.aborted || chatAbortRef.current !== controller) return;
      if (response.status === 409) {
        setChatId(undefined);
        setChatInput(text);
        setTranscript((current) => current.slice(0, -1));
        setErrorMessage("A sessão anterior expirou. Envie novamente para começar outra conversa.");
        return;
      }
      if (!response.ok) throw new Error("Atendimento indisponível.");
      setChatId(typeof data.chatId === "string" ? data.chatId : undefined);
      if (data.handoff) setHandoff({ source: "assistant" });
      const toolModule = data.show ? resolveModule(data.show.modulo) : null;
      if (toolModule && toolModule !== intentModule) showModule(toolModule, "assistant_tool");
      const shown = toolModule ?? intentModule;
      const answer = String(
        data.response
          || (shown ? `Claro! Abri a demonstração do módulo ${moduleLabel(shown)} funcionando. Quer que eu explique alguma parte?` : data.handoff ? "Use o botão abaixo para conversar com nossa equipe." : ""),
      );
      if (!answer) throw new Error("Resposta vazia.");
      setCaption(answer);
      setTranscript((current) => [...current.slice(-99), { id: nowId("assistant"), role: "assistant", text: answer }]);
    } catch (error) {
      // Distinguish the site's prewritten guide from an actual AI response.
      if (chatAbortRef.current !== controller) return;
      setErrorMessage("A IA está indisponível. Você está usando o guia do site.");
      setChatId(undefined);
      const wantsHuman = HANDOFF_PATTERN.test(text);
      const answer = wantsHuman
        ? (WHATSAPP_NUMBER ? "Claro! Toque no botão abaixo para continuar com nossa equipe pelo WhatsApp." : "Claro! Toque no botão abaixo para agendar um horário com nossa equipe.")
        : intentModule
          ? `Claro! Abri a demonstração do módulo ${moduleLabel(intentModule)}. ${homeModuleDetails[intentModule].what} Dá pra trocar de módulo pelas abas da demonstração.`
          : fallbackAnswer(text);
      if (wantsHuman) {
        setHandoff({ source: "visitor" });
        analytics("whatsapp_handoff", { origin: "text_fallback" });
      }
      setTranscript((current) => [...current.slice(-99), { id: nowId("assistant"), role: "assistant", text: answer, source: "guide" }]);
    } finally {
      window.clearTimeout(timer);
      if (chatAbortRef.current === controller) { chatAbortRef.current = null; setChatBusy(false); }
    }
  };

  const inCall = callState === "permission" || callState === "calling" || callState === "connected";
  const voiceAvailable = voiceSupported && VOICE_ENABLED && Boolean(config.publicKey && config.assistantId);
  const callEnded = callState === "ended" || callState === "error";
  const status = callState === "permission"
    ? "Permita o microfone"
    : callState === "calling"
      ? `Chamando ${config.agentName}…`
      : callState === "connected"
        ? `Ao vivo · ${secondsLabel(elapsed)}`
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

  // Voice calls stay inside the mini card unless the visitor expands it.
  const startMiniCall = () => {
    void beginCall(origin);
  };

  return (
    <>
      {!open && launcherReady && (
        <div data-site20-eva-floating className={`${styles.launcherStack} ${config.position === "left" ? styles.launcherStackLeft : ""}`}>
          {WHATSAPP_NUMBER && (
            <a className={styles.launcherWhatsApp}
              href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Olá! Quero conhecer o Dr. Tasks.")}`}
              target="_blank" rel="noopener noreferrer" aria-label="Falar no WhatsApp">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.4-4A8 8 0 1 1 20 11.5zM9.3 9.2c.3 2.1 1.8 3.8 3.9 4.5l1.3-1.2 1.5.7" /></svg>
            </a>
          )}
          <button ref={launcherRef} type="button" className={styles.launcher}
            onClick={() => openPanel("float", "mini")}
            aria-label={`${launcherPrimary}. Conversar com ${config.agentName}`}
            aria-haspopup="dialog" aria-expanded={false}>
            <span className={styles.launcherIcon} aria-hidden="true">
              <img src="/v82/img/eva-av.webp" width={38} height={38} alt="" />
              <span className={styles.launcherDot} />
            </span>
            <span className={styles.launcherText}><strong>{launcherPrimary}</strong><small>{voiceAvailable ? "Assistente de IA · por voz" : "Atendimento por texto"}</small></span>
          </button>
        </div>
      )}

      {open && view === "mini" && (
        <section ref={miniRef} data-site20-eva-floating data-site20-eva-mini
          onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); closeWidget(); } }}
          className={`${styles.mini} ${config.position === "left" ? styles.miniLeft : ""}`}
          role="dialog"
          aria-labelledby="eva-mini-title"
          data-lenis-prevent
          style={{ "--eva-accent": config.primaryColor } as React.CSSProperties}
        >
          <header className={styles.miniHead}>
            <div>
              <strong id="eva-mini-title">{config.agentName}</strong>
              <span>Assistente de IA do Dr. Tasks</span>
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
            {inCall && (
              <span className={`${styles.miniBadge} ${callState === "connected" ? styles.miniBadgeLive : styles.miniBadgeRinging}`} role="status"><i />{callState === "connected" ? `Ao vivo · ${secondsLabel(elapsed)}` : callState === "permission" ? "Permita o microfone" : "Chamando"}</span>
            )}
            <img className={`${styles.miniPhoto} ${callState === "calling" || callState === "permission" ? styles.miniPhotoRinging : ""} ${callState === "connected" ? styles.miniPhotoLive : ""}`} src="/v82/img/eva.webp" width={1080} height={740} alt="" aria-hidden="true" />
            {inCall && <EvaVoiceWave volumeRef={volumeRef} ringing={callState !== "connected"} speaking={evaSpeaking} />}
            {inCall && callState !== "connected" && <span className={`${styles.miniOrb} ${styles.miniOrbRinging}`} aria-hidden="true" />}
            {inCall ? (
              <>
                <div className={styles.miniCallControls}>
                  <button type="button" className={`${styles.miniRound} ${muted ? styles.miniRoundOn : ""}`} onClick={toggleMute} disabled={callState !== "connected"} aria-label={muted ? "Ativar microfone" : "Silenciar microfone"} aria-pressed={muted}>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" />{muted ? <path d="M4 4l16 16" /> : null}</svg>
                  </button>
                  <span className={styles.miniCallDivider} aria-hidden="true" />
                  <button type="button" className={styles.miniHang} onClick={requestEnd} aria-label="Encerrar chamada">Encerrar</button>
                </div>
              </>
            ) : voiceAvailable ? (
              <button type="button" className={styles.speakNow} onClick={startMiniCall} disabled={chatBusy}>
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
                {callEnded ? "Ligar de novo" : "Falar agora"}
              </button>
            ) : null}
          </div>
          {callState === "ended" && <p className={styles.miniNote}>Chamada encerrada · {secondsLabel(elapsed)}</p>}
          {!voiceAvailable && !inCall && <p className={styles.miniNote}>Voz indisponível neste momento. Continue por texto.</p>}
          {callState === "ended" && <p className={styles.miniNote}><a href={WHATSAPP_NUMBER ? whatsappUrl() : "/demo"} target={WHATSAPP_NUMBER ? "_blank" : undefined} rel={WHATSAPP_NUMBER ? "noopener noreferrer" : undefined}>Continuar com a equipe</a></p>}
          {errorMessage && <p className={`${styles.miniNote} ${styles.miniNoteError}`} role="status">{errorMessage}</p>}

          {inCall && <EvaVoiceCaption text={callState === "connected" ? voiceCaption : ""} />}
          {(!inCall || (callState === "connected" && voiceCaption)) && <div className={styles.miniActions}>
            <a href="/demo" onClick={() => { closeWidget(); analytics("mini_demo_click"); }}>Agendar demonstração</a>
            <a href="/planos" onClick={closeWidget}>Ver planos</a>
          </div>}

          <form className={styles.miniComposer} onSubmit={(event) => { if (!inCall) setView("full"); void sendChat(event); }}>
            <input value={chatInput} onChange={(event) => setChatInput(event.target.value)} placeholder={`Escreva para a ${config.agentName}`} maxLength={300} aria-label={`Mensagem para ${config.agentName}`} />
            {voiceAvailable && !inCall && (
              <button type="button" className={styles.miniMic} onClick={startMiniCall} disabled={inCall || chatBusy} aria-label="Falar por voz">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
              </button>
            )}
            <button type="submit" className={styles.miniSend} disabled={chatBusy || !chatInput.trim() || callState === "permission" || callState === "calling"} aria-label="Enviar">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </button>
          </form>

          <p className={styles.miniLegal}>A Eva apresenta o produto. Voz e mensagens podem ser processadas pelo provedor de IA. Não envie senhas nem dados de clientes. Veja nossa <a href="/privacidade">Política de Privacidade</a>.</p>
        </section>
      )}

      {open && view === "full" && (
        <dialog ref={fullRef} className={`${styles.layer} ${styles.sheetLayer} ${styles.nativeDialog}`}
          aria-modal="true" aria-labelledby="eva-widget-title" data-lenis-prevent
          onCancel={event => {event.preventDefault(); closeWidget();}}>
          <button className={styles.backdrop} type="button" tabIndex={-1} aria-label="Fechar chamada" onClick={closeWidget} />
          <section
            className={`${styles.widget} ${styles.panel} ${styles.sheet} ${demoModule ? styles.sheetWide : ""}`}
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
                  <span>{callState === "connected" ? "Especialista Dr.Tasks · ao vivo" : "Assistente institucional Dr.Tasks"}</span>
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

            {(voiceAvailable || inCall) && <div className={`${styles.callBar} ${inCall ? styles.callBarLive : ""}`}>
              <span className={styles.callGlyph} aria-hidden="true">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z" />
                </svg>
              </span>
              <div className={styles.callText}>
                <strong>{inCall ? status : callState === "ended" ? "Ligação encerrada" : "Prefere falar por voz?"}</strong>
                <small>
                  {callState === "connected"
                    ? (evaSpeaking ? `${config.agentName} está falando` : muted ? "Microfone silenciado" : "Pode falar, estou ouvindo")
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
                <button type="button" className={`${styles.callButton} ${callEnded ? styles.callButtonGhost : ""}`} onClick={() => void beginCall(origin)} disabled={chatBusy}>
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
                      <p className={styles.evaBubble}>{line.source === "guide" && <span className={styles.guideLabel}>Guia do site · resposta predefinida</span>}{line.text}</p>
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
                        href={WHATSAPP_NUMBER ? whatsappUrl() : "/demo"}
                        target={WHATSAPP_NUMBER ? "_blank" : undefined}
                        rel={WHATSAPP_NUMBER ? "noopener noreferrer" : undefined}
                        onClick={() => analytics("whatsapp_handoff_click")}
                      >
                        {WHATSAPP_NUMBER ? "Continuar no WhatsApp" : "Agendar com a equipe"}
                      </a>
                    </div>
                  )}
                  {errorMessage && <p className={styles.note} role="status">{errorMessage}</p>}

            </div>

            <footer className={styles.panelFoot}>
              <form className={styles.composer} onSubmit={sendChat}>
                <input value={chatInput} onChange={(event) => setChatInput(event.target.value)} placeholder={`Escreva para a ${config.agentName}…`} maxLength={4000} aria-label={`Mensagem para ${config.agentName}`} />
                <button type="submit" disabled={chatBusy || !chatInput.trim() || callState === "permission" || callState === "calling"} aria-label="Enviar">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M6 11l6-6 6 6" /></svg>
                </button>
              </form>
              <div className={styles.footMeta}>
                <a href="/demo" onClick={closeWidget}>Agendar demonstração →</a> <a href="/planos" onClick={closeWidget}>Ver planos</a>
                <small>Mensagens podem ser processadas pelo provedor de IA. Não envie dados sensíveis. <a href="/privacidade">Privacidade</a>.</small>
              </div>
            </footer>
            </div>
          </section>
        </dialog>
      )}
    </>
  );
}
