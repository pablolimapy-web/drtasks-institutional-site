"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import styles from "./PhoneRdoDemo.module.css";

/*
 * The diário de obra (RDO) app, drawn in HTML and filled in live: a finger
 * picks the weather for the morning and afternoon, marks the day as workable,
 * logs one hour stopped by rain and the section closes with its summary.
 * Laid out at a real phone size (390 × 845) and scaled to the frame.
 * Fictional data only. Reduced motion shows the filled form.
 */

const W = 390;
const H = 845;
const WEATHER = ["Sol", "Nublado", "Chuva fraca", "Chuva forte"] as const;
const STOPS = ["Chuva", "Falta de material", "Frente não liberada", "Falta de energia ou água"] as const;

type State = { morning: number; afternoon: number; ok: boolean; rain: number; done: boolean; saved: boolean };
const EMPTY: State = { morning: -1, afternoon: -1, ok: false, rain: 0, done: false, saved: false };
const FULL: State = { morning: 0, afternoon: 2, ok: true, rain: 2, done: true, saved: true };

/* each beat: what the finger taps, then how the form changes */
const SCRIPT: { tap: string; apply: (s: State) => State; wait: number }[] = [
  { tap: "m-0", apply: (s) => ({ ...s, morning: 0 }), wait: 1000 },
  { tap: "t-2", apply: (s) => ({ ...s, afternoon: 2 }), wait: 1000 },
  { tap: "ok", apply: (s) => ({ ...s, ok: true }), wait: 950 },
  { tap: "plus-0", apply: (s) => ({ ...s, rain: 1 }), wait: 650 },
  { tap: "plus-0", apply: (s) => ({ ...s, rain: 2 }), wait: 900 },
  { tap: "", apply: (s) => ({ ...s, done: true }), wait: 1100 },
  { tap: "send", apply: (s) => ({ ...s, saved: true }), wait: 2600 },
];

const hours = (half: number) => `${Math.floor(half / 2)}h${half % 2 ? "30" : "00"}`;

export function PhoneRdoDemo() {
  const outerRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const refs = useRef<Record<string, HTMLElement | null>>({});
  const [scale, setScale] = useState(0.59);
  const [reduced, setReduced] = useState(false);
  const [visible, setVisible] = useState(false);
  const [s, setS] = useState<State>(EMPTY);
  const [tap, setTap] = useState<{ x: number; y: number; n: number } | null>(null);

  useLayoutEffect(() => {
    const el = outerRef.current;
    if (!el) return;
    const sync = () => setScale(el.clientWidth / W);
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const el = outerRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (reduced) {
      setS(FULL);
      return;
    }
    if (!visible) return;
    let alive = true;
    const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));
    const point = (key: string) => {
      const root = screenRef.current;
      let el: HTMLElement | null = refs.current[key] ?? null;
      if (!root || !el) return null;
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      let x = 0;
      let y = 0;
      while (el && el !== root) {
        x += el.offsetLeft;
        y += el.offsetTop;
        el = el.offsetParent as HTMLElement | null;
      }
      return { x: x + w / 2, y: y + h / 2 };
    };
    (async () => {
      let n = 0;
      while (alive) {
        setS(EMPTY);
        setTap(null);
        await wait(1100);
        for (const beat of SCRIPT) {
          if (!alive) return;
          if (beat.tap) {
            const p = point(beat.tap);
            if (p) setTap({ ...p, n: ++n });
            await wait(180);
          }
          if (!alive) return;
          setS(beat.apply);
          await wait(beat.wait);
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [visible, reduced]);

  const filled = [s.morning >= 0, s.afternoon >= 0, s.ok].filter(Boolean).length;
  const summary = s.done
    ? `Manhã: ${WEATHER[s.morning]} · Tarde: ${WEATHER[s.afternoon]} · praticável`
    : `${filled} de 3 respondidas`;

  return (
    <div ref={outerRef} className={styles.outer} role="img" aria-label="Aplicativo de diário de obra no celular: condições do dia preenchidas em poucos toques, com horas paradas por chuva.">
      <div ref={screenRef} className={styles.screen} style={{ width: W, height: H, transform: `scale(${scale})` }} aria-hidden="true">
        <div className={styles.status}><b>9:41</b><span><i /><i /><i /></span></div>

        <header className={styles.top}>
          <span className={styles.back}>‹</span>
          <span className={styles.topText}>
            <b>RDO-043</b>
            <small>qui 10/12 · OS 4412 · Reforma da portaria</small>
          </span>
          <span className={styles.signal}><i />Com sinal</span>
        </header>
        <div className={styles.progress}><i style={{ width: s.done ? "34%" : `${8 + filled * 7}%` }} /></div>

        <div className={styles.body}>
          <section className={styles.block} data-done={s.done ? "true" : undefined}>
            <div className={styles.blockHead}>
              <span className={styles.blockIcon}>{s.done ? "✓" : "1"}</span>
              <span className={styles.blockTitle}>
                <b>Condições do dia</b>
                <small key={summary}>{summary}</small>
              </span>
              <span className={styles.chev}>⌃</span>
            </div>

            <p className={styles.label}>Manhã</p>
            <div className={styles.seg}>
              {WEATHER.map((w, i) => (
                <span key={w} ref={(el) => { refs.current[`m-${i}`] = el; }} data-on={s.morning === i ? "true" : undefined}>{w}</span>
              ))}
            </div>
            <p className={styles.label}>Tarde</p>
            <div className={styles.seg}>
              {WEATHER.map((w, i) => (
                <span key={w} ref={(el) => { refs.current[`t-${i}`] = el; }} data-on={s.afternoon === i ? "true" : undefined}>{w}</span>
              ))}
            </div>

            <div className={styles.ok} ref={(el) => { refs.current.ok = el; }} data-on={s.ok ? "true" : undefined}>
              <span className={styles.box}>{s.ok && "✓"}</span>
              <span>
                <b>Dia praticável</b>
                <small>Deu para trabalhar na maior parte do turno</small>
              </span>
            </div>

            <p className={styles.label}>Horas paradas, por motivo</p>
            {STOPS.map((label, i) => {
              const v = i === 0 ? s.rain : 0;
              return (
                <div key={label} className={styles.stop}>
                  <span>{label}</span>
                  <span className={styles.stepper}>
                    <i>−</i>
                    <b data-on={v > 0 ? "true" : undefined} key={`${i}-${v}`}>{hours(v)}</b>
                    <i ref={(el) => { refs.current[`plus-${i}`] = el; }}>+</i>
                  </span>
                </div>
              );
            })}
          </section>
        </div>

        <div className={styles.foot}>
          <span ref={(el) => { refs.current.send = el; }} className={styles.send} data-on={s.done ? "true" : undefined}>
            {s.saved ? "✓ Condições salvas" : "Salvar e continuar"}
          </span>
          <small>{s.done ? "Próximo: Atividades, Fotos, Confirmar e enviar" : "Falta: Condições, Atividades, Confirmar e enviar"}</small>
        </div>

        <nav className={styles.tabs}>
          {["Obras", "Diário", "Dados", "Ajustes"].map((t) => (
            <span key={t} data-on={t === "Diário" ? "true" : undefined}><i />{t}</span>
          ))}
        </nav>

        {s.saved && <div className={styles.toast}>Salvo no aparelho · envia sozinho quando tiver sinal</div>}
        {tap && <span key={tap.n} className={styles.tap} style={{ left: tap.x, top: tap.y }} />}
      </div>
    </div>
  );
}
