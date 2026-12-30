import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { moduleDwell, moduleSlideDuration, moduleSwipe, comparisonDelay } from "../components/home-v82/homeMotion.ts";
const read=(name:string)=>readFileSync(`src/components/home-v82/${name}`,"utf8");
test("module dwell and wipe reproduce the v82 timings",()=>{
  assert.equal(moduleDwell(true),18000);assert.equal(moduleDwell(false),4000);assert.equal(moduleSlideDuration,1100);
  assert.match(read("home-v82.css"),/h82-module-in 1\.1s/);assert.match(read("home-v82.css"),/translateX\(-12%\)/);
});
test("only intentional horizontal swipes switch modules",()=>{
  assert.equal(moduleSwipe(-70,20),1);assert.equal(moduleSwipe(70,20),-1);assert.equal(moduleSwipe(40,80),0);assert.equal(moduleSwipe(36,0),0);assert.equal(moduleSwipe(0,60),0);
});
test("antes e depois uses the v82 .pnx list and its sequential timing",()=>{
  assert.equal(comparisonDelay(0),300);assert.equal(comparisonDelay(4),3300);
  const content=read("HomeV82Content.tsx");assert.equal((content.match(/className="h82-pnx-a"/g)??[]).length,5);assert.doesNotMatch(content,/h82-ba-g|h82-ba-mid/);
  const css=read("home-v82.css");assert.match(css,/li\.h82-lit \.h82-pnx-b\{background:#fff/);assert.match(css,/transition:transform \.5s \.15s cubic-bezier\(\.2,\.8,\.2,1\)/);
});
test("carousel retains at most two keyed layers and gates automation by visibility, manual interaction and motion preference",()=>{
  const component=read("HomeV82Interactions.tsx");assert.match(component,/previous!==null && moving\?\[previous,selected\]:\[selected\]/);assert.match(component,/visible && !reduced && !manual && !paused/);assert.match(component,/onPointerEnter/);assert.match(component,/setManual\(true\)/);assert.match(component,/row\.scrollTo\(/);assert.match(component,/return \(\)=>clearTimeout\(timer\)/);assert.match(component,/onTouchCancel/);
});

test("comparison lights rows in sequence after 35% visibility, honours reduced motion and cleans up", async()=>{
  const { attachHomeMotion }=await import("../components/home-v82/homeMotion.ts");
  const keys=["window","IntersectionObserver"];
  const old=new Map(keys.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
  const reduced=Object.assign(new EventTarget(),{matches:false});
  let enter:((entries:{isIntersecting:boolean}[])=>void)|undefined, threshold:number|undefined, disconnected=false;
  const timers=new Map<number,{fn:()=>void;ms:number}>();let next=1;
  const rows=[0,1,2].map(()=>{const set=new Set<string>();return {set,classList:{add:(c:string)=>set.add(c),remove:(c:string)=>set.delete(c)}};});
  const list={querySelectorAll:()=>rows};
  const root={querySelectorAll:()=>[],querySelector:(selector:string)=>selector===".h82-pnx"?list:null};
  class Observer { constructor(cb:typeof enter,options:{threshold:number}){enter=cb;threshold=options.threshold;} observe(){} disconnect(){disconnected=true;} }
  Object.defineProperty(globalThis,"window",{configurable:true,value:{matchMedia:()=>reduced,setTimeout:(fn:()=>void,ms:number)=>{const id=next++;timers.set(id,{fn,ms});return id;},clearTimeout:(id:number)=>timers.delete(id)}});
  Object.defineProperty(globalThis,"IntersectionObserver",{configurable:true,value:Observer});
  let dispose:(()=>void)|undefined;
  try{
    dispose=attachHomeMotion(root as unknown as HTMLElement);
    assert.equal(threshold,.35);assert.equal(timers.size,0);
    enter?.([{isIntersecting:true}]);
    assert.deepEqual([...timers.values()].map(t=>t.ms),[300,1050,1800]);
    [...timers.values()][0].fn();assert.equal(rows[0].set.has("h82-lit"),true);assert.equal(rows[1].set.has("h82-lit"),false);
    reduced.matches=true;reduced.dispatchEvent(new Event("change"));
    assert.equal(rows.every(r=>r.set.has("h82-lit")),true);
  }finally{dispose?.();for(const [k,v] of old){if(v)Object.defineProperty(globalThis,k,v);else Reflect.deleteProperty(globalThis,k);}}
  assert.equal(disconnected,true);assert.equal(rows.some(r=>r.set.has("h82-lit")),false);
});
