import { checkoutExtras } from "../../lib/v82ExtraData";
import { attachIaDemo } from "./iaMotion";
import { attachPricing } from "./precosMotion";
import { basePrice, checkoutMonthly, partnerEstimate, type Period } from "./extraMath";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const amount = (n: number) => n.toLocaleString("pt-BR", {minimumFractionDigits:2, maximumFractionDigits:2});
const whole = (n: number) => `R$ ${n.toLocaleString("pt-BR")}`;

// Only the static reference markup is enhanced. No prototype scripts or network calls.
export function attachExtra(root: HTMLElement, page: string) {
  const abort = new AbortController();
  const on = (el: EventTarget | null, event: string, fn: EventListener) => el?.addEventListener(event, fn, {signal: abort.signal});
  const get = <T extends HTMLElement = HTMLElement>(id: string) => root.querySelector<T>(`#${id}`);
  const text = (id: string, value: string) => { const el = get(id); if (el) el.textContent = value; };
  const all = <T extends HTMLElement = HTMLElement>(selector: string) => Array.from(root.querySelectorAll<T>(selector));
  const pressed = (buttons: HTMLButtonElement[], active: HTMLButtonElement) => buttons.forEach(b => b.setAttribute("aria-pressed", String(b===active)));
  const row = (list: HTMLElement | null, label: string, value: string, cls = "") => {
    if (!list) return;
    const li=document.createElement("li"), a=document.createElement("span"), b=document.createElement("span");
    li.className=cls; a.textContent=label; b.textContent=value; li.append(a,b); list.append(li);
  };
  const cleanups: (() => void)[] = [];

  if (page === "ia") cleanups.push(attachIaDemo(root));

  if (page === "precos") cleanups.push(attachPricing(root));

  if (page === "contratar") {
    let period:Period=window.location.hash==="#m"?"m":"a",users=0;
    const buttons=all<HTMLButtonElement>(".ct-tg button"), boxes=all<HTMLInputElement>("#ctEx input[type=checkbox]");
    const update=()=>{const chosen=checkoutExtras.filter(x=>boxes.some(b=>b.checked&&b.value===x.id)), list=get("ctLs");list?.replaceChildren();buttons.forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.c===period)));boxes.forEach(b=>b.closest(".ct-x")?.classList.toggle("on",b.checked));text("ctVal",String(basePrice(period)));text("ctNote",period==="a"?"20% abaixo do mensal.":"Sem desconto.");text("ctUsN",String(users));row(list,`Plano Essencial · ${period==="a"?"anual":"mensal"}`,brl(basePrice(period)),"main");chosen.forEach(x=>row(list,x.nome,brl(x.valor)));if(users)row(list,`${users} usuário(s) extra(s)`,brl(users*29));text("ctTot",`${brl(checkoutMonthly(period,chosen.map(x=>x.valor),users))} /mês`);text("ctPn","Estimativa mensal. Implantação, oferta e condições de pagamento a confirmar.");};
    buttons.forEach(b=>on(b,"click",()=>{period=b.dataset.c==="m"?"m":"a";update();}));boxes.forEach(b=>on(b,"change",update));on(get("ctUsM"),"click",()=>{users=Math.max(0,users-1);update();});on(get("ctUsP"),"click",()=>{users=Math.min(99,users+1);update();});update();
  }
  if(page==="parceiros"){
    const slider=get<HTMLInputElement>("paN");const update=()=>{if(!slider)return;const n=Number(slider.value),r=partnerEstimate(n);text("paNo",String(n));text("paUn",n===1?"cliente indicado":"clientes indicados");text("paMes",amount(r.monthly));text("paTot",amount(r.sixMonths));slider.style.setProperty("--p",`${(n-Number(slider.min))/(Number(slider.max)-Number(slider.min))*100}%`);slider.setAttribute("aria-valuetext",`${n} clientes`);};on(slider,"input",update);update();
  }
  return ()=>{cleanups.forEach(dispose=>dispose());abort.abort();};
}
