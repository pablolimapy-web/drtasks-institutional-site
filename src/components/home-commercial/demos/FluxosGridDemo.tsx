"use client";

import { useEffect, useRef, useState } from "react";
import { animate, AnimatePresence, motion, useInView, useMotionValue, useTransform } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import styles from "./FluxosGridDemo.module.css";

/*
 * Home "FluxOS" moment, modelled on the real FluxOS grid: one OS per row,
 * with its stage points (I · C · N · $), value and cycle. A cursor advances
 * one OS to "NF emitida", marks another as received, then filters the grid
 * down to the late ones. KPIs follow every move. Fictional data only.
 */

type Row = { id: string; title: string; client: string; who: string; level: number; value: number; cycle: number; late?: boolean };

const ROWS: Row[] = [
  { id: "OS-421", title: "Reparo de cobertura", client: "Hotel Mirante", who: "LV", level: 1, value: 48200, cycle: 12 },
  { id: "OS-418", title: "Adequação elétrica da Torre B", client: "Condomínio Aurora", who: "MC", level: 2, value: 18400, cycle: 9 },
  { id: "OS-412", title: "Pintura das áreas comuns", client: "Residencial Jardins", who: "CR", level: 1, value: 26900, cycle: 38, late: true },
  { id: "OS-403", title: "Fachada da Torre A", client: "Edifício Atlântico", who: "RL", level: 3, value: 96500, cycle: 21 },
  { id: "OS-395", title: "Forro e drywall do Pav. 2", client: "Clínica Vida Leve", who: "BM", level: 3, value: 32100, cycle: 17 },
  { id: "OS-388", title: "Iluminação externa", client: "Colégio Boa Vista", who: "DN", level: 2, value: 41700, cycle: 44, late: true },
];

const MARCOS = [
  { key: "I", label: "Início" },
  { key: "C", label: "Concluída" },
  { key: "N", label: "NF emitida" },
  { key: "$", label: "Recebida" },
];

const NF_ID = "OS-418"; // step 1: 2 → 3
const PAID_ID = "OS-395"; // step 2: 3 → 4
const FINAL = 3; // step 3: late filter on

function rowsAt(step: number) {
  return ROWS.map((r) => ({
    ...r,
    level: r.id === NF_ID && step >= 1 ? 3 : r.id === PAID_ID && step >= 2 ? 4 : r.level,
  }));
}

const CAPTIONS = [
  "6 OS em andamento em 6 obras",
  "OS-418: nota fiscal emitida",
  "OS-395: pagamento recebido",
  "2 OS atrasadas, com responsável e ciclo",
];

const brl = (v: number) => `R$ ${(v / 1000).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}k`;

function Money({ value }: { value: number }) {
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => brl(v));
  useEffect(() => {
    const a = animate(mv, value, { duration: 0.9, ease: [0.22, 1, 0.36, 1] });
    return () => a.stop();
  }, [mv, value]);
  return <motion.b>{text}</motion.b>;
}

type Tween = { duration: number; ease: [number, number, number, number] };
const AIM: Tween = { duration: 0.85, ease: [0.45, 0, 0.2, 1] };

export function FluxosGridDemo() {
  const reduce = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const refs = useRef<Record<string, HTMLElement | null>>({});
  const inView = useInView(rootRef, { amount: 0.4 });

  const [round, setRound] = useState(0);
  const [step, setStep] = useState(reduce ? FINAL : 0);
  const [pulse, setPulse] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [cursorOn, setCursorOn] = useState(false);
  const [press, setPress] = useState(false);
  const cx = useMotionValue(0);
  const cy = useMotionValue(0);

  useEffect(() => {
    if (reduce || !inView) return;
    let alive = true;
    const running: { stop: () => void }[] = [];
    const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

    const spot = (key: string) => {
      const root = rootRef.current;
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
    const glide = async (key: string) => {
      const p = spot(key);
      if (!p) return;
      const a = animate(cx, p.x, AIM);
      const b = animate(cy, p.y, AIM);
      running.push(a, b);
      await Promise.all([a, b]);
    };
    const click = async () => {
      setPress(true);
      await wait(150);
      setPress(false);
    };

    (async () => {
      while (alive) {
        setLeaving(false);
        setPulse(null);
        setStep(0);
        setRound((r) => r + 1);
        const root = rootRef.current;
        cx.set(root ? root.offsetWidth * 0.9 : 600);
        cy.set(root ? root.offsetHeight * 0.95 : 400);
        await wait(2000);
        if (!alive) return;
        setCursorOn(true);

        // 1 · NF emitida on OS-418
        await glide(`m-${NF_ID}-2`);
        if (!alive) return;
        await click();
        setStep(1);
        setPulse(NF_ID);
        await wait(1700);

        // 2 · OS-395 received
        await glide(`m-${PAID_ID}-3`);
        if (!alive) return;
        await click();
        setStep(2);
        setPulse(PAID_ID);
        await wait(1700);

        // 3 · filter the late ones from the KPI
        setPulse(null);
        await glide("kpi-late");
        if (!alive) return;
        await click();
        setStep(3);
        await wait(4200);
        if (!alive) return;
        setCursorOn(false);
        setLeaving(true);
        await wait(700);
      }
    })();

    return () => {
      alive = false;
      running.forEach((r) => r.stop());
    };
  }, [inView, reduce, cx, cy]);

  const current = reduce ? FINAL : step;
  const rows = rowsAt(current);
  const filtered = current >= 3;
  const shown = filtered ? rows.filter((r) => r.late) : rows;
  const receivable = rows.filter((r) => r.level === 3).reduce((s, r) => s + r.value, 0);
  const received = 214700 + rows.filter((r) => r.level === 4).reduce((s, r) => s + r.value, 0);

  return (
    <div
      ref={rootRef}
      className={styles.root}
      role="img"
      aria-label="FluxOS: grade de ordens de serviço. Uma OS avança para nota fiscal emitida, outra é marcada como recebida e a grade é filtrada pelas OS atrasadas."
    >
      <motion.div
        className={styles.window}
        aria-hidden="true"
        animate={{ opacity: leaving ? 0 : 1, y: leaving ? -10 : 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className={styles.top}>
          <strong>FluxOS</strong>
          <span>Visão clara da operação, do andamento aos resultados.</span>
          <i className={styles.newBtn}>+ Nova OS</i>
        </div>

        <div className={styles.kpis}>
          <div className={styles.kpi} style={{ "--tone": "#2d4a94" } as React.CSSProperties}>
            <small>Carteira ativa</small>
            <b>R$ 263,8k</b>
          </div>
          <div className={styles.kpi} style={{ "--tone": "#b7791f" } as React.CSSProperties}>
            <small>A receber</small>
            <Money value={receivable} />
          </div>
          <div className={styles.kpi} style={{ "--tone": "#1f7a4d" } as React.CSSProperties}>
            <small>Recebido</small>
            <Money value={received} />
          </div>
          <div
            ref={(el) => { refs.current["kpi-late"] = el; }}
            className={styles.kpi}
            data-active={filtered ? "true" : undefined}
            style={{ "--tone": "#c4323a" } as React.CSSProperties}
          >
            <small>Atrasadas</small>
            <b className={styles.lateNum}>2</b>
          </div>
        </div>

        <div className={styles.grid}>
          <div className={`${styles.row} ${styles.head}`}>
            <span>Nº</span>
            <span>Obra · cliente</span>
            <span className={styles.marcosHead}>{MARCOS.map((m) => <i key={m.key} title={m.label}>{m.key}</i>)}</span>
            <span className={styles.colWho}>Resp.</span>
            <span className={styles.colValue}>Valor</span>
            <span className={styles.colCycle}>Ciclo</span>
          </div>
          <AnimatePresence initial={false} mode="popLayout">
            {shown.map((r) => {
              const n = ROWS.findIndex((x) => x.id === r.id);
              return (
                <motion.div
                  key={`${round}-${r.id}`}
                  layout
                  className={styles.row}
                  data-pulse={pulse === r.id ? "true" : undefined}
                  data-late={r.late && filtered ? "true" : undefined}
                  initial={reduce ? false : { opacity: 0, x: -18, filter: "blur(4px)" }}
                  animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, height: 0, transition: { duration: 0.35 } }}
                  transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1], delay: current === 0 ? 0.2 + n * 0.09 : 0, layout: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } }}
                >
                  <span className={styles.num}>{r.id.slice(3)}</span>
                  <span className={styles.obra}>
                    <b>{r.title}</b>
                    <small>{r.client}</small>
                  </span>
                  <span className={styles.marcos}>
                    {MARCOS.map((m, i) => {
                      const done = i < r.level;
                      const next = i === r.level;
                      return (
                        <motion.i
                          key={m.key}
                          ref={(el) => { refs.current[`m-${r.id}-${i}`] = el; }}
                          data-state={done ? "done" : next ? "next" : undefined}
                          initial={false}
                          animate={done ? { scale: [1, 1.35, 1] } : { scale: 1 }}
                          transition={{ duration: 0.45 }}
                        >
                          {m.key}
                        </motion.i>
                      );
                    })}
                  </span>
                  <span className={`${styles.who} ${styles.colWho}`}><i>{r.who}</i></span>
                  <span className={`${styles.value} ${styles.colValue}`}>{brl(r.value)}</span>
                  <span className={`${styles.cycle} ${styles.colCycle}`} data-late={r.late ? "true" : undefined}>{r.cycle}d</span>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
        <div className={styles.pager}>
          <span>{filtered ? "Filtro: atrasadas · 2 de 6" : "Exibindo 6 de 6"}</span>
          <span>Página 1 de 1</span>
        </div>
      </motion.div>

      <div className={styles.caption} aria-hidden="true">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={current} data-alert={current === 3 ? "true" : undefined} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }}>
            {CAPTIONS[current]}
          </motion.span>
        </AnimatePresence>
      </div>

      {!reduce && (
        <motion.div
          className={styles.cursor}
          style={{ x: cx, y: cy }}
          initial={false}
          animate={{ opacity: cursorOn ? 1 : 0 }}
          transition={{ duration: 0.3 }}
          aria-hidden="true"
        >
          <motion.span className={styles.ring} animate={press ? { scale: 1, opacity: 0.5 } : { scale: 1.8, opacity: 0 }} transition={{ duration: press ? 0.12 : 0.45 }} />
          <motion.svg viewBox="0 0 24 24" animate={{ scale: press ? 0.86 : 1 }} transition={{ duration: 0.14 }}>
            <path d="M5 3.2v15.6l4.3-4.1 2.7 6.1 2.6-1.1-2.7-6h5.9z" />
          </motion.svg>
        </motion.div>
      )}
    </div>
  );
}
