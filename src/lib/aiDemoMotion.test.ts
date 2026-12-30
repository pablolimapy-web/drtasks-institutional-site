import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { aiColors, aiTargets, aiTiming, aiDemoFrame, aiNextFrame, aiCamera } from "../components/home-v82/aiDemoMotion.ts";

test("SITE11: original typing, processing, zoom, response and final ring follow the reference timeline",()=>{
  const n=35, send=n*aiTiming.character+aiTiming.sendHold;
  assert.equal(aiDemoFrame(37,n).typed,1);
  assert.equal(aiDemoFrame(send-1,n).sent,false);
  assert.equal(aiDemoFrame(send,n).hop,0);
  assert.equal(aiDemoFrame(send+3000,n).zoom,false);
  assert.equal(aiDemoFrame(send+3100,n).zoom,true);
  assert.equal(aiDemoFrame(send+3100,n).hop,-1);
  assert.equal(aiDemoFrame(send+3150,n).done,true);
  assert.equal(aiDemoFrame(send+4099,n).answered,false);
  assert.equal(aiDemoFrame(send+4100,n).answered,true);
  assert.equal(aiDemoFrame(send+4500,n).ring,true);
  assert.equal(aiDemoFrame(send+5350,n).green,true);
  assert.equal(aiDemoFrame(send+7700,n).finished,true);
});
test("SITE11: the scheduler reaches every milestone and terminates each example",()=>{
  for(const n of [35,36,41,48]){
    let t=0,steps=0;
    while(!aiDemoFrame(t,n).finished){const next=aiNextFrame(t,n);assert.ok(next>t&&Number.isFinite(next));t=next;assert.ok(++steps<100);}
    assert.equal(t,n*37+300+7700);
  }
});
test("SITE11: all four original screenshots have six moving agents and bounded coordinates",()=>{
  assert.equal(aiColors.length,6);assert.equal(Object.keys(aiTargets).length,4);
  for(const targets of Object.values(aiTargets))for(const [x,y,w,h] of targets){assert.ok(x>=0&&y>=0&&x+w<=100.01&&y+h<=100.01);}
  const c=aiCamera(29,42.4,2.3);assert.equal(c.ringX,50);assert.equal(c.ringY,50);
  const raw=aiCamera(29,42.4,1);assert.equal(raw.tx,0);assert.equal(raw.ty,0);
});
test("SITE11: React presentation uses cancelable timeouts, visible-only cursors and reduced-motion fallback",()=>{
  const source=readFileSync('src/components/home-v82/HomeV82Interactions.tsx','utf8');
  const component=source.slice(source.indexOf('export function AiShowcase'),source.indexOf('export function ModulesShowcase'));
  assert.match(component,/if \(!visible \|\| reduced\) return/);
  assert.match(component,/clearTimeout\(timer\)/);
  assert.match(component,/visible && !reduced && frame.hop>=0/);
  assert.match(component,/d.question.slice\(0,frame.typed\)/);
  assert.match(component,/Exemplos com dados fictícios/);
  assert.doesNotMatch(component,/setInterval|fetch\(/);
});
