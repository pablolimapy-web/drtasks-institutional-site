// Timings from index.html v82 (milliseconds).
export const moduleSlideDuration = 1100;
export function moduleDwell(hasVideo: boolean): number { return hasVideo ? 18000 : 4000; }
export function moduleSwipe(dx: number, dy: number): number {
  return Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) * 1.3 ? (dx < 0 ? 1 : -1) : 0;
}
// Antes e depois (.pnx): with 35% of the list in view, row k lights up at 300 + k × 750 ms.
export function comparisonDelay(index: number): number { return 300 + index * 750; }

// Scoped motion for the v82 Home. No global scroll interception, and every
// observer, timer and animation is disposed when navigating to another page.
export function attachHomeMotion(root: HTMLElement): () => void {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const cleanup: Array<() => void> = [];
  const animations = new Set<Animation>();
  const run = (element: Element, frames: Keyframe[], options: KeyframeAnimationOptions) => {
    if (reduced.matches || typeof element.animate !== "function") return null;
    const animation = element.animate(frames, options);
    animations.add(animation);
    animation.addEventListener("finish", () => animations.delete(animation), { once: true });
    return animation;
  };
  const ease = "cubic-bezier(.2,.7,.1,1)";
  function onceInView(element: Element, callback: () => void) {
    if (typeof IntersectionObserver === "undefined") { callback(); return; }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); callback(); }
    }, { threshold: .12 });
    observer.observe(element);
    cleanup.push(() => observer.disconnect());
  }
  if (!reduced.matches) {
    root.querySelectorAll<HTMLElement>(".h82-cnt").forEach(el => onceInView(el, () => {
      const max=Number(el.dataset.to), original=el.textContent;
      if (reduced.matches || !Number.isFinite(max)) return;
      const start=performance.now(); let raf=0;
      const tick=(time:number)=>{ const p=Math.min(1,(time-start)/1200); el.textContent=Math.round(max*(1-Math.pow(1-p,3))).toLocaleString("pt-BR"); if(p<1 && !reduced.matches && !document.hidden) raf=requestAnimationFrame(tick); else el.textContent=original; };
      raf=requestAnimationFrame(tick);
      cleanup.push(()=>{cancelAnimationFrame(raf);el.textContent=original;});
    }));
    const final=root.querySelector(".h82-final");
    if(final) onceInView(final,()=>{
      final.querySelectorAll<SVGGeometryElement>(".h82-bld line,.h82-bld rect,.h82-bld path").forEach((el,i)=>{
        const length=el.getTotalLength(); if(length>0)run(el,[{strokeDasharray:`${length}`,strokeDashoffset:`${length}`},{strokeDasharray:`${length}`,strokeDashoffset:"0"}],{duration:1300,delay:i*90,easing:ease,fill:"backwards"});
      });
    });
  }
  const comparison=root.querySelector<HTMLElement>(".h82-pnx");
  if (comparison) {
    const rows=Array.from(comparison.querySelectorAll<HTMLElement>(".h82-pnx-l > li"));
    const lightAll=()=>rows.forEach(row=>row.classList.add("h82-lit"));
    if (reduced.matches || typeof IntersectionObserver === "undefined") lightAll();
    else {
      const timers:number[]=[];
      const observer=new IntersectionObserver(entries=>{
        if(!entries[0]?.isIntersecting)return;
        observer.disconnect();
        rows.forEach((row,k)=>timers.push(window.setTimeout(()=>row.classList.add("h82-lit"),comparisonDelay(k))));
      },{threshold:.35});
      observer.observe(comparison);
      const onReduce=()=>{if(reduced.matches){observer.disconnect();timers.forEach(id=>window.clearTimeout(id));lightAll();}};
      reduced.addEventListener("change",onReduce);
      cleanup.push(()=>{observer.disconnect();timers.forEach(id=>window.clearTimeout(id));reduced.removeEventListener("change",onReduce);rows.forEach(row=>row.classList.remove("h82-lit"));});
    }
  }
  // The three zoom targets and captions are those of v82's hero demonstration.
  const image=root.querySelector<HTMLElement>("#heroImg");
  if (image) {
    // Same timeline as the v82 prototype (GSAP, power3.inOut): 2.8s after the
    // hero shows, pan and zoom onto each KPI card (1.3s the first time, 1s the
    // next) and hold 1.9s; then zoom back
    // out (1.3s) and hold 2s before starting again. Horizontal pan only.
    // #heroImg is the HTML screen (HeroFluxScreen, 980 x 559 canvas): at
    // scale 2.15, x% = -(card centre - 227.9) * 2.15 / 9.8, with card i
    // centred at 145.5 + i * 149.
    const inOut="cubic-bezier(.65,0,.35,1)";
    const steps = [
      { transform:"translate(-14.61%,0) scale(2.15)", move:1300, hold:1900 },
      { transform:"translate(-47.30%,0) scale(2.15)", move:1000, hold:1900 },
      { transform:"translate(-79.99%,0) scale(2.15)", move:1000, hold:1900 },
      { transform:"none", move:1300, hold:2000 },
    ];
    let visible=false, index=0, playing=false;
    const timers=new Set<number>();
    const later=(fn:()=>void,ms:number)=>{const id=window.setTimeout(()=>{timers.delete(id);fn();},ms);timers.add(id);};
    const stop=()=>{timers.forEach(id=>window.clearTimeout(id));timers.clear();playing=false;};
    const reset=()=>{stop();image.style.transition="none";image.style.transform="none";index=0;};
    const step=()=>{
      const frame=steps[index];
      image.style.transition=`transform ${frame.move}ms ${inOut}`;
      image.style.transform=frame.transform;
      later(()=>{index=(index+1)%steps.length;step();},frame.move+frame.hold);
    };
    const sync = (): void => {
      const desktop=window.matchMedia("(min-width: 641px)").matches;
      if(reduced.matches || !desktop){reset();return;}
      if(!visible || document.hidden){stop();return;}
      if(playing)return;
      playing=true;
      // Start (or resume) from the next card, after the prototype's 2.8s pause.
      later(step,index===0?2800:600);
    };
    const observer=typeof IntersectionObserver!=="undefined"?new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync();},{threshold:.15}):null;
    if(observer)observer.observe(image.parentElement ?? image);else{visible=true;sync();}
    document.addEventListener("visibilitychange",sync);reduced.addEventListener("change",sync);window.addEventListener("resize",sync,{passive:true});
    cleanup.push(()=>{stop();observer?.disconnect();document.removeEventListener("visibilitychange",sync);reduced.removeEventListener("change",sync);window.removeEventListener("resize",sync);image.style.removeProperty("transform");image.style.removeProperty("transition");});
  }
  const motionChanged=()=>{if(reduced.matches){animations.forEach(a=>a.cancel());animations.clear();}};
  reduced.addEventListener("change",motionChanged);
  return ()=>{reduced.removeEventListener("change",motionChanged);cleanup.forEach(fn=>fn());animations.forEach(a=>a.cancel());};
}
