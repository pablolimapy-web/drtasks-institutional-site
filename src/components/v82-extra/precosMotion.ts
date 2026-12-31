import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { basePrice, separateCosts, type Period } from "./extraMath";

// Port of the v82 prototype scripts of precos.html, same timings: the price counts to the new value in 500 ms;
// the clicked or focused plan gets the blue outline; the six tools of #sxa come in one by one (650 ms each,
// 1550 ms with the narration) while the total counts up in 420 ms and a "+value" flies to it in 620 ms, then the
// total is struck 800 ms after the last one; the building of the closing section draws itself in 2.4 s.
// Reduced motion shows every final state.
export const pricingTiming = { price: 500, step: 650, start: 250, again: 150, voiceStep: 1550, voiceStart: 350, count: 420, strike: 800, pop: 260, fly: 620 } as const;
const VOICE = "/v82-1222/vid/precos-soma.mp3";
const PLANS = ["", "Essencial", "Gestão", "Completo"];
const br = (n: number) => n.toLocaleString("pt-BR");

type On = (target: EventTarget | null | undefined, type: string, fn: (event: Event) => void, options?: AddEventListenerOptions) => void;

export function attachPricing(main: HTMLElement): () => void {
  const life = new AbortController();
  const on: On = (target, type, fn, options) => target?.addEventListener(type, fn, { ...options, signal: life.signal });
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const disposers = [attachPeriod(main, on, reduced), attachSum(main, on, reduced), attachDrawing(main, reduced)];
  attachPlans(main, on);
  attachTools(main, on);
  attachBar(main, on);
  return () => { life.abort(); disposers.forEach(dispose => dispose()); };
}

function attachPeriod(main: HTMLElement, on: On, reduced: MediaQueryList): () => void {
  const tabs = Array.from(main.querySelectorAll<HTMLButtonElement>(".pz-tg button[data-c]"));
  const pill = main.querySelector<HTMLElement>(".pz-tg i"), val = main.querySelector<HTMLElement>("#pzVal");
  const per = main.querySelector("#pzPer"), note = main.querySelector("#pzNote"), buy = main.querySelector<HTMLAnchorElement>("#pzBuy");
  if (!pill || !val || !per || !note || !tabs.length) return () => {};
  let cur = basePrice("a"), raf = 0, alive = true;
  const place = () => {
    const b = tabs.find(x => x.getAttribute("aria-pressed") === "true");
    if (!alive || !b) return;
    pill.style.width = `${b.offsetWidth}px`; pill.style.transform = `translateX(${b.offsetLeft - 5}px)`;
  };
  const set = (b: HTMLButtonElement) => {
    const period: Period = b.dataset.c === "m" ? "m" : "a", to = basePrice(period);
    tabs.forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    place();
    per.textContent = period === "a" ? "no plano anual" : "no plano mensal";
    note.textContent = period === "a" ? "20% abaixo do mensal." : "Sem desconto.";
    if (buy) buy.href = buy.dataset[period] ?? buy.href;
    cancelAnimationFrame(raf);
    if (reduced.matches) { cur = to; val.textContent = String(to); return; }
    const from = cur, t0 = performance.now();
    const step = (t: number) => {
      const w = Math.max(0, Math.min(1, (t - t0) / pricingTiming.price));
      cur = from + (to - from) * (1 - Math.pow(1 - w, 3));
      val.textContent = String(w < 1 ? Math.round(cur) : to);
      if (w < 1) raf = requestAnimationFrame(step); else cur = to;
    };
    raf = requestAnimationFrame(step);
  };
  tabs.forEach(b => on(b, "click", () => set(b)));
  on(window, "resize", place);
  on(window, "pageshow", e => { const annual = tabs.find(b => b.dataset.c === "a"); if ((e as PageTransitionEvent).persisted && annual) set(annual); });
  place();
  void document.fonts?.ready.then(place);
  const io = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(place, { threshold: .01 });
  if (pill.parentElement) io?.observe(pill.parentElement);
  return () => { alive = false; cancelAnimationFrame(raf); io?.disconnect(); };
}

function attachPlans(main: HTMLElement, on: On) {
  const plans = Array.from(main.querySelectorAll<HTMLElement>(".pz-plans .pz-pl"));
  plans.forEach(plan => {
    const select = () => plans.forEach(p => p.classList.toggle("sel", p === plan));
    on(plan, "focusin", select); on(plan, "click", select, { capture: true });
  });
}

function attachTools(main: HTMLElement, on: On) {
  const root = main.querySelector<HTMLElement>("#separado");
  if (!root) return;
  const tools = Array.from(root.querySelectorAll<HTMLButtonElement>(".sx-t")), periods = Array.from(root.querySelectorAll<HTMLButtonElement>(".sx-tg button"));
  const list = root.querySelector("#sxLi");
  const text = (id: string, value: string) => { const el = root.querySelector(`#${id}`); if (el) el.textContent = value; };
  let period: Period = "a";
  const update = () => {
    const chosen = tools.filter(t => t.getAttribute("aria-pressed") === "true"), n = chosen.length, one = n === 1;
    const sum = separateCosts(chosen.map(t => Number(t.dataset.m)), period), plan = Math.max(0, ...chosen.map(t => Number(t.dataset.pl)));
    list?.replaceChildren(...(n ? chosen.map(t => {
      const li = document.createElement("li"), a = document.createElement("span"), b = document.createElement("span");
      a.textContent = t.dataset.n ?? ""; b.textContent = t.dataset.p ?? ""; li.append(a, b);
      return li;
    }) : [Object.assign(document.createElement("li"), { className: "sx-e", textContent: "Marque ao lado as ferramentas que você paga hoje." })]));
    text("sxTot", `R$ ${br(sum.total)}`); text("sxUn", period === "a" ? "/ano" : "/mês");
    text("sxN", one ? "1 selecionada" : `${n} selecionadas`);
    text("sxDt", n ? `No Dr. Tasks, ${one ? "ela já vem" : "elas já vêm"} no plano ${PLANS[plan]}.` : "No Dr. Tasks, todas já vêm dentro dos planos.");
    text("sxEco", `R$ ${br(sum.annual)} por ano`);
    text("sxTx", n ? `É quanto ${one ? "essa ferramenta soma" : `essas ${n} ferramentas somam`} por ano contratada${one ? "" : "s"} à parte, pelos preços de referência. No Dr. Tasks não é uma fatura a mais.` : "Marque as ferramentas para ver quanto elas somam por ano.");
  };
  tools.forEach(t => on(t, "click", () => { t.setAttribute("aria-pressed", String(t.getAttribute("aria-pressed") !== "true")); update(); }));
  periods.forEach(b => on(b, "click", () => { period = b.dataset.per === "m" ? "m" : "a"; periods.forEach(x => x.setAttribute("aria-pressed", String(x === b))); update(); }));
  update();
}

function attachSum(main: HTMLElement, on: On, reduced: MediaQueryList): () => void {
  const root = main.querySelector<HTMLElement>("#sxa");
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => root?.querySelector<T>(s) ?? null;
  const V = $("#sxaV"), Y = $("#sxaY"), Q = $("#sxaQ"), box = $(".sxa-box"), again = $(".sxa-pl"), voice = $(".sxa-snd"), label = voice?.querySelector("span");
  if (!root || !V || !Y || !Q || !box || !again || !voice || !label) return () => {};
  const rows = Array.from(root.querySelectorAll<HTMLElement>(".sxa-c"));
  let run = 0, timers: number[] = [], au: HTMLAudioElement | null = null, playing = false, done = false;
  const later = (fn: () => void, ms: number) => { timers.push(window.setTimeout(fn, ms)); };
  const put = (month: number, count: number) => { V.textContent = br(Math.round(month)); Y.textContent = `R$ ${br(Math.round(month) * 12)}`; Q.textContent = String(count); };
  const halt = () => { run++; timers.forEach(id => window.clearTimeout(id)); timers = []; box.classList.remove("pop"); root.querySelectorAll(".sxa-fly").forEach(e => e.remove()); };
  const end = () => { halt(); rows.forEach(c => c.classList.add("in")); put(rows.reduce((n, c) => n + Number(c.dataset.v), 0), rows.length); root.classList.add("x"); };
  // The value leaves the row and lands on the total.
  function fly(row: HTMLElement) {
    V!.classList.remove("bump"); void V!.offsetWidth; V!.classList.add("bump");
    const r = root!.getBoundingClientRect(), a = row.querySelector("em")?.getBoundingClientRect(), b = V!.getBoundingClientRect();
    if (!a?.width || !b.width) return;
    const s = document.createElement("span"), dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2;
    s.className = "sxa-fly"; s.setAttribute("aria-hidden", "true"); s.textContent = `+${row.dataset.v}`;
    s.style.left = `${a.left + a.width / 2 - r.left}px`; s.style.top = `${a.top + a.height / 2 - r.top}px`;
    root!.append(s);
    s.animate([
      { transform: "translate(-50%,-50%) scale(1)", opacity: 0 },
      { transform: `translate(-50%,-50%) translate(${dx * .35}px,${dy * .35 - 30}px) scale(1.15)`, opacity: 1, offset: .3 },
      { transform: `translate(-50%,-50%) translate(${dx}px,${dy}px) scale(.7)`, opacity: 0 },
    ], { duration: pricingTiming.fly, easing: "cubic-bezier(.4,0,.2,1)" }).onfinish = () => s.remove();
  }
  function play(step: number, start: number) {
    halt(); done = true;
    const id = run; let total = 0;
    root!.classList.remove("x"); rows.forEach(c => c.classList.remove("in")); put(0, 0);
    rows.forEach((c, k) => later(() => {
      const from = total, to = total + Number(c.dataset.v), t0 = performance.now();
      total = to; c.classList.add("in"); fly(c);
      box!.classList.add("pop"); later(() => box!.classList.remove("pop"), pricingTiming.pop);
      const rise = (now: number) => {
        if (id !== run) return;
        const p = Math.max(0, Math.min(1, (now - t0) / pricingTiming.count));
        put(from + (to - from) * p, k + 1);
        if (p < 1) requestAnimationFrame(rise);
      };
      rise(t0);
    }, start + k * step));
    later(() => root!.classList.add("x"), start + (rows.length - 1) * step + pricingTiming.strike);
  }
  const show = (step: number, start: number) => (reduced.matches ? end() : play(step, start));
  function off() {
    if (!playing) return;
    playing = false; au?.pause(); voice!.setAttribute("aria-pressed", "false"); voice!.title = label!.textContent = "Ouvir a explicação";
  }
  on(again, "click", () => { off(); show(pricingTiming.step, pricingTiming.again); });
  on(voice, "click", () => {
    if (playing) { off(); return; }
    playing = true; voice.setAttribute("aria-pressed", "true"); voice.title = label.textContent = "Parar o áudio";
    document.dispatchEvent(new CustomEvent("drt-audio", { detail: "sxa" }));
    if (!au) { au = new Audio(VOICE); on(au, "ended", off); }
    au.currentTime = 0; void au.play().catch(off);
    show(pricingTiming.voiceStep, pricingTiming.voiceStart);
  });
  on(document, "drt-audio", e => { if ((e as CustomEvent).detail !== "sxa") off(); });
  on(document, "visibilitychange", () => { if (document.hidden) off(); });
  on(window, "site13:pause-narration", off);
  on(window, "site16:eva-voice", e => { if ((e as CustomEvent<boolean>).detail === true) off(); });
  on(window, "pagehide", off);
  on(reduced, "change", () => { if (reduced.matches) end(); });
  root.style.position = "relative";
  if (reduced.matches || typeof IntersectionObserver === "undefined") { end(); return () => { off(); halt(); }; }
  const io = new IntersectionObserver(entries => { if (entries[0]?.isIntersecting && !done) play(pricingTiming.step, pricingTiming.start); }, { threshold: .4 });
  io.observe(root);
  return () => { io.disconnect(); off(); halt(); };
}

// Building that draws itself and magnetic buttons (mouse only).
function attachDrawing(main: HTMLElement, reduced: MediaQueryList): () => void {
  gsap.registerPlugin(ScrollTrigger);
  const media = gsap.matchMedia();
  if (reduced.matches) return () => {};
  media.add("(prefers-reduced-motion: no-preference)", () => {
    const parts = Array.from(main.querySelectorAll<SVGGeometryElement>(".bld :is(line,rect,path)")), final = main.querySelector(".final");
    if (!parts.length || !final) return;
    parts.forEach(p => { const length = p.getTotalLength(); gsap.set(p, { strokeDasharray: length, strokeDashoffset: length }); });
    gsap.to(parts, { strokeDashoffset: 0, duration: 2.4, ease: "power2.inOut", stagger: .12, scrollTrigger: { trigger: final, start: "top 70%", once: true } });
  });
  media.add("(prefers-reduced-motion: no-preference) and (pointer: fine)", () => {
    const abort = new AbortController();
    main.querySelectorAll<HTMLElement>(".mag").forEach(b => {
      const x = gsap.quickTo(b, "x", { duration: .6, ease: "power3" }), y = gsap.quickTo(b, "y", { duration: .6, ease: "power3" });
      b.addEventListener("mousemove", e => { const r = b.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * .25); y((e.clientY - r.top - r.height / 2) * .35); }, { signal: abort.signal });
      b.addEventListener("mouseleave", () => { x(0); y(0); }, { signal: abort.signal });
    });
    return () => abort.abort();
  });
  return () => media.revert();
}

function attachBar(main: HTMLElement, on: On) {
  const bar = main.querySelector<HTMLElement>(".mbar");
  if (!bar) return;
  const update = () => {
    const y = window.scrollY, show = y > 600 && y < document.documentElement.scrollHeight - window.innerHeight - 500;
    bar.classList.toggle("on", show); bar.inert = !show;
  };
  on(window, "scroll", update, { passive: true }); on(window, "resize", update);
  update();
}
