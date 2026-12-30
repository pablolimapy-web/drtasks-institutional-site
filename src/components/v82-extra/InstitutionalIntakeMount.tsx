"use client";
import {useEffect,useRef,useState} from "react";
import {createPortal} from "react-dom";
import {contactChannels} from "@/lib/institutionalChannels";

export function InstitutionalIntakeMount({page}:{page:string}){
  const marker=useRef<HTMLSpanElement>(null),[target,setTarget]=useState<HTMLElement|null>(null);
  useEffect(()=>{
    if(page!=="parceiros"&&page!=="carreiras")return;
    setTarget(marker.current?.closest("main")?.querySelector<HTMLElement>("[data-site14-intake]")??null);
  },[page]);
  const career=page==="carreiras";
  const channels=contactChannels(career?"career":"partner",{
    whatsapp:process.env.NEXT_PUBLIC_EVA_WHATSAPP_NUMBER,
    commercialEmail:process.env.NEXT_PUBLIC_DRTASKS_COMMERCIAL_EMAIL,
    careersEmail:process.env.NEXT_PUBLIC_DRTASKS_CAREERS_EMAIL,
    careersEnabled:process.env.NEXT_PUBLIC_DRTASKS_CAREERS_CONTACT_ENABLED,
  });
  return <><span ref={marker} hidden/>{target&&createPortal(<div className="site19-direct-intake">
    <h3>{career?"Canal de candidaturas":"Fale sobre o programa de parceiros"}</h3>
    <p className="sub">{career?"As oportunidades apresentadas ainda dependem de confirmação. O site não coleta currículos.":"As condições do programa ainda dependem de confirmação. Consulte a equipe antes de iniciar indicações."}</p>
    {channels.length?channels.map((c,i)=><a key={c.href} className={i===0?"btn btn-p":"btn btn-g"} href={c.href} target={c.external?"_blank":undefined} rel={c.external?"noopener noreferrer":undefined}>{c.label}</a>):<p role="status">O canal específico de carreiras ainda não está disponível. Nenhum currículo pode ser enviado por esta página.</p>}
  </div>,target)}</>;
}
