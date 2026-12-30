"use client";

import { lockPageScroll } from "@/lib/site20Accessibility";

import { normalizeWhatsAppNumber } from "@/lib/whatsappContact";

import Link from "next/link";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";
import { DemoForm } from "@/components/DemoForm";
import { resolveV82 } from "@/lib/siteV82";
import { PhoneRdoDemo } from "./PhoneRdoDemo";
import { homeModules } from "./module-data";
import { attachHomeMotion, moduleDwell, moduleSlideDuration, moduleSwipe } from "./homeMotion";
import { aiColors, aiTargets, aiDemoFrame, aiNextFrame, aiCamera } from "./aiDemoMotion";

const asset = (path: string) => `/v82/${path}`;
const whatsapp = normalizeWhatsAppNumber(process.env.NEXT_PUBLIC_EVA_WHATSAPP_NUMBER);
const launchOffer = process.env.NEXT_PUBLIC_V82_LAUNCH_OFFER === "true";
const DemoContext = createContext<() => void>(() => {});

export function DemoLink({ children, className }: { children: ReactNode; className: string }) {
  const open = useContext(DemoContext);
  return <a className={className} href="/demo" onClick={e => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && e.button === 0) { e.preventDefault(); open(); } }}>{children}</a>;
}
export function WhatsAppLink({ children, className }: { children: ReactNode; className: string }) {
  return whatsapp ? <a className={className} href={`https://wa.me/${whatsapp}?text=${encodeURIComponent("Olá! Quero conhecer o Dr. Tasks.")}`} target="_blank" rel="noopener noreferrer" aria-label="Falar no WhatsApp">{children}</a> : <Link className={className} href="/contato" aria-label="Contato comercial">{className === "h82-wa-b" ? <span aria-hidden="true">✉</span> : "Contato"}</Link>;
}
export function HomeReferenceLink({ reference, children, className }: { reference: string; children: ReactNode; className: string }) {
  const href = resolveV82(reference);
  return href ? <Link className={className} href={href}>{children}</Link> : <span className={className} aria-disabled="true" title="Página ainda não publicada">{children}<small>Em breve</small></span>;
}
export function SavingsProof() {
  const verified = process.env.NEXT_PUBLIC_V82_VERIFIED_SAVINGS === "true";
  return <div className="h82-ia-eco-n"><b>40% a 60%</b><span>{verified ? "É quanto os clientes que usam o Dr. Tasks estão reduzindo do efetivo do escritório, com o sistema operado pela IA." : "Faixa ilustrativa de economia apresentada no material de lançamento."}</span><em>{verified ? "Comprovado em testes feitos pelo Dr. Tasks." : "Resultados variam conforme a operação. Não é garantia de economia."}</em></div>;
}
/** Launch offer popup: slides in once per session, a few seconds after the page opens. */
function OfferPopup({ blocked, onSchedule }: { blocked: boolean; onSchedule: () => void }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!launchOffer) return;
    try { if (sessionStorage.getItem("v82-offer-seen")) return; } catch { /* private browsing */ }
    const timer = window.setTimeout(() => setOpen(true), 6000);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape" && !event.defaultPrevented && !(event.target instanceof Element && event.target.closest("dialog[open], [role=dialog]:not(.h82-offer-pop)"))) dismiss(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  function dismiss() {
    setOpen(false);
    // Seen once is enough: also skip the exit-intent offer in this session.
    try { sessionStorage.setItem("v82-offer-seen", "1"); sessionStorage.setItem("v82-exit-seen", "1"); } catch { /* private browsing */ }
  }
  if (!open || blocked) return null;
  return <div className="h82-offer-pop" role="dialog" aria-modal="false" aria-labelledby="v82-offer-title">
    <button type="button" className="h82-offer-x" aria-label="Fechar oferta" onClick={dismiss}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    <span className="h82-offer-tag">Oferta de lançamento</span>
    <p id="v82-offer-title" className="h82-offer-h">2 meses grátis</p>
    <p className="h82-offer-t">Para quem agenda a demonstração. Sem compromisso.</p>
    <button type="button" className="h82-btn h82-btn-p" onClick={() => { dismiss(); onSchedule(); }}>Quero agendar</button>
  </div>;
}

// The lead transport and validation remain the existing production implementation.
export function HomeV82Experience({ children, header, footer }: { children: ReactNode; header: ReactNode; footer: ReactNode }) {
  const [dialog, setDialog] = useState<"demo" | "exit" | null>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const shown = useRef(false);
  function openDemo() { if (!dialog) opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; shown.current = true; setDialog("demo"); }
  useEffect(() => {
    const el = modal.current;
    if (!el) return;
    if (dialog && !el.open) el.showModal();
    if (!dialog && el.open) el.close();
  }, [dialog]);
  useEffect(() => {
    if (!dialog) return;
    return lockPageScroll();
  }, [dialog]);
  useEffect(() => {
    // Exit offer is opt-in and once per session; never interrupt touch devices.
    if (!launchOffer || !window.matchMedia("(pointer:fine)").matches) return;
    let ready = false;
    const timeout = window.setTimeout(() => { ready = true; }, 30000);
    const exit = (event: MouseEvent) => {
      if (!ready || event.relatedTarget || event.clientY > 0 || shown.current || modal.current?.open || document.querySelector("dialog[open], .v82-drawer:not([hidden]), [data-site20-eva-mini]")) return;
      try { if (sessionStorage.getItem("v82-exit-seen")) return; sessionStorage.setItem("v82-exit-seen", "1"); } catch { /* private browsing */ }
      shown.current = true; opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; setDialog("exit");
    };
    document.addEventListener("mouseout", exit);
    return () => { window.clearTimeout(timeout); document.removeEventListener("mouseout", exit); };
  }, []);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const detachMotion = attachHomeMotion(el);
    const bar = el.querySelector(".h82-mbar");
    const update = () => { if (!bar) return; const show=window.scrollY>600; bar.classList.toggle("h82-on", show); bar.toggleAttribute("inert", !show); };
    update(); window.addEventListener("scroll", update, { passive: true });
    return () => { detachMotion(); window.removeEventListener("scroll", update); };
  }, []);
  function close() {
    modal.current?.close(); setDialog(null);
    const previous = opener.current;
    // A mobile drawer or transient launch offer can disappear before the demo dialog closes.
    if (previous?.isConnected && previous.getClientRects().length && !previous.closest("[inert]")) {
      previous.focus({preventScroll:true});
    } else {
      const fallback = Array.from(document.querySelectorAll<HTMLElement>(".v82-burger, .v82-right>.v82-cta, #v82-main"))
        .find(el => el.getClientRects().length && !el.closest("[inert]"));
      fallback?.focus({preventScroll:true});
    }
    opener.current = null;
  }
  return <DemoContext.Provider value={openDemo}>
    <div onClickCapture={e => { const target = e.target instanceof Element ? e.target.closest('a[href="/demo"]') : null; if (target && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) { e.preventDefault(); openDemo(); } }}>{header}</div>
    <div className="v82-home" ref={root}>
      {children}
      <dialog className="h82-dm" ref={modal} aria-labelledby="v82-demo-title" onCancel={e => { e.preventDefault(); close(); }} onClick={e => { if (e.target === e.currentTarget) close(); }}>
        {dialog && <div className="h82-dm-card">
          <button type="button" className="h82-dm-x" aria-label="Fechar" onClick={close}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
          <aside className="h82-dm-side"><span className="h82-logo h82-pill"><b>Dr.</b><span>Tasks</span></span><h3>Veja o Dr. Tasks funcionando.</h3><ul><li>Demonstração guiada, ao vivo</li><li>Com quem usa o sistema numa construtora</li><li>Tire suas dúvidas sobre a sua operação</li></ul><p>Feito dentro de uma construtora com mais de mil obras executadas.</p></aside>
          <div className="h82-dm-main">
            <h2 id="v82-demo-title">{dialog === "exit" ? "Antes de sair: conheça nossa oferta de lançamento" : "Agende uma demonstração"}</h2>
            <p className="h82-dm-sub">Demonstração guiada, sem compromisso.</p>
            {launchOffer && <p className="h82-dm-of"><b>Oferta de lançamento:</b> 2 meses grátis para quem agenda a demonstração.</p>}
            {dialog === "demo" ? <DemoForm /> : <div className="h82-exit-actions"><button type="button" className="h82-btn h82-btn-p" onClick={openDemo}>Quero agendar</button><button type="button" className="h82-btn h82-btn-g" onClick={close}>Agora não</button></div>}
          </div>
        </div>}
      </dialog>
      <OfferPopup blocked={dialog !== null} onSchedule={openDemo} />
    </div>
    {footer}
  </DemoContext.Provider>;
}

function useVisible<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);
  const [near, setNear] = useState(false);
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update(); mq.addEventListener("change", update);
    let active = false;
    const visibility = () => setVisible(active && !document.hidden);
    if (typeof IntersectionObserver === "undefined") { setNear(true); active = true; visibility(); }
    const io = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(entries => { active = entries[0].isIntersecting; visibility(); }, { threshold: .12 }) : null;
    const pre = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(entries => { if (entries[0].isIntersecting) { setNear(true); pre?.disconnect(); } }, { rootMargin: "700px" }) : null;
    io?.observe(el); pre?.observe(el); document.addEventListener("visibilitychange", visibility);
    return () => { io?.disconnect(); pre?.disconnect(); mq.removeEventListener("change", update); document.removeEventListener("visibilitychange", visibility); };
  }, []);
  return { ref, visible, near, reduced };
}

export function PresentationVideo() {
  const [playing, setPlaying] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => { if (playing) { video.current?.focus(); void video.current?.play().catch(() => {}); } }, [playing]);
  return <div className="h82-v22-f">{playing ? <video ref={video} tabIndex={0} controls playsInline preload="metadata" poster={asset("img/v22-capa-2.webp")} src={asset("vid/video-22-principal.mp4")} aria-label="Apresentação do Dr. Tasks em vídeo" /> : <button className="h82-v22-b" type="button" onClick={() => setPlaying(true)}><span className="h82-v22-sr">Assistir à apresentação do Dr. Tasks em vídeo, com 1 minuto e 28 segundos</span><img alt="" aria-hidden="true" decoding="async" height={768} loading="lazy" src={asset("img/v22-capa-2.webp")} width={1365}/><span aria-hidden="true" className="h82-v22-d">1:28</span></button>}</div>;
}
export function VisibleVideo({ src, decorative = false }: { src: string; decorative?: boolean }) {
  const { ref, near, visible, reduced } = useVisible<HTMLVideoElement>();
  useEffect(() => { const el = ref.current; if (!el) return; if (visible && near && !reduced) void el.play().catch(() => {}); else el.pause(); }, [ref, visible, near, reduced]);
  return <video ref={ref} src={near ? src : undefined} muted playsInline loop={!reduced} preload={near ? "metadata" : "none"} aria-hidden={decorative || undefined} controls={!decorative}/>;
}
export function OriginVideo() {
  const { ref, visible, near, reduced } = useVisible<HTMLVideoElement>();
  const [sound, setSound] = useState(false);
  const manualPause = useRef(false);
  useEffect(() => { const v = ref.current; if (visible && near && !reduced && !manualPause.current) void v?.play().catch(() => {}); else if (!visible && v && !v.paused) v.pause(); }, [ref, visible, near, reduced]);
  return <div className="h82-ori-ph h82-ori-v h82-rv"><video ref={ref} aria-label="Vídeo: quem criou o Dr. Tasks" controls height={720} playsInline poster={asset("img/quem-criou-capa.webp")} preload="none" src={near ? asset("vid/quem-criou.mp4") : undefined} width={1280} muted={!sound} onPlay={() => { manualPause.current = false; }} onPause={() => { if (visible) manualPause.current = true; }}/>{!sound && <button className="h82-ori-som" type="button" onClick={() => { setSound(true); if (ref.current) { ref.current.muted = false; void ref.current.play().catch(() => {}); } }}>Ativar som</button>}</div>;
}

export function PhoneShowcase() {
  // The RDO app drawn in HTML and filled in live (no screenshot sequence).
  return <div className="h82-scr"><PhoneRdoDemo /></div>;
}

const fluxCaptions = ["Todas as obras, por estágio", "Clique na obra e escolha o próximo estágio", "Orçamento → Em análise", "Escolha o próximo estágio", "Em análise → Ag. OS · os totais se atualizam"];
export function FluxShowcase() {
  const { ref, visible, near, reduced } = useVisible<HTMLDivElement>();
  const [step,setStep] = useState(0);
  useEffect(() => { if (!visible || reduced) return; const timer = window.setTimeout(() => setStep(i => (i+1)%fluxCaptions.length), step===0?3000:2200); return () => clearTimeout(timer); }, [visible,reduced,step]);
  const index = reduced ? 0 : step;
  const camera = index === 0 ? "none" : index%2 ? "translate(-19%, -14%) scale(1.45)" : "translate(-10%, 0) scale(1.8)";
  return <div ref={ref} className="h82-fxa" id="fxa" role="img" aria-label="Exemplo de movimentação de uma obra entre estágios do FluxOS"><div className="h82-fxa-cam" style={{transform:camera}}><img alt="FluxOS do Dr. Tasks: obras e valores por estágio" decoding="async" height={1688} loading="lazy" src={asset("img/flx-m0.webp")} width={3400}/>{near && [1,2,3,4].map(i => <img key={i} alt="" aria-hidden="true" className="h82-st" decoding="async" height={1688} loading="lazy" src={asset(`img/flx-m${i}.webp`)} width={3400} style={{opacity:index===i?1:0}}/>)}</div><div aria-hidden="true" className="h82-fxa-cap"><span className="h82-dot"/><span>{fluxCaptions[index]}</span></div></div>;
}

const aiExamples = [
  { question: "Sobe esse orçamento para cotação.", answer: "Cotação COT-033 aberta com 6 itens e 10 fornecedores. No mapa, a melhor combinação é R$ 13.444,72, contra R$ 14.838,00 orçados.", name:"Cotações", image:"m-cotacao", file:"orcamento-galpao-rio-bonito.pdf", x:29,y:42.4,scale:2.3,w:34,h:21,night:false },
  { question: "Faz a conciliação bancária de hoje.", answer: "Extrato de 22/10 importado. O PIX de R$ 3.000,00 casou com a SP-2026-1565 (97%), é só confirmar. O estorno de R$ 1.000,00 ficou sem correspondência.",name:"Bancos",image:"m-bancos",file:"extrato-banco-22-10.png",x:76.4,y:70.2,scale:2,w:70,h:14,night:true },
  { question: "Quais obras estão com o prazo estourado?", answer: "A OS #412 está há 52 dias na etapa EM OBRA. O prazo da etapa é de 30 dias.",name:"Obras",image:"m-obras",file:"",x:29.5,y:25.5,scale:2.3,w:30,h:20,night:false },
  { question: "Confere as notas fiscais que chegaram no meu CNPJ.", answer: "17 notas a tratar. 7 já têm sugestão pronta de lançamento, é um clique para aceitar.",name:"Notas fiscais",image:"m-nfs",file:"",x:38.7,y:22.2,scale:2.3,w:31,h:27,night:true },
] as const;
export function AiShowcase() {
  const {ref,visible,reduced,near} = useVisible<HTMLDivElement>();
  const [clock,setClock] = useState({turn:0,elapsed:0});
  const [theme,setTheme] = useState<boolean | null>(null);
  const turn = reduced ? 0 : clock.turn;
  const d = aiExamples[turn % aiExamples.length];
  const frame = aiDemoFrame(clock.elapsed,d.question.length);
  useEffect(() => {
    if (!visible || reduced) return;
    const next = aiNextFrame(clock.elapsed,d.question.length);
    const timer = window.setTimeout(() => setClock(current => {
      if (aiDemoFrame(next,d.question.length).finished) return {turn:current.turn+1,elapsed:0};
      return {...current,elapsed:next};
    }), Math.max(0,next-clock.elapsed));
    return () => clearTimeout(timer);
  },[visible,reduced,clock,d.question.length]);
  // Preload only near this section; all captures come from the original v82.
  useEffect(() => {
    if (!near) return;
    for (const example of aiExamples) for (const suffix of ["","-n"]) {
      const pre = new Image(); pre.src=asset(`img/${example.image}${suffix}.webp`);
    }
  },[near]);
  const previous = aiExamples[(turn+aiExamples.length-1)%aiExamples.length];
  const sent = reduced || frame.sent, answered = reduced || frame.answered;
  const screen = sent || turn===0 ? d : previous;
  const night = theme ?? screen.night;
  const zoom = reduced || (sent ? frame.zoom : turn>0);
  const scale = zoom ? screen.scale : 1;
  const camera = aiCamera(screen.x,screen.y,scale);
  const ring = reduced || (sent ? frame.ring : turn>0);
  const green = reduced || (sent ? frame.green : turn>0);
  const swarm = visible && !reduced && frame.hop>=0;
  const boxes = aiTargets[screen.image];
  const showDone = visible && !reduced && frame.done;
  const transform = `translate(${camera.tx}%,${camera.ty}%) scale(${scale})`;
  const previousCamera = aiCamera(previous.x,previous.y,previous.scale);
  const previousNight = theme ?? previous.night;
  const messages = (example: typeof d, answer: boolean, id: number) => <div key={id} className="h82-ai-pair"><div className="h82-q">{example.file && <span className="h82-file">{example.file}</span>}{example.question}</div>{answer && <div className="h82-a"><span className="h82-ok">✓</span><div>{example.answer}<br/><small>{example.name}</small></div></div>}</div>;
  return <div className="h82-ia-in" ref={ref}>
    <div aria-label="Exemplos de perguntas feitas à IA" className="h82-cons h82-rv"><div className="h82-cons-h"><span className="h82-cdot"/><b>Assistente de IA</b><span className="h82-ctag">conectado ao Dr. Tasks</span></div>
      <div className="h82-cons-b" aria-live="off">{turn>0 && !reduced && messages(previous,true,turn-1)}{sent && messages(d,answered,turn)}{sent && !answered && <div className="h82-ai-typing" aria-label="IA processando exemplo"><i/><i/><i/></div>}</div>
      <div className="h82-cons-f"><span className="h82-cin">{reduced ? "Exemplo demonstrativo" : d.question.slice(0,frame.typed)}</span>{!reduced && <span className="h82-caret"/>}</div></div>
    <div className="h82-ia-scr h82-rv"><div className="h82-win"><div className="h82-bar"><i/><i/><i/><span>Dr. Tasks · {screen.name}</span><div className="h82-ia-tg" role="group" aria-label="Tema da tela do sistema"><button type="button" className={!night?"h82-on":""} aria-pressed={!night} aria-label="Modo dia" onClick={()=>setTheme(false)}>☀</button><button type="button" data-t="noite" className={night?"h82-on":""} aria-pressed={night} aria-label="Modo noite" onClick={()=>setTheme(true)}>☾</button></div></div>
      <div className={`h82-ia-view${night?" h82-nt":""}`}>
        {turn>0 && sent && !reduced && <img alt="" aria-hidden="true" className="h82-ai-previous" src={asset(`img/${previous.image}${previousNight?"-n":""}.webp`)} style={{transform:`translate(${previousCamera.tx}%,${previousCamera.ty}%) scale(${previous.scale})`}}/>}
        <img key={screen.image} className="h82-ai-current" alt={`Tela real do Dr. Tasks: ${screen.name}`} decoding="async" height={1800} loading="lazy" src={asset(`img/${screen.image}${night?"-n":""}.webp`)} width={2880} style={{transform}}/>
        <span aria-hidden="true" className={`h82-hl${ring?" h82-ai-ring-on":""}${green?" h82-ok":""}`} style={{left:`${camera.ringX}%`,top:`${camera.ringY}%`,width:`${screen.w}%`,height:`${screen.h}%`}}/>
        {swarm && <div className="h82-ai-ag" aria-hidden="true">{aiColors.map((color,c)=>{const box=boxes[(c*3+frame.hop*5)%boxes.length];return <div key={color} style={{"--agent-color":color} as CSSProperties}><span key={`box-${frame.hop}`} className="h82-ai-box" style={{left:`${box[0]}%`,top:`${box[1]}%`,width:`${box[2]}%`,height:`${box[3]}%`}}><i/><i/><i/><i/><b>{box[4]} × {box[5]}</b></span><span className="h82-ai-cursor" style={{left:`${box[0]+box[2]*(.35+(c%3)*.12)}%`,top:`${box[1]+box[3]*.55}%`}}><svg viewBox="0 0 24 24"><path d="M4 2.5l15.5 8.8-6.9 1.7-3.1 6.6z" fill={color} stroke="#fff" strokeWidth="1.7" strokeLinejoin="round"/></svg></span></div>})}<div className="h82-ai-ag-bar"><span>{aiColors.map(color=><i key={color} style={{background:color}}/>)}</span>IA operando o sistema</div></div>}
        {showDone && <div className="h82-ai-done" aria-hidden="true"><span>✓</span> Feito</div>}
      </div></div><p className="h82-cons-n"><span className="h82-real">Tela real do sistema</span> Exemplos com dados fictícios.</p></div>
  </div>;
}

type ModuleItem = (typeof homeModules)[number];
function ModuleMedia({ item, current, moving, visible, reduced }: { item: ModuleItem; current: boolean; moving: boolean; visible: boolean; reduced: boolean }) {
  const video=useRef<HTMLVideoElement>(null);
  useEffect(()=>{
    const el=video.current;
    if(!el)return;
    if(current && visible && !reduced) void el.play().catch(()=>{}); else el.pause();
    return ()=>el.pause();
  },[current,visible,reduced]);
  const className=`h82-module-layer ${current?"h82-cur":"h82-out"}${moving?" h82-slide":""}`;
  return <div className={className} aria-hidden={!current || undefined}>
    {item.video && visible && !reduced ? <video ref={video} muted playsInline loop preload="metadata" poster={item.image} src={item.video} aria-label={`Gravação real do módulo ${item.name}`}/> : <img alt={`Tela real do módulo ${item.name}`} decoding="async" height={1400} loading="lazy" src={item.image} width={2240}/>}
  </div>;
}

export function ModulesShowcase() {
  const { ref, visible, reduced } = useVisible<HTMLDivElement>();
  const [{selected, previous},setSlide] = useState<{selected:number;previous:number|null}>({selected:0,previous:null});
  const [manual,setManual] = useState(false);
  const [paused,setPaused] = useState(false);
  const start = useRef<{x:number;y:number}|null>(null);
  const tabs = useRef<Array<HTMLButtonElement|null>>([]);
  const item=homeModules[selected];
  const duration=moduleDwell(Boolean(item.video));
  const autoplay=visible && !reduced && !manual && !paused;
  const moving=visible && !reduced;
  function select(i:number) { setSlide(old=>old.selected===i?old:{selected:i,previous:old.selected}); }
  useEffect(() => {
    if (!autoplay) return;
    const timer=window.setTimeout(()=>setSlide(old=>({selected:(old.selected+1)%homeModules.length,previous:old.selected})),duration);
    return ()=>clearTimeout(timer);
  },[autoplay,selected,duration]);
  useEffect(()=>{
    if(previous===null)return;
    const timer=window.setTimeout(()=>setSlide(old=>old.previous===previous && old.selected===selected?{selected,previous:null}:old),moving?moduleSlideDuration:0);
    return ()=>clearTimeout(timer);
  },[previous,selected,moving]);
  useEffect(()=>{
    if(!visible)return;
    const tab=tabs.current[selected], row=tab?.parentElement;
    if(!tab || !row || row.scrollWidth<=row.clientWidth)return;
    const left=row.scrollLeft+tab.getBoundingClientRect().left-row.getBoundingClientRect().left-(row.clientWidth-tab.offsetWidth)/2;
    row.scrollTo({left,behavior:reduced?"auto":"smooth"});
  },[selected,visible,reduced]);
  function choose(i:number, focus=false) { setManual(true); select(i); if(focus) tabs.current[i]?.focus({preventScroll:true}); }
  return <div className="h82-car" ref={ref} onFocusCapture={()=>setPaused(true)} onBlurCapture={e=>{if(!e.currentTarget.contains(e.relatedTarget))setPaused(false);}}>
    <div className="h82-tiles" role="tablist" aria-label="Módulos do sistema">{homeModules.map((m,i)=><button key={m.name} ref={el=>{tabs.current[i]=el;}} type="button" id={`v82-module-tab-${i}`} aria-controls="v82-module-preview" role="tab" aria-selected={selected===i} tabIndex={selected===i?0:-1} className={`h82-tile h82-rv${selected===i?" h82-on":""}`} onPointerEnter={e=>{if(e.pointerType==="mouse" && window.matchMedia("(pointer:fine)").matches && selected!==i)choose(i);}} onClick={()=>choose(i)} onKeyDown={e=>{let next:number|undefined; if(e.key==="ArrowRight") next=(i+1)%homeModules.length; if(e.key==="ArrowLeft") next=(i+homeModules.length-1)%homeModules.length; if(e.key==="Home")next=0;if(e.key==="End")next=homeModules.length-1;if(next!==undefined){e.preventDefault();choose(next,true);}}}><span className="h82-ic">{m.icon}</span><h3>{m.label}</h3>{selected===i && autoplay && <span aria-hidden="true" className="h82-pg h82-pg-running" style={{animationDuration:`${duration}ms`}}/>}</button>)}</div>
    <div className="h82-preview h82-rv" id="v82-module-preview" role="tabpanel" aria-labelledby={`v82-module-tab-${selected}`} onTouchStart={e=>{const t=e.touches[0];if(t)start.current={x:t.clientX,y:t.clientY};}} onTouchCancel={()=>{start.current=null;}} onTouchEnd={e=>{const from=start.current,t=e.changedTouches[0];start.current=null;if(!from||!t)return;const delta=moduleSwipe(t.clientX-from.x,t.clientY-from.y);if(delta)choose((selected+delta+homeModules.length)%homeModules.length);}}>
      <div className="h82-win"><div className="h82-bar"><i/><i/><i/><span>Dr. Tasks · {item.name}</span></div><div className="h82-pv">
        {(previous!==null && moving?[previous,selected]:[selected]).map(i=><ModuleMedia key={i} item={homeModules[i]} current={i===selected} moving={moving} visible={visible} reduced={reduced}/>)}
      </div></div><div className="h82-pv-cap"><span><b>{item.name}</b> <span>{item.description}</span></span><span className="h82-real">Tela real do sistema</span></div>
    </div>
  </div>;
}
export function FeatureHeading({label}:{label:string}) {
  const [open,setOpen]=useState(false);
  const ref=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{ref.current?.parentElement?.classList.toggle("h82-open",open);},[open]);
  return <h4 ref={ref}><span>{label}</span><button type="button" className="h82-fa-toggle" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{label}<svg viewBox="0 0 16 16" fill="none" stroke="currentColor"><path d="m3 6 5 5 5-5"/></svg></button></h4>;
}
