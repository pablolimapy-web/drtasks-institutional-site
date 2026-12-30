"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {acknowledgeNotice,COOKIE_NOTICE_EVENT,COOKIE_NOTICE_KEY,noticeAcknowledged,resetNotice} from "@/lib/site19Cookies";
import "./cookies.css";

function storage():Storage|null{try{return window.localStorage;}catch{return null;}}
export function CookieNotice(){
  const [visible,setVisible]=useState(false);
  useEffect(()=>{
    const sync=()=>setVisible(!noticeAcknowledged(storage()));
    const onStorage=(e:StorageEvent)=>{if(e.key===COOKIE_NOTICE_KEY||e.key===null)sync();};
    sync();window.addEventListener("storage",onStorage);window.addEventListener(COOKIE_NOTICE_EVENT,sync);
    return()=>{window.removeEventListener("storage",onStorage);window.removeEventListener(COOKIE_NOTICE_EVENT,sync);};
  },[]);
  if(!visible)return null;
  return <aside className="s19-cookie-notice" aria-labelledby="s19-cookie-heading">
    <div><h2 id="s19-cookie-heading">Preferências de navegação</h2><p>Usamos armazenamento local para lembrar preferências do site. As categorias de publicidade e medição não estão ativadas nesta versão.</p></div>
    <div className="s19-cookie-actions"><Link className="s19-cookie-secondary" href="/cookies">Preferências</Link><button type="button" className="s19-cookie-primary" onClick={()=>{acknowledgeNotice(storage());setVisible(false);}}>Entendi</button></div>
  </aside>;
}
export function CookiePreferences(){
  const [status,setStatus]=useState("");
  return <div className="s19-cookie-preferences">
    <section><h2>Armazenamento funcional</h2><p>Ativo. Lembra o tema da tela de acesso, o aviso de preferências e se uma apresentação comercial já foi mostrada na sessão.</p></section>
    <section><h2>Medição de audiência</h2><p>Não ativada. O código institucional atual não instala uma ferramenta externa de medição. Eventos da interface da EVA podem existir em memória durante a navegação.</p></section>
    <section><h2>Publicidade</h2><p>Não ativada. O site não instala uma ferramenta de publicidade nesta versão.</p></section>
    <section><h2>Serviços externos</h2><p>Se você abrir WhatsApp, redes sociais, a aplicação, checkout externo ou iniciar conversa com a EVA, o serviço correspondente tem suas próprias práticas de tratamento e armazenamento. A ativação da EVA e da cobrança depende da configuração da empresa.</p></section>
    <div className="s19-cookie-actions"><button type="button" className="s19-cookie-primary" onClick={()=>{
      const ok=resetNotice(storage());window.dispatchEvent(new Event(COOKIE_NOTICE_EVENT));setStatus(ok?"Preferência removida. O aviso foi exibido novamente.":"Não foi possível acessar o armazenamento. Nenhuma preferência foi alterada.");
    }}>Exibir aviso novamente</button><Link href="/privacidade" className="s19-cookie-secondary">Política de privacidade (minuta)</Link></div>
    {status&&<p role="status">{status}</p>}
  </div>;
}
