import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { attachSmoothScroll, bypassSmoothScroll, shouldHideHeader } from "../components/motion/v82Scroll.ts";
import type { LenisOptions } from "../components/motion/v82Scroll.ts";

const read = (path: string) => readFileSync(path, "utf8");
test("SITE10: the original local Lenis v82 bundle is intact and uses no external CDN", () => {
  const bytes = readFileSync("public/v82-motion/lenis.min.js");
  assert.equal(createHash("sha256").update(bytes).digest("hex"), "757d08064852aba68727c35e04841d306fa912c47da24c59258141d85852800e");
  assert.match(bytes.toString(), /1\.3\.30/);
  assert.match(read("src/components/motion/v82Scroll.ts"), /script\.src = "\/v82-motion\/lenis\.min\.js"/);
});

test("SITE10: directional header respects threshold, upward motion, focus and open menu", () => {
  assert.equal(shouldHideHeader(399, 200, false, false), false);
  assert.equal(shouldHideHeader(500, 490, false, false), true);
  assert.equal(shouldHideHeader(500.5, 500, true, false), true);
  assert.equal(shouldHideHeader(450, 500, true, false), false);
  assert.equal(shouldHideHeader(700, 650, true, true), false);
  assert.equal(shouldHideHeader(0, 700, true, false), false);
});

test("SITE10: wheel handling excludes dialogs, menus and editable controls", () => {
  let selector = "";
  const node = {matches: (value: string) => {selector = value; return true;}} as HTMLElement;
  assert.equal(bypassSmoothScroll(node), true);
  for (const expected of ["dialog", ".v82-mega", ".v82-drawer", "input", "select", "textarea", "[contenteditable]", "[data-lenis-prevent]"]) assert.ok(selector.includes(expected));
});

test("SITE10: one smooth-scroll instance uses reference timing, stops for modals and destroys its listeners", () => {
  const old = Object.getOwnPropertyDescriptors(globalThis);
  const windowTarget = new EventTarget();
  const documentTarget = Object.assign(new EventTarget(), {body: {style: {overflow: ""}}, hidden: false});
  const calls: string[] = [];
  let options: LenisOptions | undefined;
  let onScroll: (() => void) | undefined;
  let change: (() => void) | undefined;
  class FakeObserver {
    constructor(callback: () => void) { change = callback; }
    observe() { calls.push("observe"); }
    disconnect() { calls.push("disconnect"); }
  }
  class FakeLenis {
    constructor(value: LenisOptions) { options = value; calls.push("create"); }
    raf() {}
    on(_event: "scroll", listener: () => void) { onScroll = listener; return () => calls.push("off"); }
    scrollTo() {}
    start() { calls.push("start"); }
    stop() { calls.push("stop"); }
    reset() { calls.push("reset"); }
    destroy() { calls.push("destroy"); }
  }
  for(const [key, value] of Object.entries({window:windowTarget, document:documentTarget, MutationObserver:FakeObserver})) Object.defineProperty(globalThis,key,{value, configurable:true});
  try {
    const dispose = attachSmoothScroll(FakeLenis, () => calls.push("update"));
    assert.equal(options?.duration, 1.15);
    assert.equal(options?.smoothWheel, true);
    assert.equal(options?.syncTouch, false);
    assert.equal(options?.autoRaf, true);
    assert.equal(options?.allowNestedScroll, true);
    onScroll?.();
    documentTarget.body.style.overflow = "hidden"; change?.(); change?.();
    documentTarget.body.style.overflow = ""; change?.();
    windowTarget.dispatchEvent(new Event("popstate"));
    dispose();
    windowTarget.dispatchEvent(new Event("popstate"));
    assert.deepEqual(calls,["create","observe","update","stop","start","reset","disconnect","off","destroy"]);
  } finally {
    for(const key of ["window", "document", "MutationObserver"]) {if(old[key]) Object.defineProperty(globalThis,key,old[key]); else Reflect.deleteProperty(globalThis,key);}
  }
});

test("SITE10: animations are mounted once by the layout, route-scoped, and reversible", () => {
  const layout=read("src/app/layout.tsx"), ui=read("src/components/motion/SiteV82Motion.tsx"), motion=read("src/components/motion/v82Reveal.ts"), scroll=read("src/components/motion/v82Scroll.ts");
  assert.equal((layout.match(/<SiteV82Motion\s*\/>/g)||[]).length,1);
  for(const term of ["usePathname", "prefers-reduced-motion", "token !== generation", "ScrollTrigger.update()", "cancelAnimationFrame", "removeEventListener"]) assert.ok(ui.includes(term),term);
  for(const term of ["SplitText.create", 'mask: "lines"', 'start: "top 88%"', 'start: "top 85%"', "scrub:1.2", "gsap.quickTo", "split.revert()", "context.revert()", "abort.abort()"]) assert.ok(motion.includes(term),term);
  assert.match(scroll,/history\.pushState\(history\.state/);assert.match(scroll,/preventScroll: true/);
  assert.doesNotMatch(read("src/components/home-v82/HomeV82Interactions.tsx"), /classList\.add\("h82-revealed"\)/);
  assert.doesNotMatch(read("src/components/home-v82/homeMotion.ts"), /h82-hero \.h82-pill/);
});
