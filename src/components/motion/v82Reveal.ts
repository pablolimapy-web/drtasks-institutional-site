import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

// Only the migrated v82 markup participates. Existing product demonstrations,
// sliders, videos and counters keep their own lifecycle and transforms.
export function attachV82Reveal(root: HTMLElement) {
  gsap.registerPlugin(ScrollTrigger, SplitText);
  const splits: SplitText[] = [];
  const reveals = new Map<HTMLElement, gsap.core.Tween>();
  const abort = new AbortController();
  const home = root.classList.contains("v82-home");
  const context = gsap.context(() => {}, root);
  const dispose = () => {abort.abort(); splits.forEach(split => split.revert()); context.revert();};
  try { context.add(() => {
    const revealSelector = home ? ".h82-rv" : ".rv";
    // Avoid nested reveals and conflicting transforms on interactive elements.
    const elements = Array.from(root.querySelectorAll<HTMLElement>(revealSelector))
      .filter(el => !el.parentElement?.closest(revealSelector) && !el.matches("[hidden], :is(input, select, textarea)"));
    const focusReveal = (event: FocusEvent) => {
      if (!(event.target instanceof Element)) return;
      reveals.forEach((tween, el) => { if (el.contains(event.target as Node)) tween.progress(1); });
    };
    root.addEventListener("focusin", focusReveal, {signal:abort.signal});
    for (const el of elements) {
      // Do not hide content already above the viewport on back/forward navigation.
      if (el.getBoundingClientRect().bottom < 0) continue;
      const card = el.matches(".h82-card");
      const tween = gsap.fromTo(el,
        {opacity: 0, y: 28, ...(card ? {clipPath: "inset(18% 0 0 0 round 22px)"} : {})},
        {opacity: 1, y: 0, ...(card ? {clipPath: "inset(0% 0 0 0 round 22px)"} : {}),
          duration: 1.1, ease: "expo.out", scrollTrigger: {trigger: el, start: "top 88%", once: true},
          clearProps: card ? "opacity,transform,clipPath" : "opacity,transform"});
      reveals.set(el, tween);
    }
    // SplitText is reverted on navigation and motion-preference changes. Reflow
    // on resize is handled by the library, not by rewriting React components.
    const headings = root.querySelectorAll<HTMLElement>(home ? "#h1, h2.h82-split" : "h1.split, h2.split");
    headings.forEach(heading => {
      if (heading.getBoundingClientRect().bottom < 0 || heading.closest(revealSelector)) return;
      const hero = heading.tagName === "H1";
      const split = SplitText.create(heading, {
        type: "lines,words", mask: "lines", linesClass: "v82-line", autoSplit: true,
        onSplit: self => gsap.from(self.words, {yPercent: 125, duration: hero ? 1.3 : 1.2,
          ease: "expo.out", stagger: hero ? .06 : .04,
          ...(hero ? {} : {scrollTrigger: {trigger: heading, start: "top 85%", once: true}})}),
      });
      splits.push(split);
    });
    if (!home) return;
    const stage = root.querySelector<HTMLElement>("#stage");
    const win = root.querySelector<HTMLElement>("#heroWin");
    const intro = gsap.timeline({defaults: {ease: "expo.out"}});
    intro.from(".h82-hero .h82-pill, .h82-hero .h82-kick", {y:20, opacity:0, duration:1, stagger:.08})
      .from(".h82-hero .h82-sub, .h82-hero .h82-ctas, .h82-hero .h82-micro", {y:24, opacity:0, duration:1.1, stagger:.1}, "<.3");
    const desktop = window.matchMedia("(min-width: 1101px) and (pointer: fine)").matches;
    if (stage && win) {
      if (desktop) {
        gsap.set(win, {rotateY:-7, rotateX:2});
        intro.from(win, {x:32, opacity:0, duration:1.8, ease:"power4.out"}, "<.1");
        gsap.to(win, {rotateY:0, rotateX:0, ease:"none", scrollTrigger:{trigger:stage,start:"top 40%",end:"bottom top",scrub:1}});
        root.querySelectorAll<HTMLElement>(".h82-hero .h82-float").forEach((el, i) => {
          const depth = Number(el.dataset.depth) || 1;
          // Separate scale/opacity entrance from scroll-driven Y translation.
          intro.from(el, {opacity:0, scale:.9, duration:1.2, ease:"back.out(1.4)"}, i === 0 ? "<.5" : "<.12");
          gsap.to(el, {y:-90*depth,ease:"none",scrollTrigger:{trigger:stage,start:"top 70%",end:"bottom top",scrub:1.2}});
          const x = gsap.quickTo(el,"x",{duration:.9,ease:"power3"});
          stage.addEventListener("pointermove", e => {if(e.pointerType === "mouse") x((e.clientX/window.innerWidth-.5)*-22*depth);}, {signal:abort.signal,passive:true});
          stage.addEventListener("pointerleave", () => x(0), {signal:abort.signal});
        });
      } else intro.from(win, {opacity:0, y:16, duration:1.1}, "<.1");
    }
    root.addEventListener("focusin", event => {
      if (event.target instanceof Element && event.target.closest(".h82-hero")) intro.progress(1);
    }, {signal:abort.signal});
    if (desktop) root.querySelectorAll<HTMLElement>(".h82-mag").forEach(button => {
      const x=gsap.quickTo(button,"x",{duration:.6,ease:"power3"}), y=gsap.quickTo(button,"y",{duration:.6,ease:"power3"});
      button.addEventListener("pointermove", e => {if(e.pointerType!=="mouse")return;const r=button.getBoundingClientRect();x((e.clientX-r.left-r.width/2)*.25);y((e.clientY-r.top-r.height/2)*.35);},{signal:abort.signal,passive:true});
      button.addEventListener("pointerleave",()=>{x(0);y(0);},{signal:abort.signal});
      button.addEventListener("blur",()=>{x(0);y(0);},{signal:abort.signal});
    });
  }); } catch { dispose(); /* animation failure must never hide page content */ }
  return dispose;
}
