"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { blueprint } from "./blueprint";
import { V82Brand } from "@/components/V82Brand";
import "./login.css";

type Links = {login:string;recovery:string} | null;
type Theme = "light" | "dark";
export function LoginAccess({ links }: {links:Links}) {
  const [theme, setTheme] = useState<Theme>();
  const [paused, setPaused] = useState(false);
  const art = useRef<HTMLDivElement>(null);
  const craneElapsed = useRef(0);
  useEffect(() => {
    try { const saved = localStorage.getItem("drtasks-v82-login-theme"); if(saved === "light" || saved === "dark") setTheme(saved); } catch { /* optional preference */ }
  }, []);
  function toggleTheme() {
    const current = theme ?? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const next = current === "dark" ? "light" : "dark";
    setTheme(next);
    try { localStorage.setItem("drtasks-v82-login-theme", next); } catch { /* optional preference */ }
  }
  useEffect(() => {
    const root = art.current;
    if(!root || paused) return;
    const trolley = root.querySelector("#trol"), cable = root.querySelector("#cabo"), bucket = root.querySelector("#cac");
    if(!trolley || !cable || !bucket) return;
    const nodes = {trolley, cable, bucket};
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, previous = 0, visible = true;
    const stop = () => { cancelAnimationFrame(frame); frame=0; previous=0; };
    const ease = (x:number) => x*x*(3-2*x);
    function tick(now:number) {
      if(previous) craneElapsed.current += Math.min(now-previous,100);
      previous=now;
      const t = craneElapsed.current/1000;
      const cycle = Math.floor(Math.max(0,t-1.6)/3);
      const part = (Math.max(0,t-1.6)%3)/3;
      const targetX = [260,400,330][cycle%3];
      const targetY = [548,428,308][cycle%3];
      let x=622,y=682;
      if(t>=1.6 && cycle<3) {
        if(part<.18) y=682+(176-682)*ease(part/.18);
        else if(part<.38) {y=176;x=622+(targetX-622)*ease((part-.18)/.20);}
        else if(part<.62) {x=targetX;y=176+(targetY-176)*Math.sin(Math.PI*(part-.38)/.24);}
        else if(part<.84) {y=176;x=targetX+(622-targetX)*ease((part-.62)/.22);}
        else y=176+(682-176)*ease((part-.84)/.16);
      }
      nodes.trolley.setAttribute("x",String(x-10));nodes.cable.setAttribute("x1",String(x));nodes.cable.setAttribute("x2",String(x));nodes.cable.setAttribute("y2",String(y-8));nodes.bucket.setAttribute("transform",`translate(${x} ${y})`);
      if(t<10.6) frame=requestAnimationFrame(tick); else stop();
    }
    const sync=()=>{stop();if(visible&&!document.hidden&&!reduced.matches&&craneElapsed.current<10600)frame=requestAnimationFrame(tick);};
    const observer=typeof IntersectionObserver!=="undefined"?new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}):null;
    observer?.observe(root);document.addEventListener("visibilitychange",sync);reduced.addEventListener("change",sync);sync();
    return ()=>{stop();observer?.disconnect();document.removeEventListener("visibilitychange",sync);reduced.removeEventListener("change",sync);};
  }, [paused]);
  return <main id="v82-main" tabIndex={-1} className="v82-access" data-theme={theme} data-motion={paused ? "paused" : "playing"}>
    <section className="fm" aria-labelledby="access-title">
      <div className="hd">
        <Link className="mc v82-brand" href="/" aria-label="Dr. Tasks, voltar ao site"><V82Brand/><small>Gestão de obras e manutenção</small></Link>
        <div className="access-controls"><button className="tm" type="button" aria-label={paused ? "Retomar animação" : "Pausar animação"} aria-pressed={paused} title={paused ? "Retomar animação" : "Pausar animação"} onClick={()=>setPaused(value=>!value)}><svg viewBox="0 0 24 24" aria-hidden="true">{paused?<path d="m9 5 10 7-10 7z"/>:<path d="M9 5v14M15 5v14"/>}</svg></button>
        <button className="tm" type="button" onClick={toggleTheme} aria-label="Trocar entre claro e escuro" title="Claro ou escuro"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg></button></div>
      </div>
      <div className="cx">
        <h1 id="access-title">Entre na sua conta</h1>
        <p className="sub">Obras, ordens de serviço, equipes e financeiro no mesmo lugar.</p>
        {links ? <>
          <p className="access-note">Entre no ambiente da sua operação. E-mail, senha, recuperação e código de verificação são tratados exclusivamente pela plataforma Dr. Tasks.</p>
          <a className="bt" href={links.login} rel="noreferrer">Entrar no Dr. Tasks <span aria-hidden="true">→</span></a>
          <p className="access-destination">Destino: <strong>{new URL(links.login).host}</strong></p>
          <p className="nv"><a className="lk" href={links.recovery} rel="noreferrer">Esqueci minha senha</a></p>
        </> : <p className="access-note" role="alert">O endereço de acesso não está configurado corretamente. <Link className="lk" href="/contato">Fale com o suporte.</Link></p>}
        <p className="nv"><Link className="lk" href="/">← Voltar ao site</Link></p>
      </div>
      <footer className="rp"><span>© Dr. Tasks</span><nav aria-label="Informações"><Link className="lk" href="/termos">Termos de uso</Link><Link className="lk" href="/privacidade">Privacidade</Link><Link className="lk" href="/contato">Suporte</Link></nav></footer>
    </section>
    {/* Only the static, repository-owned original drawing; no prototype authentication script. */}
    <div ref={art} className="access-art" dangerouslySetInnerHTML={{__html:blueprint}}/>
  </main>;
}
