// Pure browser-safe calculations. Input is local; no persistence/network.
export type Field = {name:string;label:string;kind:string;value:string;options:{value:string;label:string}[]};
export type Question = {area:string;label:string;options:{value:string;label:string}[]};
export type Area = {id:string;name:string;recommendation:string;materials:string[]};
export type ToolConfig = {fields?:Field[];questions?:Question[];areas?:Area[]};
export type Values = Record<string,string>;
export type Result = {metrics:[string,string][];headers?:string[];rows?:string[][];note?:string;recommendations?:{title:string;text:string;materials:string[]}[]};
export type Outcome = {result:Result}|{error:string};
const money = (n:number) => n.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const num = (n:number,d=2) => n.toLocaleString("pt-BR",{maximumFractionDigits:d});
const percent=(n:number)=>num(n*100,2)+"%";
export function parseBR(raw:string|undefined):number {
  const v=(raw??"").trim().replace(/^R\$\s*/,"").replace(/\s*%$/,"");
  if (!v || !/^-?(?:\d+(?:[.,]\d+)?|\d{1,3}(?:\.\d{3})+(?:,\d+)?)$/.test(v)) return NaN;
  const normalized=v.includes(",")?v.replace(/\./g,"").replace(",","."):/^-?\d{1,3}(\.\d{3})+$/.test(v)?v.replace(/\./g,""):v;
  const n=Number(normalized);
  return Number.isFinite(n)&&Math.abs(n)<=1e12?n:NaN;
}
const failure=(message:string):Outcome=>({error:message});
function requireNumber(v:Values,k:string,negative=false):number {
  const n=parseBR(v[k]);if(!Number.isFinite(n)||(!negative&&n<0))throw Error("Confira o valor de "+k+".");
  return n;
}
function positive(n:number,label:string){if(!(n>0))throw Error(label+" deve ser maior que zero.");return n}
function tax(n:number,label:string){if(n>=100)throw Error(label+" deve ser menor que 100%.");return n/100}
function grid(v:Values,prefix:string,count:number):string[][] {
  const entries:string[][]=[];
  for(let i=0;i<100&&Object.hasOwn(v,prefix+"_"+i+"_0");i++)entries.push(Array.from({length:count},(_,j)=>(v[prefix+"_"+i+"_"+j]??"").trim()));
  return entries;
}
function rowNumber(v:string,label:string,optional=false){if(optional&&v==="")return 0;const n=parseBR(v);if(!Number.isFinite(n)||n<0)throw Error("Confira "+label+".");return n}
export function calculateTool(slug:string,v:Values,config?:ToolConfig):Outcome {
  try {
    const n=(k:string,neg=false)=>requireNumber(v,k,neg);
    let result:Result;
    switch(slug) {
      case "calculadora-bdi": {
        const cost=positive(n("custo"),"Custo direto"), i=tax(n("pis")+n("cofins")+n("iss")+n("cprb"),"Tributos");
        const bdi=(1+(n("ac")+n("s")+n("g")+n("r"))/100)*(1+n("df")/100)*(1+n("l")/100)/(1-i)-1;
        result={metrics:[["BDI",percent(bdi)],["Preço de venda",money(cost*(1+bdi))],["Diferença sobre custo",money(cost*bdi)]],note:"Simulação com os percentuais informados. Confirme a incidência dos tributos com a contabilidade."};break;
      }
      case "calculadora-margem": {
        const value=positive(n("valor"),"Contrato"), taxes=value*tax(n("imp"),"Impostos"), costs=["mat","mo","emp","eq","adm","out"].reduce((s,k)=>s+n(k),0), mc=value-taxes-costs, overhead=value*n("rat")/100, net=mc-overhead;
        result={metrics:[["Margem de contribuição",money(mc)],["Margem de contribuição (%)",percent(mc/value)],["Resultado da obra",money(net)],["Resultado (%)",percent(net/value)]],headers:["Linha","Valor"],rows:[["Receita",money(value)],["Impostos",money(taxes)],["Custos diretos",money(costs)],["Rateio",money(overhead)],["Resultado",money(net)]]};break;
      }
      case "calculadora-mao-de-obra": {
        let total=0,people=0;const rows=grid(v,"eq",6).filter(r=>r.some(Boolean)).map((r,i)=>{
          if(!r[0])throw Error("Informe a função na linha "+(i+1)+".");
          const q=positive(rowNumber(r[1],"pessoas"),"Pessoas"), salary=rowNumber(r[2],"salário"), enc=rowNumber(r[3],"encargos"), ben=rowNumber(r[4],"benefícios"), hrs=positive(rowNumber(r[5],"horas"),"Horas");
          if(!Number.isInteger(q))throw Error("Pessoas deve ser um número inteiro.");
          const person=salary*(1+enc/100)+ben;people+=q;total+=person*q;return [r[0],num(q,0),money(person),money(person/hrs),money(person*q)];
        });if(!rows.length)throw Error("Informe ao menos uma função.");
        result={metrics:[["Custo mensal da equipe",money(total)],["Pessoas",num(people,0)],["Custo anual estimado",money(total*12)]],headers:["Função","Pessoas","Por pessoa/mês","Por hora","Total/mês"],rows};break;
      }
      case "simulador-fluxo-de-caixa": {
        let balance=n("saldo",true),min=n("min"),lowest=Infinity,month="",below=0;
        const rows=grid(v,"fx",3).map((r,i)=>{const label=r[0]||"Mês "+(i+1),income=rowNumber(r[1],"entradas do mês "+(i+1),true),expense=rowNumber(r[2],"saídas do mês "+(i+1),true);balance+=income-expense;if(balance<lowest){lowest=balance;month=label}if(balance<min)below++;return [label,money(income),money(expense),money(balance),balance<min?"Abaixo do mínimo":"Dentro do mínimo"];});
        if(!rows.length)throw Error("Informe os meses.");
        result={metrics:[["Menor saldo",money(lowest)],["Mês do menor saldo",month],["Saldo final",money(balance)],["Meses abaixo do mínimo",num(below,0)]],headers:["Mês","Entradas","Saídas","Saldo final","Situação"],rows};break;
      }
      case "calculadora-produtividade": {
        const qp=positive(n("qp"),"Quantidade total"),hp=positive(n("hp"),"Horas planejadas"),qe=positive(n("qe"),"Quantidade executada"),he=positive(n("he"),"Horas gastas");
        if(qe>qp)throw Error("Quantidade executada não pode superar a total.");
        const ip=hp/qp,ir=he/qe,remaining=qp-qe,projection=he+remaining*ir,extra=remaining*(ir-ip),unit=(v.un||"un").slice(0,20);
        result={metrics:[["Índice planejado",num(ip)+" h/"+unit],["Índice real",num(ir)+" h/"+unit],["Desvio",percent(ir/ip-1)],["Horas projetadas",num(projection)+" h"],["Diferença nas horas restantes",num(extra)+" h"]],note:"A projeção mantém a produtividade real até o fim."};
        if((v.ch??"").trim())result.metrics.push(["Diferença de custo restante",money(extra*n("ch"))]);break;
      }
      case "simulador-desconto-licitacao": {
        const o=positive(n("orc"),"Valor orçado"),c=n("custo"),t=tax(n("trib"),"Tributos"),d=tax(n("desc"),"Desconto"),m=tax(n("mmin"),"Margem mínima");
        if(t+m>=1)throw Error("Tributos mais margem devem somar menos de 100%.");
        const price=o*(1-d),profit=price*(1-t)-c,margin=profit/price,max=1-c/((1-t)*o),maxm=1-c/((1-t-m)*o);
        result={metrics:[["Preço ofertado",money(price)],["Resultado",money(profit)],["Margem",percent(margin)],["Desconto máximo sem prejuízo",max>=0?percent(max):"Nenhum"],["Desconto máximo com margem desejada",maxm>=0?percent(maxm):"Nenhum"]],note:(v.eng==="true"?(price/o<.75?"Proposta abaixo de 75% do valor orçado. ":price/o<.85?"Proposta abaixo de 85% do valor orçado. ":"")+"Para obras e serviços de engenharia, consulte as condições de exequibilidade e garantias do edital. ":"")+"Estimativa financeira, não determina habilitação ou exequibilidade jurídica."};break;
      }
      case "calculadora-custos-indiretos": {
        const months=positive(n("meses"),"Meses"),expense=grid(v,"dp",2).filter(r=>r.some(Boolean)).reduce((s,r)=>s+rowNumber(r[1],"despesa"),0),total=expense*months;
        const obras=grid(v,"ob",4).filter(r=>r.some(Boolean)).map(r=>{if(!r[0])throw Error("Informe o nome da obra.");return {name:r[0],rec:rowNumber(r[1],"receita"),cus:rowNumber(r[2],"custo",true),hor:rowNumber(r[3],"horas",true)}});
        const key=v.crit==="rec"||v.crit==="cus"||v.crit==="hor"?v.crit:null;if(!key)throw Error("Selecione o critério.");
        const base=positive(obras.reduce((s,r)=>s+r[key],0),"Base de rateio"),receita=obras.reduce((s,r)=>s+r.rec,0);
        result={metrics:[["Custo do escritório",money(total)],["Por mês",money(expense)],["Peso na receita",receita>0?percent(total/receita):"Indefinido"]],headers:["Obra","Receita","Participação","Rateio","Rateio / receita"],rows:obras.map(r=>[r.name,money(r.rec),percent(r[key]/base),money(total*r[key]/base),r.rec>0?percent(total*r[key]/base/r.rec):"Indefinido"])};break;
      }
      case "calculadora-curva-abc": {
        const a=tax(n("ca"),"Corte A"),b=tax(n("cb"),"Corte B");if(!(a>0&&b>a))throw Error("O corte A deve ser maior que zero e menor que B.");
        const lines=(v.lista??"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
        if(!lines.length||lines.length>500)throw Error("Informe de 1 a 500 itens.");
        const items=lines.map((line,i)=>{const sep=line.lastIndexOf(";")>=0?line.lastIndexOf(";"):line.lastIndexOf("\t");if(sep<=0)throw Error("Linha "+(i+1)+": use nome;valor.");return {name:line.slice(0,sep).trim(),value:rowNumber(line.slice(sep+1),"valor da linha "+(i+1))}}).sort((a,b)=>b.value-a.value);
        const total=positive(items.reduce((s,r)=>s+r.value,0),"Total"),counts={A:0,B:0,C:0};let accumulated=0;
        const rows=items.map(r=>{const cls=accumulated/total<a?"A":accumulated/total<b?"B":"C";accumulated+=r.value;counts[cls]+=r.value;return [r.name,money(r.value),percent(r.value/total),percent(accumulated/total),cls]});
        result={metrics:[["Total",money(total)],["Classe A",percent(counts.A/total)],["Classe B",percent(counts.B/total)],["Classe C",percent(counts.C/total)]],headers:["Item","Valor","% do total","Acumulado","Classe"],rows};break;
      }
      case "raio-x-da-construtora":case "diagnostico-financeiro": {
        if(!config?.questions?.length||!config.areas?.length)throw Error("Questionário indisponível.");
        const scores:Record<string,{score:number;max:number}>={};
        config.questions.forEach((q,i)=>{const value=v["q"+i];if(!q.options.some(o=>o.value===value))throw Error("Responda todas as perguntas.");if(value==="na")return;const entry=scores[q.area]??{score:0,max:0};entry.score+=Number(value);entry.max+=3;scores[q.area]=entry});
        const areas=config.areas.filter(a=>scores[a.id]?.max>0).map(a=>({...a,score:Math.round(scores[a.id].score/scores[a.id].max*100)}));
        if(!areas.length)throw Error("Responda ao menos uma área aplicável.");
        const score=Math.round(areas.reduce((s,a)=>s+a.score,0)/areas.length);
        result={metrics:[["Nota geral",score+" / 100"],["Nível",score<40?"Inicial":score<70?"Em estruturação":"Estruturada"]],headers:["Área","Nota / 100"],rows:areas.map(a=>[a.name,String(a.score)]),recommendations:[...areas].sort((a,b)=>a.score-b.score).slice(0,3).map(a=>({title:a.name+" · "+a.score+"/100",text:a.recommendation,materials:a.materials})),note:"Autoavaliação: média das áreas respondidas. Não é um benchmark de mercado."};break;
      }
      default:return failure("Ferramenta não encontrada.");
    }
    return {result};
  } catch(e){return failure(e instanceof Error?e.message:"Confira os dados informados.")}
}
export type Plan={nome:string;nota:string;cur:string;base?:number;inc?:number;extra?:number;per?:number;min?:number;maxU?:number;maxO?:number;sem?:string[];add?:Record<string,number>;na?:number;acima?:string;dt?:number};
export type Comparison={planos:Plan[];cks:string[][];nomes:Record<string,string>;users:number;obras:number;hasObras:boolean;checked:string[]};
export function estimatePlan(p:Plan,users:number,obras:number,checks:string[]):number|null {
  if(!Number.isInteger(users)||users<1||users>100||!Number.isInteger(obras)||obras<1||obras>100||p.na||p.maxU&&users>p.maxU||p.maxO&&obras>p.maxO||p.sem?.some(x=>checks.includes(x)))return null;
  return (p.base??0)+Math.max(0,users-(p.inc??0))*(p.extra??0)+Math.max(users,p.min??0)*(p.per??0)+Object.entries(p.add??{}).reduce((s,[k,v])=>s+(checks.includes(k)?v:0),0);
}
