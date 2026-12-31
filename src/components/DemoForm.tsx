"use client";
import {useEffect,useId,useRef,useState,type FormEvent} from "react";
import {usePathname} from "next/navigation";
import {contactChannels,operationSegments,operationSizes} from "@/lib/institutionalChannels";
import {validateLead,type LeadErrors} from "@/lib/leadCapture";
import {trackEvent} from "@/lib/analytics";
import styles from "./DemoForm.module.css";

type Status = {kind:"idle"}|{kind:"sending"}|{kind:"sent"}|{kind:"failed";message:string};

// Lead form: name, e-mail and WhatsApp are required; the lead is registered by /api/leads.
export function DemoForm({variant="default",kind="demo"}:{variant?:"default"|"v82";kind?:"demo"|"contact"}={}){
  const id=useId(),page=usePathname();
  const [values,setValues]=useState({name:"",email:"",whatsapp:"",company:"",segment:"",size:"",message:"",website:""});
  const [consent,setConsent]=useState(false);
  const [errors,setErrors]=useState<LeadErrors>({});
  const [status,setStatus]=useState<Status>({kind:"idle"});
  const shownAt=useRef(0),result=useRef<HTMLParagraphElement>(null);
  useEffect(()=>{shownAt.current=Date.now();},[]);
  useEffect(()=>{
    if(status.kind!=="sent"&&status.kind!=="failed")return;
    // Keep the message clear of the fixed header: focus without the browser's jump, then center it.
    result.current?.focus({preventScroll:true});result.current?.scrollIntoView({block:"center"});
  },[status.kind]);
  const channels=contactChannels(kind,{whatsapp:process.env.NEXT_PUBLIC_EVA_WHATSAPP_NUMBER,commercialEmail:process.env.NEXT_PUBLIC_DRTASKS_COMMERCIAL_EMAIL});
  const whatsapp=channels.find(c=>c.href.startsWith("https://wa.me/"));
  const set=(field:keyof typeof values)=>(e:{target:{value:string}})=>{setValues(v=>({...v,[field]:e.target.value}));setErrors(x=>({...x,[field]:undefined}));};

  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(status.kind==="sending")return;
    const input={...values,consent,kind,page,elapsedMs:Date.now()-shownAt.current};
    const found=validateLead(input);
    setErrors(found);
    if(Object.keys(found).length){
      event.currentTarget.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
      return;
    }
    setStatus({kind:"sending"});
    try{
      const response=await fetch("/api/leads",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(input)});
      const body=await response.json().catch(()=>({})) as {accepted?:boolean;errors?:LeadErrors;error?:string};
      if(response.ok&&body.accepted){
        setStatus({kind:"sent"});
        trackEvent("generate_lead",{form_kind:kind,form_page:page});
        return;
      }
      if(body.errors)setErrors(body.errors);
      setStatus({kind:"failed",message:body.error??"Confira os campos destacados."});
    }catch{
      setStatus({kind:"failed",message:"Sem conexão no momento. Tente de novo ou fale pelo WhatsApp."});
    }
  }

  const field=(name:"name"|"email"|"whatsapp",label:string,props:Record<string,string>)=><div className={styles.field}>
    <label htmlFor={`${id}-${name}`}>{label}</label>
    <input id={`${id}-${name}`} name={name} required value={values[name]} onChange={set(name)} aria-invalid={errors[name]?true:undefined} aria-describedby={errors[name]?`${id}-${name}-e`:undefined} {...props}/>
    {errors[name]&&<p className={styles.error} id={`${id}-${name}-e`}>{errors[name]}</p>}
  </div>;

  return <div className={`${styles.formShell}${variant==="v82"?" "+styles.v82:""}`}>
    <div className={styles.formHead}><div><span>Conversa comercial</span><h2>{kind==="demo"?"Vamos preparar sua demonstração.":"Fale com nossa equipe."}</h2></div><p>Deixe seu contato. Nossa equipe responde em horário comercial, pelo WhatsApp ou por e-mail.</p></div>
    {status.kind==="sent"?<div className={styles.form}>
      <p ref={result} tabIndex={-1} className={`${styles.status} ${styles.success}`} role="status"><strong>Recebemos seus dados.</strong> Em breve alguém da equipe entra em contato{kind==="demo"?" para marcar a demonstração":""}.</p>
      {whatsapp&&<div className={styles.channelActions}><a className={styles.copyButton} href={whatsapp.href} target="_blank" rel="noopener noreferrer">Adiantar a conversa pelo WhatsApp</a></div>}
    </div>:<form className={styles.form} noValidate onSubmit={e=>void submit(e)}>
      <div className={styles.grid}>
        {field("name","Nome",{autoComplete:"name",maxLength:"120"})}
        {field("email","E-mail",{type:"email",autoComplete:"email",inputMode:"email",maxLength:"254"})}
        {field("whatsapp","WhatsApp",{type:"tel",autoComplete:"tel",inputMode:"tel",maxLength:"20",placeholder:"(11) 98888-7777"})}
        <div className={styles.field}><label htmlFor={id+"-company"}>Empresa (opcional)</label><input id={id+"-company"} name="company" autoComplete="organization" maxLength={160} value={values.company} onChange={set("company")}/></div>
        <div className={styles.field}><label htmlFor={id+"-segment"}>Segmento (opcional)</label><select id={id+"-segment"} name="segment" value={values.segment} onChange={set("segment")}><option value="">Selecione</option>{operationSegments.map(v=><option key={v}>{v}</option>)}</select></div>
        <div className={styles.field}><label htmlFor={id+"-size"}>Pessoas na equipe (opcional)</label><select id={id+"-size"} name="size" value={values.size} onChange={set("size")}><option value="">Selecione</option>{operationSizes.map(v=><option key={v}>{v}</option>)}</select></div>
        <div className={styles.field+" "+styles.fieldFull}><label htmlFor={id+"-message"}>O que você quer organizar? (opcional)</label><textarea id={id+"-message"} name="message" value={values.message} maxLength={1000} onChange={set("message")} aria-invalid={errors.message?true:undefined} placeholder="Ex.: acompanhar o andamento de várias obras."/>{errors.message&&<p className={styles.error}>{errors.message}</p>}</div>
        <div className={styles.honeypot} aria-hidden="true"><label htmlFor={id+"-website"}>Site</label><input id={id+"-website"} name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={set("website")}/></div>
      </div>
      <div className={styles.consent}>
        <input id={id+"-consent"} type="checkbox" checked={consent} onChange={e=>{setConsent(e.target.checked);setErrors(x=>({...x,consent:undefined}));}} aria-invalid={errors.consent?true:undefined} aria-describedby={errors.consent?`${id}-consent-e`:undefined}/>
        <label htmlFor={id+"-consent"}>Aceito que o Dr. Tasks use estes dados para entrar em contato sobre {kind==="demo"?"a demonstração":"o meu pedido"}, como explica a <a href="/privacidade">Política de Privacidade</a>.</label>
        {errors.consent&&<p className={styles.error} id={`${id}-consent-e`}>{errors.consent}</p>}
      </div>
      <div className={styles.footer}>
        <button className={`button button-primary ${styles.submit}`} type="submit" disabled={status.kind==="sending"}>{status.kind==="sending"?"Enviando…":kind==="demo"?"Solicitar demonstração":"Enviar"}</button>
        {whatsapp&&<p>Prefere conversar agora? <a href={whatsapp.href} target="_blank" rel="noopener noreferrer">Fale pelo WhatsApp</a>.</p>}
      </div>
      {status.kind==="failed"&&<p ref={result} tabIndex={-1} className={`${styles.status} ${styles.failure}`} role="alert">{status.message}</p>}
    </form>}
  </div>;
}
