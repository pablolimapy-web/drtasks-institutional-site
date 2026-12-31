"use client";
import Link from "next/link";
import {useEffect,useState} from "react";
import {COOKIE_NOTICE_EVENT,clearMeasurementChoice,measurementChoice,saveMeasurementChoice,type MeasurementChoice} from "@/lib/site19Cookies";
import {CONSENT_KEY,updateConsent} from "@/lib/analytics";
import "./cookies.css";

function storage():Storage|null{try{return window.localStorage;}catch{return null;}}
function choose(choice:MeasurementChoice){
  saveMeasurementChoice(storage(),choice);
  updateConsent(choice==="granted");
  window.dispatchEvent(new Event(COOKIE_NOTICE_EVENT));
}

// Shown until the visitor decides on audience measurement. Until then Google Analytics runs without cookies.
export function CookieNotice(){
  const [visible,setVisible]=useState(false);
  useEffect(()=>{
    const sync=()=>setVisible(measurementChoice(storage())===null);
    const onStorage=(e:StorageEvent)=>{if(e.key===CONSENT_KEY||e.key===null)sync();};
    sync();window.addEventListener("storage",onStorage);window.addEventListener(COOKIE_NOTICE_EVENT,sync);
    return()=>{window.removeEventListener("storage",onStorage);window.removeEventListener(COOKIE_NOTICE_EVENT,sync);};
  },[]);
  if(!visible)return null;
  return <aside className="s19-cookie-notice" aria-labelledby="s19-cookie-heading">
    <div><h2 id="s19-cookie-heading">Preferências de navegação</h2><p>Usamos cookies de medição (Google Analytics) para entender quais páginas ajudam mais. Eles só são gravados se você aceitar. Não usamos cookies de publicidade. <Link href="/cookies">Saiba mais</Link>.</p></div>
    <div className="s19-cookie-actions"><button type="button" className="s19-cookie-secondary" onClick={()=>choose("denied")}>Só o essencial</button><button type="button" className="s19-cookie-primary" onClick={()=>choose("granted")}>Aceitar medição</button></div>
  </aside>;
}

export function CookiePreferences(){
  const [choice,setChoice]=useState<MeasurementChoice|null>(null),[status,setStatus]=useState("");
  useEffect(()=>{
    const sync=()=>setChoice(measurementChoice(storage()));
    sync();window.addEventListener(COOKIE_NOTICE_EVENT,sync);
    return()=>window.removeEventListener(COOKIE_NOTICE_EVENT,sync);
  },[]);
  const set=(next:MeasurementChoice)=>{choose(next);setStatus(next==="granted"?"Medição de audiência ativada.":"Medição de audiência desativada. O Google Analytics deixa de gravar cookies.");};
  return <div className="s19-cookie-preferences">
    <section><h2>Armazenamento essencial</h2><p>Sempre ativo. Lembra a sua escolha neste aviso, o tema da tela de acesso e se uma apresentação comercial já foi mostrada na sessão.</p></section>
    <section><h2>Medição de audiência</h2><p>{choice==="granted"?"Ativada.":choice==="denied"?"Desativada.":"Ainda não escolhida: desativada até você decidir."} Usamos o Google Tag Manager e o Google Analytics para contar visitas e cliques, como páginas vistas e botões de contato usados. Com a medição desativada, nenhum cookie de medição é gravado e o Google recebe só sinais sem identificação do navegador.</p>
      <div className="s19-cookie-actions"><button type="button" className={choice==="granted"?"s19-cookie-secondary":"s19-cookie-primary"} aria-pressed={choice==="granted"} onClick={()=>set("granted")}>Ativar medição</button><button type="button" className="s19-cookie-secondary" aria-pressed={choice==="denied"} onClick={()=>set("denied")}>Desativar medição</button></div></section>
    <section><h2>Publicidade</h2><p>Não usada. O site não instala ferramenta de publicidade e não compartilha a sua navegação para anúncios.</p></section>
    <section><h2>Serviços externos</h2><p>Se você abrir WhatsApp, redes sociais, a aplicação, o checkout ou iniciar conversa com a Eva, o serviço correspondente tem suas próprias práticas de tratamento e armazenamento.</p></section>
    <div className="s19-cookie-actions"><button type="button" className="s19-cookie-secondary" onClick={()=>{
      const ok=clearMeasurementChoice(storage());updateConsent(false);window.dispatchEvent(new Event(COOKIE_NOTICE_EVENT));setStatus(ok?"Escolha apagada. O aviso foi exibido novamente.":"Não foi possível acessar o armazenamento. Nenhuma preferência foi alterada.");
    }}>Exibir aviso novamente</button><Link href="/privacidade" className="s19-cookie-secondary">Política de privacidade</Link></div>
    {status&&<p role="status">{status}</p>}
  </div>;
}
