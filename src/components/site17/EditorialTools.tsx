"use client";
import {useState,useRef} from "react";
import Link from "next/link";
import {calculateTool,estimatePlan,type Comparison,type Field,type ToolConfig,type Values,type Outcome} from "@/lib/site17Math";
function FieldInput({field,value,onChange}:{field:Field;value:string;onChange:(v:string)=>void}){
  return <label className={field.kind==="textarea"?"s17-textarea":field.kind==="checkbox"?"s17-check":""}>
    {field.kind==="checkbox"?<><input type="checkbox" checked={value==="true"} onChange={e=>onChange(String(e.target.checked))}/>{field.label}</>:<>{field.label}{field.kind==="select"?<select value={value} onChange={e=>onChange(e.target.value)}>{field.options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>:field.kind==="textarea"?<textarea rows={9} value={value} maxLength={40000} onChange={e=>onChange(e.target.value)}/>:<input inputMode={field.kind==="number"?"decimal":undefined} value={value} maxLength={150} onChange={e=>onChange(e.target.value)}/>}</>}
  </label>
}
export function EditorialTool({slug,config,links}:{slug:string;config:ToolConfig;links:Record<string,string>}){
  const initial=()=>Object.fromEntries((config.fields??[]).map(f=>[f.name,f.value]));
  const [values,setValues]=useState<Values>(initial),[attempt,setAttempt]=useState<Outcome|null>(null);
  const resultRef=useRef<HTMLDivElement>(null);
  function update(name:string,value:string){setValues(s=>({...s,[name]:value}));setAttempt(null)}
  const fields=config.fields??[];
  const prefixes=[...new Set(fields.flatMap(f=>/^([a-z]+)_\d+_\d+$/.exec(f.name)?.[1]??[]))];
  const regular=fields.filter(f=>!/^([a-z]+)_\d+_\d+$/.test(f.name));
  return <section className="s17-tool" id="ferramenta">
    <h2>{config.questions?"Responda sobre sua empresa":"Preencha os campos"}</h2><p>{config.questions?"Marque a opção que corresponde à realidade atual.":"Os valores iniciais são exemplos fictícios. Substitua pelos seus números."} Os dados ficam nesta página e não são enviados ao servidor.</p>
    <form onSubmit={e=>{e.preventDefault();setAttempt(calculateTool(slug,values,config));requestAnimationFrame(()=>resultRef.current?.focus())}}>
      {config.questions?config.questions.map((q,i)=><fieldset className="s17-question" key={i}><legend>{q.label}</legend><div>{q.options.map(o=><label key={o.value}><input type="radio" name={"q"+i} checked={values["q"+i]===o.value} onChange={()=>update("q"+i,o.value)}/>{o.label}</label>)}</div></fieldset>):<>
        <div className="s17-tool-fields">{regular.map(f=><FieldInput key={f.name} field={f} value={values[f.name]??""} onChange={v=>update(f.name,v)}/>)}</div>
        {prefixes.map(prefix=>{const group=fields.filter(f=>f.name.startsWith(prefix+"_"));const cols=group.filter(f=>f.name.startsWith(prefix+"_0_"));const rows=[...new Set(group.map(f=>f.name.split("_")[1]))];return <div className="s17-table-scroll" key={prefix} tabIndex={0} role="region" aria-label={prefix==="eq"?"Equipe":prefix==="fx"?"Fluxo por mês":prefix==="dp"?"Despesas":"Obras"}><table><thead><tr>{cols.map(f=><th key={f.name}>{f.label.replace(/, linha \d+$/,"")}</th>)}</tr></thead><tbody>{rows.map(row=><tr key={row}>{group.filter(f=>f.name.split("_")[1]===row).map(f=><td key={f.name}><input aria-label={f.label} inputMode={f.kind==="number"?"decimal":undefined} value={values[f.name]??""} onChange={e=>update(f.name,e.target.value)} maxLength={150}/></td>)}</tr>)}</tbody></table></div>})}
      </>}
      <div className="s17-actions"><button className="s17-primary" type="submit">Ver resultado</button><button type="button" className="s17-outline" onClick={()=>{setValues(initial());setAttempt(null)}}>Restaurar exemplo</button></div>
    </form>
    <div ref={resultRef} tabIndex={-1} className="s17-result" aria-live="polite">
      {attempt&&("error" in attempt?<p role="alert" className="s17-error">{attempt.error}</p>:<>
        <h2>Resultado</h2><div className="s17-metrics">{attempt.result.metrics.map(([name,value])=><div key={name}><span>{name}</span><strong>{value}</strong></div>)}</div>
        {attempt.result.headers&&<div className="s17-table-scroll" tabIndex={0}><table><thead><tr>{attempt.result.headers.map((name,i)=><th key={i}>{name}</th>)}</tr></thead><tbody>{attempt.result.rows?.map((row,i)=><tr key={i}>{row.map((value,j)=><td key={j}>{value}</td>)}</tr>)}</tbody></table></div>}
        {attempt.result.recommendations?.map(rec=><article key={rec.title}><h3>{rec.title}</h3><p>{rec.text}</p>{rec.materials.filter(m=>Object.hasOwn(links,m)).map(m=><p key={m}><Link href={"/materiais-gratuitos/"+m}>{links[m]} →</Link></p>)}</article>)}
        {attempt.result.note&&<p>{attempt.result.note}</p>}
        <button className="s17-outline s17-no-print" type="button" onClick={()=>window.print()}>Imprimir ou salvar em PDF</button>
      </>)}
    </div>
  </section>
}
export function ComparisonTool({config}:{config:Comparison}){
  const [users,setUsers]=useState(config.users),[obras,setObras]=useState(config.obras),[checks,setChecks]=useState(config.checked);
  return <section id="conta" className="s17-comparison"><div className="wrap"><h2>A conta real da sua construtora</h2><p>Simulação com os valores publicados na referência de dezembro de 2026. Não é cotação atual. Confirme os valores e as condições com cada fornecedor; consulte os <Link href="/planos">planos do Dr. Tasks</Link>.</p>
    <div className="s17-compare-grid"><div className="s17-tool-fields"><label>Pessoas que vão usar o sistema: {users}<input type="range" min={1} max={40} value={users} onChange={e=>setUsers(Number(e.target.value))}/></label>{config.hasObras&&<label>Obras ao mesmo tempo: {obras}<input type="range" min={1} max={40} value={obras} onChange={e=>setObras(Number(e.target.value))}/></label>}
      {config.cks.map(([id,name])=><label className="s17-check" key={id}><input type="checkbox" checked={checks.includes(id)} onChange={e=>{const checked=e.target.checked;setChecks(s=>checked?[...s,id]:s.filter(x=>x!==id))}}/>{name}</label>)}</div>
      <ul className="s17-compare-results" aria-live="polite">{config.planos.map(p=>{const cost=estimatePlan(p,users,obras,checks);return <li key={p.nome}><strong>{p.nome}</strong><span>{p.nota}</span><b>{cost===null?p.na?"Preço não publicado":p.acima||"Plano maior ou recurso não disponível":p.cur+" "+cost.toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})+" / mês"}</b>{cost!==null&&<small>{p.cur} {(cost*12).toLocaleString("pt-BR",{minimumFractionDigits:2,maximumFractionDigits:2})} / ano (estimativa)</small>}</li>})}</ul>
    </div>
  </div></section>
}
