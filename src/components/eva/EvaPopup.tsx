"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode, type RefObject } from "react";
import { usePathname } from "next/navigation";
import { EvaVoiceCaption, EvaVoiceWave } from "./EvaVoiceMotion";
import "./eva-popup.css";

export type EvaPhase = "idle" | "ringing" | "live" | "ended";
type Props = {
  phase: EvaPhase;
  open: boolean;
  /** The side sheet is on screen instead of the popup. */
  full: boolean;
  left: boolean;
  name: string;
  status: string;
  elapsed: string;
  say: string;
  me?: string;
  warning: string;
  voice: boolean;
  inVoiceCall: boolean;
  speaking: boolean;
  muted: boolean;
  busy: boolean;
  input: string;
  actions: ReactNode;
  volumeRef: RefObject<number>;
  launcherRef: RefObject<HTMLButtonElement | null>;
  panelRef: RefObject<HTMLElement | null>;
  onCall: () => void;
  onHang: () => void;
  onMute: () => void;
  onInput: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
};

/** Floating launcher and call popup, exactly as in the v82 prototype. All call and chat logic stays in EvaCallWidget. */
export function EvaPopup(p: Props) {
  const pathname = usePathname();
  const root = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [hasBar, setHasBar] = useState(false);
  const [atTop, setAtTop] = useState(true);
  const [compact, setCompact] = useState(false);
  const [reading, setReading] = useState(false);
  const [acted, setActed] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setReady(true); return; }
    const timer = window.setTimeout(() => setReady(true), 3500);
    return () => window.clearTimeout(timer);
  }, []);
  // On phones the launcher waits for the first scroll and stays above the page's bottom bar.
  useEffect(() => {
    const bar = Boolean(document.querySelector(".mbar, .h82-mbar"));
    setHasBar(bar);
    const update = () => setAtTop(window.scrollY < (bar ? 600 : 360));
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [pathname]);
  // The end of the footer stops above the launcher.
  useEffect(() => {
    const footer = document.querySelector<HTMLElement>(".v82-footer"), launcher = p.launcherRef.current, el = root.current;
    if (!footer || !launcher || !el || p.phase !== "idle") return;
    const fit = () => { const h = launcher.offsetHeight; if (h) footer.style.paddingBottom = `${Math.ceil((parseFloat(getComputedStyle(el).bottom) || 0) + h + 14)}px`; };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [pathname, hasBar, p.phase, p.launcherRef]);
  // A phone call opens as the small window; text needs the field, so it opens in full size.
  useEffect(() => {
    if (!p.open) { setActed(false); setReading(false); return; }
    setCompact(p.voice && window.matchMedia("(max-width:640px)").matches);
  }, [p.open, p.voice]);
  const onReading = useCallback((value: boolean) => { setReading(value); if (!value) setActed(true); }, []);

  const shown = p.open && !p.full;
  const classes = ["eva", ready && "in", hasBar && "cvb", atTop && "cvt", compact && "mini", p.left && "left"].filter(Boolean).join(" ");
  return <div ref={root} className={classes} data-state={p.phase} data-full={p.full || undefined} data-site20-eva-floating role="complementary" aria-label="Atendimento">
    <button ref={p.launcherRef} type="button" className="eva-launch" onClick={p.onCall} inert={!ready}
      aria-haspopup="dialog" aria-expanded={shown} aria-controls="evaPanel"
      aria-label={`Fale ao vivo com a ${p.name}, consultora virtual (assistente de IA) que agenda sua demonstração`}>
      <span className="eva-av" aria-hidden="true">
        <img className="eva-avi" src="/v82/img/eva-av.webp" width={192} height={192} alt="" />
        <video className="eva-avv" src="/v82-1222/vid/eva-av.mp4" poster="/v82/img/eva-av.webp" width={224} height={224} autoPlay loop muted playsInline preload="metadata" disablePictureInPicture tabIndex={-1} />
        <em />
      </span>
      <span className="eva-lt"><b>Fale ao vivo com a {p.name}</b></span>
    </button>
    {shown && <section ref={p.panelRef} id="evaPanel" className="eva-panel" role="dialog" aria-modal="false" aria-labelledby="eva-mini-title"
      data-site20-eva-mini data-lenis-prevent
      onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); p.onHang(); } }}>
      <div className="eva-hd">
        <div><b id="eva-mini-title">{p.name}</b><small>Assistente de IA do Dr. Tasks</small></div>
        <button className="eva-x" type="button" aria-label="Encerrar a chamada e fechar" onClick={p.onHang}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      </div>
      <div className="eva-media">
        <img className="eva-ph" src="/v82/img/eva.webp" width={1080} height={740} alt="" aria-hidden="true" decoding="async" />
        <EvaVoiceWave volumeRef={p.volumeRef} ringing={p.phase === "ringing"} speaking={p.speaking} reading={!p.inVoiceCall && reading && p.phase === "live"} />
        <span className="eva-orbw" aria-hidden="true"><span className="eva-rg"/><span className="eva-rg"/></span>
        <span className="eva-chip"><i/><span role="status">{p.status}</span>{p.elapsed && <span aria-hidden="true">· {p.elapsed}</span>}</span>
        <button className="eva-sz" type="button" aria-expanded={!compact} aria-label={compact ? "Ampliar a janela da Eva" : "Reduzir a janela da Eva"} onClick={() => setCompact(v => !v)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg></button>
        <div className="eva-ctl">
          <button className="eva-b" type="button" aria-pressed={p.muted} disabled={!p.inVoiceCall || p.phase !== "live"} onClick={p.onMute}
            aria-label={p.muted ? "Ligar microfone" : "Silenciar microfone"} title={p.muted ? "Ligar microfone" : "Silenciar microfone"}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/><path className="off" d="M4 4l16 16"/></svg>
          </button>
          <span className="eva-sep"/>
          <button className="eva-end" type="button" data-eva-end onClick={p.onHang}>Encerrar</button>
        </div>
      </div>
      <EvaVoiceCaption text={p.say} me={p.me} onReading={onReading} />
      {p.warning && <p className="eva-warn" role="status">{p.warning}</p>}
      <div className="eva-chips" hidden={p.phase === "ringing" || !(acted || p.warning)}>{p.actions}</div>
      <form className="eva-in" autoComplete="off" onSubmit={p.onSubmit}>
        <input type="text" maxLength={300} value={p.input} onChange={event => p.onInput(event.target.value)} placeholder={`Escreva para a ${p.name}`} aria-label={`Mensagem para a ${p.name}`} />
        <button type="submit" aria-label="Enviar mensagem" disabled={p.busy || p.phase === "ringing"}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>
      </form>
      <p className="eva-note">A Eva é uma assistente de IA. {p.voice ? "A conversa por voz usa o microfone do seu aparelho e é processada pelo provedor de IA." : "Voz indisponível neste momento: a conversa é por texto, processada pelo provedor de IA."} <a href="/privacidade">Privacidade</a></p>
    </section>}
  </div>;
}
