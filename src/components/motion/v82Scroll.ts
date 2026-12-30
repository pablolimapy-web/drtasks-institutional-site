// Lenis 1.3.30 is the exact local browser bundle supplied in the v82 ZIP.
// Keep one instance, with native touch/keyboard and nested scroll areas intact.
export type LenisOptions = {
  duration: number; smoothWheel: boolean; syncTouch: boolean; autoRaf: boolean;
  allowNestedScroll: boolean; stopInertiaOnNavigate: boolean;
  prevent: (node: HTMLElement) => boolean;
};
export type LenisInstance = {
  raf(time: number): void; on(event: "scroll", listener: () => void): () => void;
  scrollTo(target: HTMLElement, options: { offset: number; duration: number }): void;
  start(): void; stop(): void; reset(): void; destroy(): void;
};
type LenisConstructor = new (options: LenisOptions) => LenisInstance;
type LenisWindow = Window & { Lenis?: LenisConstructor };
let loading: Promise<LenisConstructor> | undefined;
export function loadLenis(): Promise<LenisConstructor> {
  const host = window as LenisWindow;
  if (host.Lenis) return Promise.resolve(host.Lenis);
  if (loading) return loading;
  loading = new Promise<LenisConstructor>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "/v82-motion/lenis.min.js";
    script.async = true;
    script.onload = () => host.Lenis ? resolve(host.Lenis) : reject(new Error("Lenis unavailable"));
    script.onerror = () => { script.remove(); reject(new Error("Lenis failed to load")); };
    document.head.appendChild(script);
  }).catch(error => { loading = undefined; throw error; });
  return loading;
}

export function shouldHideHeader(scroll: number, previous: number, hidden: boolean, blocked: boolean): boolean {
  if (blocked || scroll <= 400) return false;
  if (scroll > previous + 1) return true;
  if (scroll < previous - 1) return false;
  return hidden;
}

export function bypassSmoothScroll(node: HTMLElement): boolean {
  return node.matches("dialog, [role=dialog], .v82-mega, .v82-drawer, input, select, textarea, [contenteditable], [data-lenis-prevent]");
}

export function attachSmoothScroll(Lenis: LenisConstructor, updateTriggers: () => void) {
  const lenis = new Lenis({duration: 1.15, smoothWheel: true, syncTouch: false, autoRaf: true,
    allowNestedScroll: true, stopInertiaOnNavigate: true, prevent: bypassSmoothScroll});
  const off = lenis.on("scroll", updateTriggers);
  const abort = new AbortController();
  let locked = false;
  const temporaryFocusTargets = new Set<HTMLElement>();
  const syncLock = () => {
    const next = /^(hidden|clip)$/.test(document.body.style.overflow);
    if (next === locked) return;
    locked = next;
    if (locked) lenis.stop(); else lenis.start();
  };
  const observer = new MutationObserver(syncLock);
  observer.observe(document.body, {attributes: true, attributeFilter: ["style"]});
  syncLock();
  // Preserve real anchors, URL hashes, keyboard focus and the browser back button.
  document.addEventListener("click", event => {
    if (locked || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href^='#']") : null;
    if (!link || link.hasAttribute("data-site20-skip") || link.hasAttribute("download") || (link.target && link.target !== "_self") || link.closest("dialog, [role=dialog]")) return;
    const hash = link.hash;
    if (hash.length < 2) return;
    let id: string;
    try { id = decodeURIComponent(hash.slice(1)); } catch { return; }
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    if (location.hash !== hash) history.pushState(history.state, "", hash);
    // A keyboard-activated link must move focus to its destination.
    if (event.detail === 0) {
      if (!target.hasAttribute("tabindex")) {
        target.setAttribute("tabindex", "-1");
        temporaryFocusTargets.add(target);
        target.addEventListener("blur", () => {target.removeAttribute("tabindex"); temporaryFocusTargets.delete(target);}, {once: true, signal: abort.signal});
      }
      target.focus({preventScroll: true});
    }
    const header = document.querySelector<HTMLElement>(".v82-header");
    lenis.scrollTo(target, {offset: -(header?.offsetHeight ?? 0) - 20, duration: 1.6});
  }, {signal: abort.signal});
  window.addEventListener("popstate", () => lenis.reset(), {signal: abort.signal});
  document.addEventListener("visibilitychange", () => {if(document.hidden) lenis.reset();}, {signal: abort.signal});
  // Native keyboard scrolling and focus navigation should never fight ongoing inertia.
  window.addEventListener("keydown", event => {
    if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " ", "Tab"].includes(event.key)) lenis.reset();
  }, {signal: abort.signal});
  return () => { abort.abort(); observer.disconnect(); temporaryFocusTargets.forEach(target => target.removeAttribute("tabindex")); off(); lenis.destroy(); };
}

export function attachDirectionalHeader(header: HTMLElement) {
  let previous = Math.max(0, window.scrollY), hidden = false;
  const update = () => {
    const scroll = Math.max(0, window.scrollY);
    const blocked = header.classList.contains("menu-open") || header.matches(":focus-within") || header.querySelector('.site13-summary-trigger[aria-expanded="true"]') !== null || document.body.style.overflow === "hidden";
    hidden = shouldHideHeader(scroll, previous, hidden, blocked);
    header.classList.toggle("v82-scroll-hidden", hidden);
    previous = scroll;
  };
  const show = () => { hidden = false; if (header.classList.contains("v82-scroll-hidden")) header.classList.remove("v82-scroll-hidden"); };
  window.addEventListener("scroll", update, {passive: true});
  header.addEventListener("focusin", show);
  const observer = new MutationObserver(() => { if (header.classList.contains("menu-open")) show(); });
  observer.observe(header, {attributes: true, attributeFilter: ["class"]});
  return () => { window.removeEventListener("scroll", update); header.removeEventListener("focusin", show); observer.disconnect(); show(); };
}
