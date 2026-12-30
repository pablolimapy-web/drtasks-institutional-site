import type { Beat, Scene, PhoneScene, KanbanData } from "@/lib/v82Pages";
import { calculateDetail } from "./detailMath";
import { locateNarration } from "./narrationTimeline";

type Dispose = () => void;
function imageAt(images: HTMLImageElement[], index: number) {
  images.forEach((image, i) => {
    if (i === index && image.dataset.src) { image.src = image.dataset.src; }
    image.classList.toggle("on", i === index);
    image.setAttribute("aria-hidden", String(i !== index));
  });
}
// Own all timers, observers and listeners; Next navigation and React StrictMode both call dispose.
function lifetime() {
  const abort = new AbortController();
  const timers = new Set<number>();
  const observers: IntersectionObserver[] = [];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  function later(fn: () => void, ms: number) { const id = window.setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); }
  function clear() { timers.forEach(id => window.clearTimeout(id)); timers.clear(); }
  function on(target: EventTarget, type: string, listener: EventListener) { target.addEventListener(type, listener, { signal: abort.signal }); }
  function visibility(element: Element, changed: (visible: boolean) => void) {
    let visible = false;
    const update = () => changed(visible && !document.hidden && !reduced.matches);
    if (typeof IntersectionObserver !== "undefined") {
      const observer = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; update(); }, { threshold: .25 });
      observer.observe(element); observers.push(observer);
    } else { visible = true; update(); }
    on(document,"visibilitychange",update); on(reduced,"change",update);
  }
  return { later, clear, on, visibility, reduced, dispose: () => { clear(); observers.forEach(o => o.disconnect()); abort.abort(); } };
}

export function attachCalculator(root: HTMLElement): Dispose {
  const box = root.querySelector<HTMLElement>("#vc[data-t]");
  if (!box) return () => {};
  const life = lifetime(), inputs = Array.from(box.querySelectorAll<HTMLInputElement>("input[type=number]"));
  const outputs = [box.querySelector<HTMLElement>("#vcA"), box.querySelector<HTMLElement>("#vcB")];
  function update() {
    const results = calculateDetail(box?.dataset.t ?? "h", inputs.map(input => Number(input.value)));
    outputs.forEach((out,i) => { if (!out) return; const digits = out.dataset.u === "%" ? 1 : 2; out.textContent = (Number.isFinite(results[i])?results[i]:0).toLocaleString("pt-BR",{minimumFractionDigits:digits, maximumFractionDigits:digits}); });
  }
  inputs.forEach(input => life.on(input,"input",update)); update(); return life.dispose;
}

export function attachDesktop(root: HTMLElement, scenes: Scene[]): Dispose {
  const dp = root.querySelector<HTMLElement>("#dp");
  const view = dp?.querySelector<HTMLElement>(".dp-view"), cam = dp?.querySelector<HTMLElement>(".dp-cam");
  const pp = dp?.querySelector<HTMLButtonElement>(".dp-pp");
  if (!dp || !view || !cam || !pp || !scenes.length) return () => {};
  const life = lifetime(), images = Array.from(cam.querySelectorAll<HTMLImageElement>("img")), tabs = Array.from(dp.querySelectorAll<HTMLButtonElement>(".dp-tab"));
  const hl=dp.querySelector<HTMLElement>(".dp-hl"), note=dp.querySelector<HTMLElement>(".dp-note"), cur=dp.querySelector<HTMLElement>(".dp-cur1"), cur2=dp.querySelector<HTMLElement>(".dp-cur2"), hook=dp.querySelector<HTMLElement>(".dp-hook"), end=dp.querySelector<HTMLElement>(".dp-end");
  const capB=dp.querySelector<HTMLElement>(".dp-cap b"), capS=dp.querySelector<HTMLElement>(".dp-cap span"), ppT=pp.querySelector("span");
  let index=0, playing=false, wanted=true, visible=false;
  // SITE13 introduces 1700×900 captures (Chat, FluxOs, Tempo and Prancheta).
  // Coordinates are authored in the source viewport, not the physical image size.
  const ratio = view.style.aspectRatio.match(/^(\d+)\s*\/\s*(\d+)$/);
  const W = ratio ? Number(ratio[1]) : 1440, H = ratio ? Number(ratio[2]) : 900;
  const narration = dp.querySelector<HTMLAudioElement>('audio[data-site13-audio="desktop"]');
  let voiceDurations: number[] = [];
  try { voiceDurations = JSON.parse(narration?.dataset.site13Durations ?? "[]"); } catch { /* reviewed catalog fallback */ }
  if (voiceDurations.length !== scenes.length || voiceDurations.some(x => !Number.isFinite(x) || x <= 0)) voiceDurations = scenes.map(scene => scene.dur);
  let voiceScene = -1, voiceBeat = -1;
  function pos(el: HTMLElement|null,p: number[]) { if (el) { el.style.left=`${p[0]/W*100}%`; el.style.top=`${p[1]/H*100}%`; } }
  function pulse(el:HTMLElement|null) { if (!el) return; el.classList.remove("click"); void el.offsetWidth; el.classList.add("click"); }
  function beat(b: Beat, motion: boolean) {
    if (b.img !== undefined) imageAt(images,b.img);
    if (b.cam && cam && view) {
      const c=b.cam, f=(view.clientWidth<560&&b.fm)||b.f; let w=c[2];
      if (view.clientWidth<560 && w<W) w=Math.max(W*.26,w*.74);
      const cx=f?f[0]:c[0]+c[2]/2, cy=f?f[1]:c[1]+c[2]*H/W/2, h=w*H/W, over=f ? .16 : 0;
      const x=Math.min(Math.max(-over*w,cx-w/2),W-w+over*w), y=Math.min(Math.max(-over*h,cy-h/2),H-h+over*h), scale=W/w;
      cam.style.transform=motion?`translate(${-x/W*100*scale}%,${-y/H*100*scale}%) scale(${scale})`:"none";
      cam.style.setProperty("--inv",String(motion?1/scale:1));
    }
    if(b.cur)pos(cur,b.cur);
    if("hl" in b && hl) {hl.classList.toggle("on",Boolean(b.hl));if(b.hl){pos(hl,b.hl);hl.style.width=`${b.hl[2]/W*100}%`;hl.style.height=`${b.hl[3]/H*100}%`;}}
    if("note" in b && note){note.classList.remove("on");if(b.note){pos(note,[Number(b.note[0]),Number(b.note[1])]);note.classList.toggle("l",b.note[3]==="l");const label=note.querySelector("b");if(label)label.textContent=String(b.note[2]);note.classList.add("on");}}
    if("cur2" in b){cur2?.classList.toggle("on",Boolean(b.cur2));if(b.cur2)pos(cur2,b.cur2);}
    if(motion&&b.click)pulse(cur);if(motion&&b.click2)pulse(cur2);
    if("hook" in b)hook?.classList.toggle("on",motion&&Boolean(b.hook));if("end" in b)end?.classList.toggle("on",motion&&Boolean(b.end));
  }
  function select(i:number) {
    index=(i+scenes.length)%scenes.length;
    const scene=scenes[index];
    [note,hl,hook,end,cur2].forEach(el=>el?.classList.remove("on"));
    tabs.forEach((tab,k)=>{tab.setAttribute("aria-selected",String(k===index));tab.style.setProperty("--d",`${scene.dur}s`);const bar=tab.querySelector<HTMLElement>("i");if(bar){bar.style.animation="none";void bar.offsetWidth;bar.style.removeProperty("animation");}});
    if(capB)capB.textContent=scene.cap;if(capS)capS.textContent=scene.sub;
  }
  function show(i:number, run:boolean) {
    life.clear();select(i);const scene=scenes[index];
    if(!run){scene.beats.forEach(b=>beat(b,false));return;}
    scene.beats.forEach(b=>life.later(()=>beat(b,true),b.t*1000));life.later(()=>show(index+1,true),scene.dur*1000);
  }
  function pause(){playing=false;life.clear();dp?.classList.add("paused");pp?.setAttribute("aria-label","Continuar a animação");if(ppT)ppT.textContent=life.reduced.matches?"Ver passo a passo":"Continuar";}
  function play(){if(!visible||life.reduced.matches)return;playing=true;dp?.classList.remove("paused");pp?.setAttribute("aria-label","Pausar a animação");if(ppT)ppT.textContent="Pausar";show(index,true);}
  function stopVoice(){narration?.pause();voiceScene=-1;voiceBeat=-1;}
  function toggle(){stopVoice();if(life.reduced.matches){show((index+1)%Math.max(1,tabs.length),false);return;}wanted=!playing;if(wanted)play();else pause();}
  function syncVoice() {
    if (!narration) return;
    const position = locateNarration(narration.currentTime,narration.duration,voiceDurations);
    const scene = scenes[position.index];
    const at = position.progress * scene.dur;
    const next = scene.beats.reduce((last,b,i) => b.t <= at ? i : last,-1);
    if (voiceScene !== position.index || next < voiceBeat) {
      select(position.index);
      // A closing card has no image of its own; retain the preceding last captured image.
      const prior = scenes.slice(0,position.index).flatMap(item => item.beats).filter(item => item.img !== undefined).at(-1);
      if (prior?.img !== undefined) imageAt(images,prior.img);
      voiceScene=position.index;voiceBeat=-1;
    }
    for (let i=voiceBeat+1;i<=next;i++) beat(scene.beats[i],!life.reduced.matches);
    voiceBeat=next;
  }
  if (narration) {
    life.on(narration,"play",()=>{wanted=false;pause();voiceScene=-1;voiceBeat=-1;syncVoice();});
    life.on(narration,"timeupdate",()=>{if(!narration.paused)syncVoice();});
    life.on(narration,"seeked",()=>{wanted=false;pause();voiceScene=-1;voiceBeat=-1;syncVoice();});
    life.on(narration,"ended",syncVoice);
  }
  tabs.forEach((tab,i)=>{life.on(tab,"click",()=>{stopVoice();index=i;if(playing)show(i,true);else show(i,false);});life.on(tab,"keydown",(event)=>{const e=event as KeyboardEvent;const step=e.key==="ArrowRight"?1:e.key==="ArrowLeft"?-1:0;if(step||e.key==="Home"||e.key==="End"){e.preventDefault();const next=e.key==="Home"?0:e.key==="End"?tabs.length-1:(i+step+tabs.length)%tabs.length;tabs[next].focus();tabs[next].click();}});});
  life.on(pp,"click",toggle);life.on(view,"click",event=>{if(!(event.target instanceof Element)||!event.target.closest("a"))toggle();});
  show(0,false);pause();life.visibility(view,value=>{visible=value;if(visible&&wanted&&!playing)play();else if(!visible){pause();if(life.reduced.matches)show(Math.min(index,Math.max(0,tabs.length-1)),false);}});
  return ()=>{stopVoice();pause();life.dispose();};
}

export function attachPhone(root:HTMLElement, scenes:PhoneScene[]):Dispose {
  const el=root.querySelector<HTMLElement>("#ph"), pp=el?.querySelector<HTMLButtonElement>(".ph-pp");if(!el||!pp||!scenes.length)return()=>{};
  const life=lifetime(), imgs=Array.from(el.querySelectorAll<HTMLImageElement>(".ph-scr img")), lis=Array.from(el.querySelectorAll<HTMLElement>(".ph-steps li")), tap=el.querySelector<HTMLElement>(".ph-tap"), cap=el.querySelector<HTMLElement>(".ph-cap");
  const frames=scenes.flatMap((s,si)=>s.frames.map(f=>({...f,si})));if(!frames.length)return life.dispose;
  let index=0,visible=false,wanted=true,playing=false;
  const narrations = Array.from(el.querySelectorAll<HTMLAudioElement>('audio[data-site13-audio="phone"]'));
  function stopVoice(){narrations.forEach(audio=>audio.pause());}
  function syncVoice(audio:HTMLAudioElement) {
    const si=Number(audio.dataset.site13Step), scene=scenes[si];
    if(!scene)return;
    const position=locateNarration(audio.currentTime,audio.duration,scene.frames.map(frame=>frame.dur));
    const first=frames.findIndex(frame=>frame.si===si);
    if(first>=0 && index!==first+position.index)show(first+position.index);
  }
  for(const audio of narrations) {
    life.on(audio,"play",()=>{wanted=false;pause();syncVoice(audio);});
    life.on(audio,"timeupdate",()=>{if(!audio.paused)syncVoice(audio);});
    life.on(audio,"seeked",()=>{wanted=false;pause();syncVoice(audio);});
    life.on(audio,"ended",()=>syncVoice(audio));
  }
  function show(i:number){index=(i+frames.length)%frames.length;const f=frames[index];imageAt(imgs,f.i);lis.forEach((li,j)=>{li.classList.toggle("on",j===f.si);li.classList.toggle("done",j<f.si);li.querySelector("button")?.setAttribute("aria-current",j===f.si?"step":"false");const bar=li.querySelector<HTMLElement>("em");if(bar)bar.style.width=j<f.si?"100%":j===f.si?`${(scenes[f.si].frames.findIndex(x=>x.i===f.i)+1)/scenes[f.si].frames.length*100}%`:"0";});if(cap)cap.textContent=scenes[f.si].cap;tap?.classList.remove("go");}
  function cycle(){life.clear();show(index);const f=frames[index];if(f.tap&&tap){const p=f.tap;life.later(()=>{tap.style.left=`${p[0]/390*100}%`;tap.style.top=`${p[1]/844*100}%`;tap.classList.add("go");},Math.max(0,f.dur-.85)*1000);}life.later(()=>{index=(index+1)%frames.length;cycle();},f.dur*1000);}
  function pause(){playing=false;life.clear();el?.classList.add("paused");pp?.setAttribute("aria-label","Continuar a animação");}
  function play(){if(!visible||life.reduced.matches)return;playing=true;el?.classList.remove("paused");pp?.setAttribute("aria-label","Pausar a animação");cycle();}
  lis.forEach((li,j)=>{const b=li.querySelector("button");if(b)life.on(b,"click",()=>{stopVoice();const i=frames.findIndex(f=>f.si===j);if(i>=0){show(i);if(playing)cycle();}});});
  life.on(pp,"click",()=>{stopVoice();if(life.reduced.matches){show(index+1);return;}wanted=!playing;wanted?play():pause();});show(0);pause();life.visibility(el,v=>{visible=v;if(v&&wanted&&!playing)play();else if(!v)pause();});return ()=>{stopVoice();pause();life.dispose();};
}

export function attachVitrine(root:HTMLElement):Dispose {
  const box=root.querySelector<HTMLElement>("[data-vtx]");if(!box)return()=>{};
  const life=lifetime(), imgs=Array.from(box.querySelectorAll<HTMLImageElement>(".vtx-vp img")), buttons=Array.from(box.querySelectorAll<HTMLButtonElement>(".vtx-s button"));let index=0,manual=false;
  function show(i:number){index=i;imgs.forEach(img=>{const y=Number(img.dataset.y?.split(",")[i]);if(Number.isFinite(y))img.style.transform=`translateY(-${y}%)`;});buttons.forEach((b,k)=>{b.classList.toggle("on",k===i);if(k===i)b.setAttribute("aria-current","true");else b.removeAttribute("aria-current");});}
  function next(){life.clear();if(!manual&&buttons.length)life.later(()=>{show((index+1)%buttons.length);next();},2800);}
  buttons.forEach((b,i)=>life.on(b,"click",()=>{manual=true;life.clear();show(i);}));show(0);life.visibility(box,v=>{if(v)next();else life.clear();});return life.dispose;
}

// Kanban simulation uses the original screenshot for every allowed state, never an API mutation.
export function attachKanban(root:HTMLElement,data:KanbanData):Dispose {
  const box=root.querySelector<HTMLElement>("[data-kbx]"), stage=box?.querySelector<HTMLElement>(".kbx-stage"), image=box?.querySelector<HTMLImageElement>(".kbx-img"),layer=box?.querySelector<HTMLElement>(".kbx-layer"),msg=box?.querySelector<HTMLElement>(".kbx-msg");
  if(!box||!stage||!image||!layer||!msg)return()=>{};
  const life=lifetime(),ids=["14","16","24","19"],names:Record<string,string>={14:"Alvenaria do muro lateral (28 m)",16:"Eletrodutos e caixas embutidas",24:"Base e trilho do portão",19:"Infraestrutura CFTV e interfone"},columns:Record<string,string>={k2:"A fazer",k3:"Em execução",k4:"Aguardando material",k5:"Impedida",k6:"Em aprovação",k7:"Concluída"};
  const dep:Record<string,number>={24:0,19:1},cards:Record<string,HTMLButtonElement>={},targets:Record<string,HTMLButtonElement>={};let key="1100",selected:string|null=null;
  function pct(b:HTMLElement,p:number[]){b.style.left=`${p[0]/972*100}%`;b.style.top=`${p[1]/760*100}%`;b.style.width=`${p[2]/972*100}%`;b.style.height=`${p[3]/760*100}%`;}
  function say(kind:string,label:string,text:string){if(!msg)return;msg.className=`kbx-msg ${kind}`;const b=msg.querySelector("b"),s=msg.querySelector("span");if(b)b.textContent=label;if(s)s.textContent=text;}
  function pick(id:string|null){selected=id;box?.classList.toggle("pick",Boolean(id));ids.forEach(i=>{cards[i].classList.toggle("sel",i===id);cards[i].setAttribute("aria-pressed",String(i===id));});Object.values(targets).forEach(b=>{b.disabled=!id;});}
  function show(k:string){if(!data.positions[k]||!image)return;key=k;image.src=`/v82/img/kb-${key}.webp`;ids.forEach(id=>{const p=data.positions[key][id];pct(cards[id],p.slice(1).map(Number));cards[id].setAttribute("aria-label",`Tarefa T-0412-${id}, ${names[id]}, na coluna ${columns[String(p[0])]}. Selecionar para mover.`);});}
  function drop(id:string,col:string){const a=key.split("").map(Number),i=ids.indexOf(id),s=a[i],from=String(data.positions[key][id][0]);pick(null);if(col===from||!columns[col])return;let next:number|null=null;
    if(col==="k3"&&s===0){if(dep[id]===undefined||a[dep[id]]===2)next=1;else say("no","O sistema respondeu",`Não dá para iniciar: depende de T-0412-${ids[dep[id]]}.`);}
    else if(col==="k7"&&s===1)next=2;
    else if(col==="k7")say("no","Nesta demonstração","A tarefa passa por Em execução antes de ser concluída.");
    else say("no","Nesta demonstração","Essa mudança não está disponível neste estado. No sistema, impedimentos e reaberturas exigem motivo.");
    if(next===null)return;a[i]=next;const k=a.join("");if(data.positions[k]){show(k);say("ok","O sistema respondeu",`T-0412-${id} ${next===1?"em execução":"concluída"}`);}
  }
  layer.replaceChildren();Object.entries(columns).forEach(([col,label])=>{const b=document.createElement("button");b.type="button";b.className="kbx-col";b.disabled=true;b.setAttribute("aria-label",`Mover a tarefa selecionada para ${label}`);pct(b,data.columns[col]);life.on(b,"click",()=>{if(selected)drop(selected,col);});layer.append(b);targets[col]=b;});
  ids.forEach(id=>{const b=document.createElement("button");b.type="button";b.className="kbx-card";cards[id]=b;layer.append(b);let origin:{x:number;y:number}|null=null, dragged=false;
    life.on(b,"pointerdown",e=>{const p=e as PointerEvent;if(p.button!==0)return;origin={x:p.clientX,y:p.clientY};dragged=false;try{b.setPointerCapture(p.pointerId);}catch{}});
    life.on(b,"pointerup",e=>{const p=e as PointerEvent;if(!origin||!stage)return;dragged=Math.abs(p.clientX-origin.x)+Math.abs(p.clientY-origin.y)>7;origin=null;if(!dragged)return;const rect=stage.getBoundingClientRect(),x=(p.clientX-rect.left)/rect.width*972,y=(p.clientY-rect.top)/rect.height*760;const col=Object.keys(columns).find(k=>{const r=data.columns[k];return x>=r[0]&&x<=r[0]+r[2]&&y>=r[1]&&y<=r[1]+r[3];});if(col)drop(id,col);});
    life.on(b,"pointercancel",()=>{origin=null;dragged=false;});life.on(b,"click",()=>{if(dragged){dragged=false;return;}pick(selected===id?null:id);if(selected)say("","Tarefa selecionada",`${names[id]}. Agora escolha a coluna de destino.`);});});
  const reset=box.querySelector(".kbx-reset");if(reset)life.on(reset,"click",()=>{pick(null);show("1100");say("","Experimente","Conclua Alvenaria do muro lateral e depois inicie Base e trilho do portão. A segunda depende da primeira.");});
  life.on(box,"keydown",event=>{if((event as KeyboardEvent).key==="Escape")pick(null);});show(key);pick(null);return()=>{life.dispose();layer.replaceChildren();};
}

// Fixed mobile CTA from the reference: hidden at the top and while the real form is visible.
export function attachMobileCta(root:HTMLElement):Dispose {
  const bar=root.querySelector<HTMLElement>("#mb"), form=root.querySelector<HTMLElement>("#demo");
  if(!bar||!form)return()=>{};
  const life=lifetime(), mobile=window.matchMedia("(max-width:640px)");
  function update(){if(!bar||!form)return;const rect=form.getBoundingClientRect(), formVisible=rect.top<window.innerHeight&&rect.bottom>0;const show=mobile.matches&&window.scrollY>520&&!formVisible;bar.hidden=!show;bar.classList.toggle("on",show);}
  life.on(window,"scroll",update);life.on(window,"resize",update);life.on(mobile,"change",update);update();return life.dispose;
}

// Before/after cards remain readable without JS. Motion highlights each result as it becomes visible.
export function attachSite13Comparisons(root:HTMLElement):Dispose {
  const life=lifetime();
  const rows=Array.from(root.querySelectorAll<HTMLElement>(".pnx-l > li"));
  const reveal=()=>rows.forEach(row=>row.classList.add("in"));
  if(life.reduced.matches||typeof IntersectionObserver==="undefined"){reveal();return life.dispose;}
  for(const row of rows)life.visibility(row,visible=>{if(visible)row.classList.add("in");});
  life.on(life.reduced,"change",()=>{if(life.reduced.matches)reveal();});
  return life.dispose;
}

export function attachSite13Flow(root:HTMLElement):Dispose {
  const flow=root.querySelector<HTMLElement>("[data-site13-flow]");if(!flow)return()=>{};
  const life=lifetime();
  const buttons=Array.from(flow.querySelectorAll<HTMLButtonElement>("button[data-site13-index]"));
  const images=Array.from(flow.querySelectorAll<HTMLImageElement>("img[data-site13-index]"));
  const stage=flow.querySelector<HTMLElement>(".site13-flow-screen");
  const status=flow.querySelector<HTMLElement>(".site13-flow-status");
  const playButton=flow.querySelector<HTMLButtonElement>(".site13-flow-play");
  const voice=flow.querySelector<HTMLAudioElement>('audio[data-site13-audio="flow"]');
  const labels=["Informações das tarefas e da equipe.","Obras organizadas por estágio.","Contrato e situação financeira.","Prazos e datas da operação.","Compras e arquivos de cada obra.","Todas as informações reunidas em uma tela."];
  let index=buttons.length-1,running=false;
  function show(next:number,animate:boolean) {
    index=Math.max(0,Math.min(next,buttons.length-1));
    for(const b of buttons)b.setAttribute("aria-pressed",String(Number(b.dataset.site13Index)===index));
    for(const img of images)img.hidden=Number(img.dataset.site13Index)!==index;
    if(status)status.textContent=labels[index]??"Visão consolidada.";
    stage?.classList.remove("is-changing");
    if(animate&&!life.reduced.matches&&stage){void stage.offsetWidth;stage.classList.add("is-changing");}
  }
  function stop(){running=false;life.clear();if(playButton)playButton.textContent=life.reduced.matches?"Próxima etapa":"Reproduzir animação";}
  function cycle(){if(!running)return;show(index,true);if(index===buttons.length-1){stop();return;}life.later(()=>{index++;cycle();},1800);}
  buttons.forEach(b=>life.on(b,"click",()=>{voice?.pause();stop();show(Number(b.dataset.site13Index),true);}));
  if(playButton)life.on(playButton,"click",()=>{
    voice?.pause();
    if(life.reduced.matches){show((index+1)%buttons.length,false);return;}
    if(running){stop();return;}running=true;playButton.textContent="Pausar animação";index=0;cycle();
  });
  if(voice){
    const sync=()=>{const p=locateNarration(voice.currentTime,voice.duration,buttons.map(()=>1));if(p.index!==index)show(p.index,true);};
    life.on(voice,"play",()=>{stop();sync();});life.on(voice,"timeupdate",()=>{if(!voice.paused)sync();});life.on(voice,"seeked",sync);life.on(voice,"ended",()=>show(buttons.length-1,false));
  }
  life.visibility(flow,visible=>{if(!visible)stop();});
  show(index,false);stop();return()=>{voice?.pause();stop();life.dispose();};
}

// A second reference visual accumulates each area instead of swapping screenshots.
export function attachSite13Collection(root:HTMLElement):Dispose {
  const box=root.querySelector<HTMLElement>("[data-site13-collection]");if(!box)return()=>{};
  const life=lifetime();
  const cards=Array.from(box.querySelectorAll<HTMLElement>(".site13-collection-steps li"));
  const cells=Array.from(box.querySelectorAll<HTMLElement>(".site13-collection-grid > div"));
  const count=box.querySelector(".site13-collection-count");
  const button=box.querySelector<HTMLButtonElement>(".site13-collection-play");
  const voice=box.querySelector<HTMLAudioElement>('audio[data-site13-audio="collection"]');
  let current=cards.length,running=false;
  function show(n:number){current=Math.max(0,Math.min(n,cards.length));cards.forEach((card,i)=>card.classList.toggle("is-collected",i<current));cells.forEach((cell,i)=>cell.classList.toggle("is-collected",i<current));if(count)count.textContent=`${current} de ${cards.length} áreas`;}
  function stop(){running=false;life.clear();if(button)button.textContent=life.reduced.matches?"Próxima área":"Ver a coleta";}
  function next(){if(!running)return;show(current+1);if(current===cards.length){stop();return;}life.later(next,1300);}
  if(button)life.on(button,"click",()=>{voice?.pause();if(life.reduced.matches){show(current===cards.length?0:current+1);return;}if(running){stop();return;}running=true;button.textContent="Pausar coleta";show(0);life.later(next,500);});
  if(voice){
    const sync=()=>{const pos=locateNarration(voice.currentTime,voice.duration,Array(cards.length+1).fill(1));if(pos.index!==current)show(pos.index);};
    life.on(voice,"play",()=>{stop();sync();});life.on(voice,"timeupdate",()=>{if(!voice.paused)sync();});life.on(voice,"seeked",sync);life.on(voice,"ended",()=>show(cards.length));
  }
  life.visibility(box,visible=>{if(!visible)stop();});show(cards.length);stop();
  return()=>{voice?.pause();stop();life.dispose();};
}

// Collapsing a transcript stops its audio rather than leaving an invisible player running.
export function attachSite13Narrations(root:HTMLElement):Dispose {
  const life=lifetime();
  const players=Array.from(root.querySelectorAll<HTMLAudioElement>("audio[data-site13-audio]"));
  for(const panel of root.querySelectorAll<HTMLDetailsElement>(".site13-narration"))life.on(panel,"toggle",()=>{if(!panel.open)panel.querySelectorAll<HTMLAudioElement>("audio").forEach(audio=>audio.pause());});
  return()=>{players.forEach(audio=>audio.pause());life.dispose();};
}
