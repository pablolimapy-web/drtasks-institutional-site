import data from "../../lib/v82IaData.json";

// Port of the v82 prototype scripts of ia.html (v69 demo, #iamjs, #hskjs, #txjs), same timings:
// the request is typed at 26 ms per character, 350 ms later six coloured cursors select real
// elements of the screen for 3200 ms (hop 170–330 ms, click 250 ms after each hop, box 980 ms),
// then the answer appears word by word with the "Feito" seal (1900 ms) and the green glow; 4200 ms
// later the next request starts. Optional narration per request, then the closing narration.
// Reduced motion shows each request in its final state, with no cursors, typing or audio button.

export const iaTiming = { type: 26, think: 350, swarm: 3200, answer: 3400, done: 1900, next: 4200, click: 250, box: 980 } as const;
const COLORS = ["#2563EB", "#F97316", "#16A34A", "#DB2777", "#7C3AED", "#0EA5E9"];
const SND_ICON = '<svg class="ic-on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6"/><path d="M18.2 6.5a8 8 0 0 1 0 11"/></svg><svg class="ic-off" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5"/></svg><span>Ouvir a explicação</span>';

type On = (target: EventTarget | null | undefined, type: string, fn: (event: Event) => void, capture?: boolean) => void;

export function attachIaDemo(main: HTMLElement): () => void {
  const life = new AbortController();
  const on: On = (target, type, fn, capture = false) => target?.addEventListener(type, fn, { signal: life.signal, capture });
  const disposers: (() => void)[] = [];
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  disposers.push(attachPitch(main, on), attachTranscripts(main, on));
  const root = main.querySelector<HTMLElement>("#ix");
  if (root) disposers.push(attachDemo(root, on, reduced));
  return () => { life.abort(); disposers.forEach(dispose => dispose()); };
}

function attachDemo(root: HTMLElement, on: On, reduced: MediaQueryList): () => void {
  const { scenes, boxes, voice } = data;
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector<T>(s);
  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>(".ix-tabs button"));
  const V = $(".ix-view"), AG = $(".ix-ag"), Q = $(".ix-qt"), QB = $(".ix-q"), FL = $(".ix-q .file"), FN = $(".ix-q .file span");
  const A = $(".ix-a"), ST = $(".ix-st"), GO = $<HTMLAnchorElement>(".ix-go"), NM = $(".ix-bar span"), CR = $(".ix-q .cr"), BAR = $(".ix-bar");
  if (!V || !AG || !Q || !QB || !A || !ST || !GO || !NM || !CR || !BAR || !tabs.length) return () => {};
  let red = reduced.matches, cur = -1, run = 0, vis = false, user = false, snd = false;
  let timers: number[] = [], au: HTMLAudioElement | null = null;

  // "Feito" seal and green glow when a request is done (v81).
  const DN = document.createElement("div");
  DN.className = "ix-done"; DN.setAttribute("aria-hidden", "true");
  DN.innerHTML = '<i><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 12.5l4 4 8-9"/></svg></i>Feito';
  V.appendChild(DN);
  const CU = COLORS.map(c => {
    const s = document.createElement("span");
    s.className = "cu"; s.style.setProperty("--c", c);
    s.innerHTML = `<svg viewBox="0 0 24 24"><path d="M4 2.5l15.5 8.8-6.9 1.7-3.1 6.6z" fill="${c}" stroke="#fff" stroke-width="1.7" stroke-linejoin="round"/></svg>`;
    AG.insertBefore(s, AG.firstChild);
    return s;
  });
  const SB = document.createElement("button");
  SB.type = "button"; SB.className = "ia-snd"; SB.setAttribute("aria-pressed", "false"); SB.title = "Ouvir a explicação"; SB.innerHTML = SND_ICON; SB.hidden = red;
  BAR.appendChild(SB);
  const SBL = SB.lastElementChild as HTMLElement;

  const later = (f: () => void, ms: number) => { timers.push(window.setTimeout(f, ms)); };
  const play = (src: string) => { au?.pause(); au = new Audio(src); const p = au.play(); p?.catch?.(() => sndOff()); return au; };
  function sndOff() { snd = false; au?.pause(); SB.setAttribute("aria-pressed", "false"); SB.title = SBL.textContent = "Ouvir a explicação"; }
  function sndOn() {
    snd = true; user = false; SB.setAttribute("aria-pressed", "true"); SB.title = SBL.textContent = "Parar o áudio";
    document.dispatchEvent(new CustomEvent("drt-audio", { detail: "anim" }));
    show(cur < 0 ? 0 : cur);
  }
  function stop() {
    au?.pause(); timers.forEach(id => window.clearTimeout(id)); timers = []; run++;
    AG!.classList.remove("on"); V!.classList.remove("ok"); DN.classList.remove("on");
    AG!.querySelectorAll(".bx").forEach(e => e.remove());
  }
  function img(i: number) {
    const s = scenes[i];
    let el = V!.querySelector<HTMLImageElement>(`img[data-k="${s.key}"]`);
    if (!el) {
      el = new Image(); el.decoding = "async"; el.alt = `Tela real do Dr. Tasks: ${s.name}`;
      el.width = 1600; el.height = 1000; el.setAttribute("data-k", s.key); el.src = s.image;
      V!.insertBefore(el, AG);
    }
    V!.querySelectorAll("img").forEach(x => x.classList.toggle("cur", x === el));
  }
  // Answer split into words for the staggered reveal (#iamjs).
  function answer(text: string) {
    if (red) { A!.textContent = text; return; }
    A!.replaceChildren();
    let i = 0;
    for (const part of text.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) { A!.append(part); continue; }
      const w = document.createElement("span");
      w.className = "w"; w.style.setProperty("--i", String(i++)); w.textContent = part;
      A!.append(w);
    }
  }
  function bubble() { if (red) return; QB!.classList.remove("mv"); void QB!.offsetWidth; QB!.classList.add("mv"); }
  function swarm(i: number, ms: number, id: number) {
    const L = boxes[i] ?? [], w = V!.clientWidth, h = V!.clientHeight, end = Date.now() + ms;
    if (!L.length) return;
    AG!.classList.add("on");
    CU.forEach((cu, c) => {
      let j = c * 3;
      cu.style.transform = `translate(${w * (.15 + .14 * c)}px,${h * (.35 + .3 * ((c * 7) % 5) / 5)}px)`;
      const hop = () => {
        if (id !== run || Date.now() > end) return;
        const b = L[j % L.length]; j += 5;
        cu.style.transform = `translate(${(b[0] + b[2] * (.25 + .5 * Math.random())) / 100 * w}px,${(b[1] + b[3] * (.3 + .4 * Math.random())) / 100 * h}px)`;
        later(() => {
          if (id !== run) return;
          cu.classList.remove("ck"); void cu.offsetWidth; cu.classList.add("ck");
          const e = document.createElement("span");
          e.className = "bx";
          e.style.cssText = `--c:${COLORS[c]};--cb:${COLORS[c]}1A;left:${b[0]}%;top:${b[1]}%;width:${b[2]}%;height:${b[3]}%`;
          for (let k = 0; k < 4; k++) e.append(document.createElement("i"));
          const label = document.createElement("b"); label.textContent = `${b[4]} × ${b[5]}`; e.append(label);
          AG!.insertBefore(e, AG!.firstChild);
          later(() => e.remove(), iaTiming.box);
          later(hop, 170 + Math.random() * 160);
        }, iaTiming.click);
      };
      hop();
    });
    later(() => { if (id === run) AG!.classList.remove("on"); }, ms);
  }
  function show(i: number, full = false) {
    stop();
    const id = run, d = scenes[i], changed = cur !== i;
    cur = i;
    if (snd && !full && !red) play(voice.scenes[i]);
    tabs.forEach((b, k) => {
      const sel = k === i;
      b.setAttribute("aria-selected", String(sel)); b.tabIndex = sel ? 0 : -1;
      if (sel) { root.querySelector("#ixp")?.setAttribute("aria-labelledby", b.id); const list = b.parentElement!; if (user && list.scrollWidth > list.clientWidth) list.scrollLeft = b.offsetLeft - 20; }
    });
    img(i);
    NM!.textContent = `Dr. Tasks · ${d.name}`;
    GO!.href = d.href;
    if (GO!.firstChild) GO!.firstChild.nodeValue = `Ver ${d.name} `;
    if (FL) FL.hidden = !d.file;
    if (FN) FN.textContent = d.file;
    if (changed) bubble();
    A!.classList.remove("on"); ST!.classList.remove("on"); answer(d.answer);
    if (red || full) { Q!.textContent = d.question; CR!.hidden = true; A!.classList.add("on"); return; }
    Q!.textContent = ""; CR!.hidden = false;
    let k = 0;
    const type = () => {
      if (id !== run) return;
      k++; Q!.textContent = d.question.slice(0, k);
      if (k < d.question.length) { later(type, iaTiming.type); return; }
      CR!.hidden = true;
      later(() => {
        if (id !== run) return;
        ST!.classList.add("on"); swarm(i, iaTiming.swarm, id);
        later(() => {
          if (id !== run) return;
          ST!.classList.remove("on"); A!.classList.add("on"); DN.classList.add("on"); V!.classList.add("ok");
          later(() => { if (id === run) DN.classList.remove("on"); }, iaTiming.done);
          new Image().src = scenes[(i + 1) % scenes.length].image;
          if (snd) {
            const check = () => {
              if (id !== run) return;
              if (au && !au.ended && !au.paused) { later(check, 200); return; }
              if (user) { sndOff(); return; }
              if (i + 1 < scenes.length) { show(i + 1); return; }
              const end = play(voice.end);
              end.addEventListener("ended", () => { if (snd) { sndOff(); if (vis) show(0); } });
            };
            later(check, iaTiming.next);
          } else if (!user && vis) later(() => { if (id === run) show((i + 1) % scenes.length); }, iaTiming.next);
        }, iaTiming.answer);
      }, iaTiming.think);
    };
    type();
  }

  tabs.forEach((b, k) => {
    on(b, "click", () => { user = true; bubble(); show(k); });
    on(b, "keydown", event => {
      const e = event as KeyboardEvent, L = tabs.length;
      const n = e.key === "ArrowRight" ? (k + 1) % L : e.key === "ArrowLeft" ? (k - 1 + L) % L : e.key === "Home" ? 0 : e.key === "End" ? L - 1 : -1;
      if (n < 0) return;
      e.preventDefault(); user = true; show(n); tabs[n].focus();
    });
  });
  show(0, true);
  const io = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(entries => {
    const visible = entries[0]?.isIntersecting ?? false;
    if (red) { vis = visible; return; }
    if (visible && !vis) { vis = true; if (!user) show(cur < 0 ? 0 : cur); }
    else if (!visible && vis) { vis = false; if (snd) sndOff(); if (!user) { stop(); show(cur, true); } }
  }, { threshold: .35 });
  io?.observe(V);
  on(SB, "click", () => (snd ? sndOff() : sndOn()));
  on(document, "drt-audio", e => { if ((e as CustomEvent).detail !== "anim" && snd) sndOff(); });
  on(document, "visibilitychange", () => { if (document.hidden && snd) sndOff(); });
  on(window, "site13:pause-narration", () => { if (snd) sndOff(); });
  on(window, "site16:eva-voice", e => { if ((e as CustomEvent<boolean>).detail === true && snd) sndOff(); });
  on(window, "pagehide", () => { if (snd) sndOff(); });
  on(reduced, "change", () => {
    red = reduced.matches; SB.hidden = red;
    if (red) { sndOff(); stop(); show(cur < 0 ? 0 : cur, true); }
    else if (vis && !user) show(cur < 0 ? 0 : cur);
  });
  return () => {
    io?.disconnect(); sndOff(); stop();
    DN.remove(); SB.remove(); CU.forEach(c => c.remove());
    QB.classList.remove("mv");
    V.querySelectorAll("img:not([data-k='bancos'])").forEach(x => x.remove());
  };
}

// Pitch narration of the page (#hskjs): one audio at a time, stopped by any audible video or other narration.
function attachPitch(main: HTMLElement, on: On): () => void {
  const b = main.querySelector<HTMLButtonElement>(".hs-snd");
  if (!b) return () => {};
  const label = b.querySelector("span")!, idle = label.textContent ?? "";
  let a: HTMLAudioElement | null = null;
  const off = () => { a?.pause(); b.setAttribute("aria-pressed", "false"); label.textContent = b.title = idle; };
  on(b, "click", e => {
    e.stopImmediatePropagation();
    if (b.getAttribute("aria-pressed") === "true") { off(); return; }
    if (!a) { a = new Audio(b.dataset.src); a.preload = "auto"; a.addEventListener("ended", off); }
    document.querySelectorAll("video").forEach(v => { if (!v.muted && !v.paused) v.pause(); });
    document.dispatchEvent(new CustomEvent("drt-audio", { detail: "topo" }));
    try { a.currentTime = 0; } catch { /* not loaded yet */ }
    b.setAttribute("aria-pressed", "true"); label.textContent = b.title = "Parar o áudio";
    a.play()?.catch?.(off);
  }, true);
  const audibleVideo = (e: Event) => { const t = e.target; if (t instanceof HTMLVideoElement && !t.muted && !t.paused) off(); };
  on(document, "play", audibleVideo, true);
  on(document, "volumechange", audibleVideo, true);
  on(document, "drt-audio", e => { if ((e as CustomEvent).detail !== "topo") off(); });
  on(window, "site13:pause-narration", off);
  on(window, "site16:eva-voice", e => { if ((e as CustomEvent<boolean>).detail === true) off(); });
  on(window, "pagehide", off);
  return off;
}

// Transcripts (#txjs): Escape or a click outside closes them.
function attachTranscripts(main: HTMLElement, on: On): () => void {
  const panels = Array.from(main.querySelectorAll<HTMLDetailsElement>("details.tx"));
  if (!panels.length) return () => {};
  on(document, "keydown", e => {
    if ((e as KeyboardEvent).key !== "Escape") return;
    panels.forEach(x => { if (x.open) { x.open = false; x.querySelector("summary")?.focus(); } });
  });
  on(document, "click", e => { panels.forEach(x => { if (x.open && !x.contains(e.target as Node)) x.open = false; }); });
  return () => panels.forEach(x => { x.open = false; });
}
