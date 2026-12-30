"use client";
import {useId,useState} from "react";
import {contactChannels,contactDraft,operationSegments,operationSizes} from "@/lib/institutionalChannels";
import styles from "./DemoForm.module.css";

export function DemoForm({variant="default",kind="demo"}:{variant?:"default"|"v82";kind?:"demo"|"contact"}={}){
  const id=useId();
  const [segment,setSegment]=useState(""),[size,setSize]=useState(""),[context,setContext]=useState(""),[copyStatus,setCopyStatus]=useState("");
  const draft=contactDraft(kind,segment,size,context);
  const channels=contactChannels(kind,{
    whatsapp:process.env.NEXT_PUBLIC_EVA_WHATSAPP_NUMBER,
    commercialEmail:process.env.NEXT_PUBLIC_DRTASKS_COMMERCIAL_EMAIL,
  });
  async function copy(){
    try{await navigator.clipboard.writeText(draft);setCopyStatus("Mensagem copiada. Cole no canal de sua escolha e envie quando desejar.");}
    catch{setCopyStatus("Selecione e copie a mensagem abaixo manualmente.");}
  }
  return <div className={`${styles.formShell}${variant==="v82"?" "+styles.v82:""}`}>
    <div className={styles.formHead}><div><span>Conversa comercial</span><h2>{kind==="demo"?"Vamos preparar sua demonstração.":"Fale com nossa equipe."}</h2></div><p>Escolha o canal de atendimento. Se desejar, prepare uma breve mensagem antes de conversar.</p></div>
    <div className={styles.form}>
      <div className={styles.grid}>
        <div className={styles.field}><label htmlFor={id+"-segment"}>Segmento (opcional)</label><select id={id+"-segment"} value={segment} onChange={e=>{setSegment(e.target.value);setCopyStatus("");}}><option value="">Selecione</option>{operationSegments.map(v=><option key={v}>{v}</option>)}</select></div>
        <div className={styles.field}><label htmlFor={id+"-size"}>Pessoas na equipe (opcional)</label><select id={id+"-size"} value={size} onChange={e=>{setSize(e.target.value);setCopyStatus("");}}><option value="">Selecione</option>{operationSizes.map(v=><option key={v}>{v}</option>)}</select></div>
        <div className={styles.field+" "+styles.fieldFull}><label htmlFor={id+"-context"}>O que você quer organizar? (opcional)</label><textarea id={id+"-context"} value={context} maxLength={1000} onChange={e=>{setContext(e.target.value);setCopyStatus("");}} placeholder="Ex.: acompanhar o andamento de várias obras. Não inclua dados pessoais ou confidenciais."/></div>
      </div>
      <details className={styles.field}><summary>Ver mensagem preparada</summary><textarea aria-label="Mensagem preparada" value={draft} readOnly rows={5}/></details>
      <div className={styles.channelActions}><button className={styles.copyButton} type="button" onClick={()=>void copy()}>Copiar mensagem</button>{channels.map((c,i)=><a className={i===0?`button button-primary ${styles.submit}`:styles.copyButton} key={c.href} href={c.href} target={c.external?"_blank":undefined} rel={c.external?"noopener noreferrer":undefined}>{c.label}</a>)}</div>
      {copyStatus&&<p className={styles.status} role="status">{copyStatus}</p>}
      {copyStatus.startsWith("Selecione")&&<textarea readOnly aria-label="Mensagem para cópia manual" value={draft}/>}
      <p className={styles.channelNote}>A mensagem fica no navegador até você copiar. O site não envia nem confirma pedidos automaticamente. A conversa começa quando você enviar a mensagem no canal escolhido. <a href="/privacidade">Privacidade</a>.</p>
    </div>
  </div>;
}
