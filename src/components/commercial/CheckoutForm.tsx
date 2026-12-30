"use client";
import {useEffect,useRef,useState} from "react";
import type {FormEvent} from "react";
import type {PublicCheckout,Period} from "@/lib/site15Checkout";

const money=(cents:number)=>(cents/100).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const safeHost=(url:string,environment:PublicCheckout["environment"])=>{
  try{const u=new URL(url);return u.protocol==="https:"&&!u.port&&!u.username&&!u.password&&u.hostname===(environment==="sandbox"?"sandbox.asaas.com":"asaas.com")&&/^\/checkoutSession\/show(?:\/|$)/.test(u.pathname);}
  catch{return false;}
};
export function CheckoutForm({offer}:{offer:PublicCheckout}){
  const {catalog:cat}=offer;
  const [period,setPeriod]=useState<Period>("a"),[extras,setExtras]=useState<string[]>([]),[count,setCount]=useState(0);
  const [hydrated,setHydrated]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[link,setLink]=useState<string|null>(null);
  const lock=useRef(false),attempt=useRef<{fingerprint:string;uuid:string}|null>(null);
  useEffect(()=>{
    if(location.hash==="#m"||location.hash==="#a")setPeriod(location.hash==="#m"?"m":"a");
    setHydrated(true);
  },[]);
  const base=period==="a"?cat.annualEquivalentCents:cat.monthlyCents;
  const selected=cat.extras.filter(x=>extras.includes(x.id));
  const monthly=base+selected.reduce((n,x)=>n+x.cents,0)+count*cat.userCents;
  const yearly=period==="a"&&offer.annualBilling==="yearly";
  const charge=monthly*(yearly?12:1),cycle=yearly?"YEARLY":"MONTHLY";
  const active=hydrated&&offer.mode!=="off",needsCompany=offer.mode==="backend",sandbox=offer.environment==="sandbox";
  const reset=()=>{setLink(null);setMessage("");};
  async function onSubmit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(lock.current||!active||link)return;
    const fd=new FormData(e.currentTarget),get=(name:string)=>String(fd.get(name)||"").trim();
    if(!fd.has("consent")){setMessage("Confirme as condições antes de continuar.");return;}
    const company=needsCompany?{company:get("company"),cnpj:get("cnpj"),contact:get("contact"),email:get("email"),whatsapp:get("whatsapp")}:null;
    const payload={cart:{plan:"essential",period,extras:selected.map(x=>x.id),extraUsers:count},company,website:get("website"),
      version:offer.version,termsVersion:offer.termsVersion,consent:true,acceptedChargeCents:charge,acceptedCycle:cycle,environment:offer.environment};
    lock.current=true;setBusy(true);setMessage("");
    try{
      const bytes=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(JSON.stringify(payload))));
      const fingerprint=Array.from(bytes,n=>n.toString(16).padStart(2,"0")).join("");
      const eventId=attempt.current?.fingerprint===fingerprint?attempt.current.uuid:crypto.randomUUID();
      attempt.current={fingerprint,uuid:eventId};
      const r=await fetch("/api/checkout",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...payload,eventId}),signal:AbortSignal.timeout(30000)});
      let data;try{data=await r.json();}catch{throw new Error("Não foi possível preparar o checkout. Tente novamente.");}
      if(!r.ok)throw new Error(typeof data?.error==="string"?data.error:"Não foi possível preparar o checkout.");
      if(data?.status!=="awaiting_payment"||data.eventId!==eventId||data.environment!==offer.environment||data.chargeCents!==charge||data.version!==offer.version||typeof data.url!=="string"||!safeHost(data.url,offer.environment))throw new Error("Não foi possível validar o endereço de pagamento.");
      // Explicit second step rather than a blind redirect. This is not confirmation.
      setLink(data.url);setMessage("Checkout preparado. Continue no Asaas para concluir a contratação.");
    }catch(err){setMessage(err instanceof Error && err.name==="Error"?err.message:"Não foi possível preparar o checkout. Tente novamente.");}
    finally{lock.current=false;setBusy(false);}
  }
  return <section id="contratar" className="ct"><div className="wrap">
    <a className="ct-back" href="/planos">← Voltar aos planos</a>
    <div className="ct-head"><span className="eyebrow">Contratar</span><h1>Contrate o plano <span>Essencial</span>.</h1><p>Escolha o período, marque os extras que quiser e siga para o pagamento.</p></div>
    {!hydrated?<p className="v82-preview-note" role="status">Carregando contratação…</p>:!active?<p className="v82-preview-note" role="status">Simulação de contratação. Valores e condições aguardam aprovação. Nenhum pagamento ou dado cadastral será enviado.</p>:sandbox?<p className="v82-preview-note" role="status">Ambiente de teste Asaas. Utilize somente dados fictícios; não há cobrança real.</p>:null}
    <form className="ct-grid" method="post" onSubmit={onSubmit} onChange={reset}>
      <div className="ct-main">
        <section className="ct-box" aria-labelledby="ct-h1">
          <h2 id="ct-h1"><i>1</i>Seu plano</h2>
          <div className="ct-plan"><div><span className="ct-tagp">Plano escolhido</span><h3>Essencial</h3><p>{cat.includedUsers} usuários e obras ilimitadas.</p></div><div className="ct-pv"><small>R$</small><b>{base/100}</b><span>/mês</span></div></div>
          <div className="ct-tg" role="group" aria-label="Período">
            <button type="button" aria-pressed={period==="m"} disabled={busy||!!link} onClick={()=>{setPeriod("m");reset();}}>Mensal<small>sem desconto</small></button>
            <button type="button" aria-pressed={period==="a"} disabled={busy||!!link} onClick={()=>{setPeriod("a");reset();}}>Anual<small>aprox. 20% no plano</small></button>
          </div>
          <p className="ct-note">{period==="m"?"Cobrança mensal.":offer.annualBilling==="yearly"?"Valor mensal equivalente. Cobrança anual integral.":offer.annualBilling==="monthly-commitment"?"Cobrança mensal com compromisso de 12 meses.":"Valor mensal equivalente. Periodicidade da cobrança a confirmar."}</p>
        </section>
        <section className="ct-box" aria-labelledby="ct-h2">
          <h2 id="ct-h2"><i>2</i>Módulos extras<small>opcional</small></h2>
          <p className="ct-sub">Marque o que quiser incluir. Cada extra entra na mesma cobrança.</p>
          <div className="ct-ex">
            {cat.extras.map(x=><label className={"ct-x"+(extras.includes(x.id)?" on":"")} key={x.id}><input name="extra" type="checkbox" value={x.id} checked={extras.includes(x.id)} disabled={busy||!!link} onChange={e=>{const checked=e.target.checked;setExtras(old=>checked?[...old,x.id]:old.filter(id=>id!==x.id));}}/><i aria-hidden="true"/><div><b>{x.name}</b><span>{x.description}</span></div><em>+ R$ {x.cents/100}<small>/mês</small></em></label>)}
          </div>
          <div className="ct-us"><div><b>Usuário extra</b><span>Além dos {cat.includedUsers} do plano. {money(cat.userCents)} por usuário, por mês.</span></div><div className="ct-st"><button type="button" aria-label="Menos um usuário" disabled={count===0||busy||!!link} onClick={()=>{setCount(n=>Math.max(0,n-1));reset();}}>−</button><output aria-live="polite">{count}</output><button type="button" aria-label="Mais um usuário" disabled={count===cat.maxExtraUsers||busy||!!link} onClick={()=>{setCount(n=>Math.min(cat.maxExtraUsers,n+1));reset();}}>+</button></div></div>
        </section>
        <section className="ct-box" aria-labelledby="ct-h3">
          <h2 id="ct-h3"><i>3</i>Dados da empresa</h2>
          {offer.mode==="sandbox"?<p className="ct-sub">Preencha os dados fictícios diretamente na página de teste do Asaas. O institucional não envia dados pessoais neste modo.</p>:<fieldset disabled={!active||busy||!!link} className="ct-details">
            <div className="ct-f">
              <label className="f full"><span>Empresa</span><input name="company" autoComplete="organization" required maxLength={180} placeholder="Nome da construtora"/></label>
              <label className="f"><span>CNPJ</span><input name="cnpj" autoComplete="off" maxLength={18} placeholder="00.000.000/0000-00" required/></label>
              <label className="f"><span>Responsável</span><input name="contact" autoComplete="name" maxLength={150} placeholder="Seu nome" required/></label>
              <label className="f"><span>E-mail</span><input name="email" type="email" autoComplete="email" maxLength={254} placeholder="nome@empresa.com.br" required/></label>
              <label className="f"><span>WhatsApp</span><input name="whatsapp" type="tel" autoComplete="tel" maxLength={30} placeholder="(43) 90000-0000" required/></label>
            </div>
          </fieldset>}
          <div hidden aria-hidden="true"><label>Site<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
          <label className="ck"><input type="checkbox" name="consent" required disabled={!active||busy||!!link}/><i aria-hidden="true"/><span>Concordo com os <a href="/termos" target="_blank" rel="noopener noreferrer">Termos de Uso</a> e com a <a href="/privacidade" target="_blank" rel="noopener noreferrer">Política de Privacidade</a> e aceito o valor e a periodicidade do resumo.</span></label>
        </section>
        <section className="ct-box ct-after" aria-labelledby="ct-h4"><h2 id="ct-h4">Depois da contratação</h2><ol className="ct-steps"><li><b>Validação do pagamento</b><span>A confirmação é realizada pelo sistema de cobrança.</span></li><li><b>Contato da equipe</b><span>Alinhe os próximos passos de implantação.</span></li><li><b>Acesso à plataforma</b><span>Após confirmação das condições e liberação pelo Dr. Tasks.</span></li></ol></section>
      </div>
      <aside className="ct-sum" aria-labelledby="ct-hs">
        <h2 id="ct-hs">Resumo do pedido</h2>
        <ul className="ct-ls"><li className="main"><span>Plano Essencial · {period==="a"?"anual":"mensal"}</span><span>{money(base)}</span></li>{selected.map(x=><li key={x.id}><span>{x.name}</span><span>{money(x.cents)}</span></li>)}{count>0&&<li><span>{count} usuário(s) extra(s)</span><span>{money(count*cat.userCents)}</span></li>}</ul>
        <div className="ct-tot" aria-live="polite"><span>{period==="a"?"Equivalente mensal":"Total por mês"}</span><b>{money(monthly)}</b></div>
        {period==="a"&&<p className="ct-pn">Total em 12 meses: {money(monthly*12)}</p>}
        {active?<p className="ct-pn">Cobrança {yearly?"anual":"mensal"}: <strong>{money(charge)}</strong>{sandbox?" · teste":""}</p>:<p className="ct-pn">Estimativa. Condições, implantação e pagamento a confirmar.</p>}
        {message&&<p className="ct-message" role={link?"status":"alert"}>{message}</p>}
        {link?<><a className="btn btn-p" href={link} rel="noreferrer">Continuar no Asaas →</a><p className="ct-pn">Ainda não é uma confirmação de pagamento.</p></>:<button className="btn btn-p" type="submit" disabled={!active||busy}>{busy?"Preparando checkout…":active?(sandbox?"Preparar checkout de teste":"Preparar checkout"):"Pagamento indisponível"}</button>}
        <p className="ct-safe"><svg aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><rect height="9" rx="2" width="14" x="5" y="11"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><span>{active?"Os dados de pagamento são informados no ambiente do Asaas.":"Nenhum pagamento será iniciado até a integração estar configurada."}</span></p>
        <a href="/demo" className="ct-alt">Prefiro ver uma demonstração antes</a>
      </aside>
    </form>
  </div></section>;
}
