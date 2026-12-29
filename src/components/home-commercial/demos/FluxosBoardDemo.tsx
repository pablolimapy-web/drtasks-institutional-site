"use client";

import { useEffect, useRef, useState } from "react";
import { animate, AnimatePresence, LayoutGroup, motion, useInView, useMotionValue } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import styles from "./FluxosBoardDemo.module.css";

/*
 * Home "FluxOS" moment, without a window frame: the work-order cards fly in
 * scattered and settle into their stages; then a cursor drags orders forward
 * while one stays stuck in Execução and turns late; finally the cursor clicks
 * it and the alert opens. Plays only on screen; reduced motion = final frame.
 */

const STAGES = ["Orçamento", "Execução", "Medição", "Entrega"] as const;

type Order = { id: string; title: string; who: string; due: string };

const ORDERS: Order[] = [
  { id: "OS-418", title: "Adequação elétrica — Torre B", who: "Marina C.", due: "11/10" },
  { id: "OS-421", title: "Reparo de cobertura — Bloco 3", who: "Lucas V.", due: "14/10" },
  { id: "OS-403", title: "Fachada — Torre A", who: "Rafael L.", due: "15/10" },
  { id: "OS-412", title: "Pintura — Áreas comuns", who: "Camila R.", due: "08/10" },
  { id: "OS-395", title: "Forro e drywall — Pav. 2", who: "Bruno M.", due: "13/10" },
  { id: "OS-388", title: "Iluminação — Área externa", who: "Diego N.", due: "12/10" },
];
const LATE_ID = "OS-412";

const START: Record<string, number> = { "OS-418": 0, "OS-421": 0, "OS-403": 1, "OS-412": 1, "OS-395": 2, "OS-388": 3 };
/* each move pushes one order one stage forward; lateDays grows while OS-412 sits still */
const MOVES: { id: string; lateDays: number }[] = [
  { id: "OS-395", lateDays: 0 },
  { id: "OS-403", lateDays: 0 },
  { id: "OS-418", lateDays: 1 },
  { id: "OS-403", lateDays: 2 },
  { id: "OS-418", lateDays: 3 },
];
const stagesAt = (n: number) => {
  const s = { ...START };
  for (let k = 0; k < n; k++) s[MOVES[k].id] += 1;
  return s;
};
const FINAL = MOVES.length;

/* where each card comes from on entry: a loose pile that snaps into the board */
const SCATTER = [
  { x: 260, y: 140, r: -14 },
  { x: 180, y: -60, r: 10 },
  { x: 90, y: 170, r: 7 },
  { x: 40, y: -90, r: -9 },
  { x: -90, y: 150, r: 12 },
  { x: -210, y: -40, r: -6 },
];

type Tween = { duration: number; ease: [number, number, number, number] };
const MOVE: Tween = { duration: 0.85, ease: [0.22, 1, 0.36, 1] };

export function FluxosBoardDemo() {
  const reduce = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const inView = useInView(rootRef, { amount: 0.4 });

  const [round, setRound] = useState(0);
  const [step, setStep] = useState(reduce ? FINAL : 0);
  const [grab, setGrab] = useState<string | null>(null);
  const [focus, setFocus] = useState(false);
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
    const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

    /* card position from layout (offsets ignore the transforms motion is animating) */
    const spot = (id: string) => {
      const root = rootRef.current;
      let el: HTMLElement | null = cardRefs.current[id] ?? null;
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
      return { x: x + w * 0.62, y: y + h * 0.55 };
    };
    const glide = async (id: string, t: Tween = MOVE) => {
      const p = spot(id);
      if (!p) return;
      const a = animate(cx, p.x, t);
      const b = animate(cy, p.y, t);
      running.push(a, b);
      await Promise.all([a, b]);
    };

    (async () => {
      while (alive) {
        setLeaving(false);
        setFocus(false);
        setGrab(null);
        setStep(0);
        setRound((r) => r + 1);
        const root = rootRef.current;
        cx.set(root ? root.offsetWidth * 0.92 : 600);
        cy.set(root ? root.offsetHeight * 0.95 : 400);
        await wait(1700); // entrance
        if (!alive) return;
        setCursorOn(true);

        for (let k = 0; k < MOVES.length && alive; k++) {
          const { id } = MOVES[k];
          await glide(id, { duration: 0.8, ease: [0.45, 0, 0.2, 1] });
          if (!alive) return;
          setPress(true);
          setGrab(id);
          await wait(260);
          setStep(k + 1);
          await frame();
          await frame();
          await glide(id);
          if (!alive) return;
          setPress(false);
          setGrab(null);
          await wait(850);
        }

        await glide(LATE_ID, { duration: 0.8, ease: [0.45, 0, 0.2, 1] });
        if (!alive) return;
        setPress(true);
        await wait(160);
        setPress(false);
        setFocus(true);
        await wait(4200);
        if (!alive) return;
        setCursorOn(false);
        setFocus(false);
        setLeaving(true);
        await wait(800);
      }
    })();

    return () => {
      alive = false;
      running.forEach((r) => r.stop());
    };
  }, [inView, reduce, cx, cy]);

  const current = reduce ? FINAL : step;
  const stage = stagesAt(current);
  const lateDays = current > 0 ? MOVES[current - 1].lateDays : 0;
  const late = lateDays > 0;
  const dest = grab ? stage[grab] : null;
  const showFocus = reduce ? late : focus;
  const caption = showFocus
    ? { key: "focus", text: `${LATE_ID} parada em Execução há ${lateDays} dias`, alert: true }
    : current > 0
      ? { key: `m${current}`, text: `${MOVES[current - 1].id} avançou para ${STAGES[stage[MOVES[current - 1].id]]}`, alert: false }
      : { key: "idle", text: `${ORDERS.length} ordens em andamento`, alert: false };

  return (
    <div
      ref={rootRef}
      className={styles.root}
      role="img"
      aria-label="FluxOS: ordens de serviço avançando entre Orçamento, Execução, Medição e Entrega, enquanto uma OS parada em Execução é marcada como atrasada."
    >
      <div className={styles.head} aria-hidden="true">
        <strong>Carteira de OS</strong>
        <span className={styles.caption}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={caption.key}
              data-alert={caption.alert ? "true" : undefined}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3 }}
            >
              {caption.text}
            </motion.span>
          </AnimatePresence>
        </span>
      </div>

      <LayoutGroup id={`fluxos-${round}`}>
        <div className={styles.board} aria-hidden="true">
          {STAGES.map((label, s) => {
            const here = ORDERS.filter((o) => stage[o.id] === s);
            return (
              <div key={label} className={styles.lane} data-target={dest === s ? "true" : undefined}>
                <div className={styles.laneHead}>
                  <span>{label}</span>
                  <motion.b key={`${round}-${here.length}`} initial={reduce ? false : { scale: 1.4, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.45 }}>
                    {here.length}
                  </motion.b>
                </div>
                <div className={styles.cards}>
                  {here.map((o) => {
                    const n = ORDERS.indexOf(o);
                    const from = SCATTER[n];
                    const isLate = o.id === LATE_ID && late;
                    const lifted = grab === o.id;
                    return (
                      <motion.div
                        key={`${round}-${o.id}`}
                        ref={(el) => { cardRefs.current[o.id] = el; }}
                        layoutId={`${round}-${o.id}`}
                        layout
                        layoutCrossfade={false}
                        className={styles.card}
                        data-late={isLate ? "true" : undefined}
                        data-lifted={lifted ? "true" : undefined}
                        data-focus={isLate && focus ? "true" : undefined}
                        initial={reduce ? false : { x: from.x, y: from.y, rotate: from.r, opacity: 0 }}
                        animate={
                          leaving
                            ? { x: 0, y: -18, rotate: 0, opacity: 0 }
                            : { x: 0, y: lifted ? -6 : 0, rotate: lifted ? -2 : 0, opacity: showFocus && !isLate ? 0.35 : 1 }
                        }
                        transition={{
                          layout: MOVE,
                          default: leaving
                            ? { duration: 0.5, ease: [0.4, 0, 1, 1], delay: n * 0.04 }
                            : { type: "spring", stiffness: 210, damping: 22, delay: round > 0 && current === 0 ? 0.15 + n * 0.09 : 0 },
                        }}
                      >
                        <span className={styles.cardTop}>
                          <span className={styles.osId}>{o.id}</span>
                          {isLate ? (
                            <motion.span className={styles.badge} initial={reduce ? false : { opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }}>
                              Atrasada {lateDays}d
                            </motion.span>
                          ) : (
                            <span className={styles.due}>{o.due}</span>
                          )}
                        </span>
                        <span className={styles.title}>{o.title}</span>
                        <span className={styles.who}>
                          <i>{o.who.slice(0, 1)}</i>
                          {o.who}
                        </span>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </LayoutGroup>

      <div className={styles.alert} data-on={(reduce ? late : focus) ? "true" : undefined} aria-hidden="true">
        <span className={styles.alertDot} />
        <span>
          <b>OS-412 parada em Execução</b> · prazo era 08/10 · responsável Camila R.
        </span>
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
