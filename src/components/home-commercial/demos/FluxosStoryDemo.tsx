"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate, AnimatePresence, motion, useInView, useMotionValue, useTransform } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import styles from "./FluxosStoryDemo.module.css";

/*
 * FluxOS as a three-act motion graphic, following the product promise:
 *   1. "Veja a carteira inteira" — 120 OS arrive as loose dots and settle
 *      into a live histogram by stage.
 *   2. The bottleneck lights up: OS stuck in Execução turn red and pulse.
 *   3. "Abra a OS certa" — one red dot grows into its OS card.
 *   4. "Saia sabendo o próximo passo" — the next action is done, the stage
 *      advances, and the card shrinks back to a dot that flies to Medição.
 * Fictional data only. Reduced motion shows the settled board.
 */

const STAGES = ["Orçamento", "Execução", "Medição", "Faturamento", "Recebido"] as const;
const COUNTS = [22, 38, 17, 14, 29];
const LATE_IN_EXEC = 9;

type Dot = { id: number; col: number; late: boolean };

/* deterministic pseudo-random, stable between server and client */
const rand = (n: number) => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

function buildDots(): Dot[] {
  const dots: Dot[] = [];
  let id = 0;
  COUNTS.forEach((count, col) => {
    for (let k = 0; k < count; k++) dots.push({ id: id++, col, late: col === 1 && k >= count - LATE_IN_EXEC });
  });
  return dots;
}
const DOTS = buildDots();
/* the OS that gets opened: one of the late ones in Execução */
const FOCUS_ID = DOTS.filter((d) => d.late)[4].id;

type Phase = "scatter" | "settle" | "late" | "open" | "action" | "close" | "moved" | "leave";
const PHASE_ORDER: Phase[] = ["scatter", "settle", "late", "open", "action", "close", "moved", "leave"];
const at = (phase: Phase, from: Phase) => PHASE_ORDER.indexOf(phase) >= PHASE_ORDER.indexOf(from);

const CAPTIONS: Partial<Record<Phase, { text: string; alert?: boolean }>> = {
  scatter: { text: "120 OS espalhadas em planilhas e conversas" },
  settle: { text: "A carteira inteira, por etapa" },
  late: { text: "9 OS paradas em Execução há mais de 30 dias", alert: true },
  open: { text: "OS-412: quem, o quê e até quando" },
  action: { text: "Próximo passo concluído" },
  close: { text: "OS-412 avançou para Medição" },
  moved: { text: "OS-412 avançou para Medição" },
  leave: { text: "OS-412 avançou para Medição" },
};

function Count({ value }: { value: number }) {
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => Math.round(v).toString());
  useEffect(() => {
    const a = animate(mv, value, { duration: 1.1, ease: [0.22, 1, 0.36, 1] });
    return () => a.stop();
  }, [mv, value]);
  return <motion.b>{text}</motion.b>;
}

export function FluxosStoryDemo() {
  const reduce = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const inView = useInView(rootRef, { amount: 0.25 });
  const [size, setSize] = useState({ w: 760, h: 420 });
  const [phase, setPhase] = useState<Phase>(reduce ? "moved" : "scatter");
  const [round, setRound] = useState(0);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const sync = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (reduce || !inView) return;
    let alive = true;
    const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));
    (async () => {
      while (alive) {
        setRound((r) => r + 1);
        const script: [Phase, number][] = [
          ["scatter", 350],
          ["settle", 2600],
          ["late", 2600],
          ["open", 2400],
          ["action", 1900],
          ["close", 1000],
          ["moved", 2400],
          ["leave", 450],
        ];
        for (const [p, ms] of script) {
          if (!alive) return;
          setPhase(p);
          await wait(ms);
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [inView, reduce]);

  /* ── geometry ── */
  const compact = size.w < 560;
  const dot = compact ? 8 : 13;
  const step = compact ? 11 : 18;
  const gap = compact ? 10 : 22;
  const colW = (size.w - gap * (STAGES.length - 1)) / STAGES.length;
  const perRow = Math.min(compact ? 5 : 6, Math.max(3, Math.floor((colW + (step - dot)) / step)));
  const baseY = size.h - dot;

  const moved = at(phase, "moved");
  const colOf = (d: Dot) => (d.id === FOCUS_ID && moved ? 2 : d.col);
  const counts = STAGES.map((_, c) => DOTS.filter((d) => colOf(d) === c).length);

  /* slot index per column: late ones stacked last (top), the moved one appended */
  const slots = new Map<number, { x: number; y: number }>();
  STAGES.forEach((_, c) => {
    const inCol = DOTS.filter((d) => colOf(d) === c).sort((a, b) => {
      const ka = a.id === FOCUS_ID ? 2 : a.late ? 1 : 0;
      const kb = b.id === FOCUS_ID ? 2 : b.late ? 1 : 0;
      return ka - kb || a.id - b.id;
    });
    const used = perRow * step - (step - dot);
    const x0 = Math.round(c * (colW + gap) + (colW - used) / 2);
    inCol.forEach((d, k) => {
      slots.set(d.id, { x: x0 + (k % perRow) * step, y: baseY - Math.floor(k / perRow) * step });
    });
  });

  const scattered = phase === "scatter" || phase === "leave";
  const showLate = at(phase, "late") && phase !== "leave";
  const dim = phase === "open" || phase === "action";
  const cardOpen = phase === "open" || phase === "action";
  const cardMounted = phase === "open" || phase === "action" || phase === "close";
  const actionDone = at(phase, "action");
  const focusSlot = slots.get(FOCUS_ID)!;

  /* card geometry */
  const cardW = Math.min(compact ? size.w - 8 : 400, size.w - 8);
  const cardH = compact ? 300 : 306;
  const cardX = (size.w - cardW) / 2;
  const cardY = Math.max(0, Math.round((size.h - cardH) / 2 - 6));

  const cap = CAPTIONS[phase] ?? CAPTIONS.settle!;

  return (
    <div
      ref={rootRef}
      className={styles.root}
      role="img"
      aria-label="FluxOS: 120 ordens de serviço se organizam por etapa; as paradas em Execução ficam em destaque; uma delas é aberta com responsável e próxima ação, e avança para Medição."
    >
      <div className={styles.head} aria-hidden="true">
        <span className={styles.caption}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={cap.text}
              data-alert={cap.alert ? "true" : undefined}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3 }}
            >
              {cap.text}
            </motion.span>
          </AnimatePresence>
        </span>
      </div>

      <div ref={stageRef} className={styles.stage} aria-hidden="true">
        {/* bottleneck bracket over Execução */}
        <motion.span
          className={styles.bracket}
          style={{ left: colW + gap - 6, width: colW + 12 }}
          initial={false}
          animate={{ opacity: showLate && !dim && !moved ? 1 : 0, y: showLate ? 0 : 8 }}
          transition={{ duration: 0.5 }}
        >
          <em>gargalo</em>
        </motion.span>

        {DOTS.map((d, i) => {
          const s = slots.get(d.id)!;
          const isFocus = d.id === FOCUS_ID;
          const red = showLate && d.late && !(isFocus && moved);
          const hidden = isFocus && cardMounted;
          const sx = Math.round(rand(i + 1) * (size.w - dot));
          const sy = Math.round(rand(i + 101) * (size.h - dot));
          return (
            <motion.span
              key={`${round}-${d.id}`}
              className={styles.dot}
              data-red={red ? "true" : undefined}
              data-recv={d.col === 4 ? "true" : undefined}
              data-focus={isFocus && moved && phase !== "leave" ? "true" : undefined}
              style={{ width: dot, height: dot }}
              initial={reduce ? false : { x: Math.round(sx + (rand(i + 51) - 0.5) * 90), y: Math.round(sy + (rand(i + 77) - 0.5) * 70), opacity: 0, scale: 0.4 }}
              animate={{
                x: scattered ? sx : s.x,
                y: scattered ? sy : s.y,
                opacity: hidden ? 0 : phase === "leave" ? 0 : scattered ? 0.45 : dim && !d.late ? 0.18 : dim ? 0.35 : 1,
                scale: scattered ? 0.7 : 1,
              }}
              transition={
                phase === "scatter"
                  ? { duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: rand(i + 13) * 0.15 }
                  : phase === "settle"
                  ? { type: "spring", stiffness: 120, damping: 17, delay: (d.col * 0.12) + (i % 24) * 0.012 }
                  : phase === "moved" && isFocus
                    ? { duration: 0 }
                    : { duration: phase === "leave" ? 0.45 : 0.6, ease: [0.22, 1, 0.36, 1], delay: phase === "leave" ? rand(i + 7) * 0.15 : 0 }
              }
            />
          );
        })}

        {/* the opened OS: grows from its dot, shrinks into its new slot */}
        <AnimatePresence>
          {cardMounted && (
            <motion.div
              key={`card-${round}`}
              className={styles.card}
              initial={{ left: focusSlot.x, top: focusSlot.y, width: dot, height: dot, borderRadius: dot, opacity: 1 }}
              animate={
                cardOpen
                  ? { left: cardX, top: cardY, width: cardW, height: "auto", borderRadius: 18, opacity: 1 }
                  : { left: slots.get(FOCUS_ID)!.x, top: slots.get(FOCUS_ID)!.y, width: dot, height: dot, borderRadius: dot, opacity: 1 }
              }
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              transition={{ duration: cardOpen ? 0.75 : 0.85, ease: [0.65, 0, 0.35, 1] }}
            >
              <motion.div
                className={styles.cardBody}
                initial={{ opacity: 0 }}
                animate={{ opacity: cardOpen ? 1 : 0 }}
                transition={{ duration: 0.3, delay: cardOpen ? 0.45 : 0 }}
              >
                <div className={styles.cardTop}>
                  <span className={styles.osId}>OS-412</span>
                  <span className={styles.lateBadge} data-off={actionDone ? "true" : undefined}>{actionDone ? "Em dia" : "Parada há 38 dias"}</span>
                </div>
                <strong className={styles.cardTitle}>Pintura das áreas comuns</strong>
                <span className={styles.cardMeta}>Residencial Jardins · Bloco B</span>

                <div className={styles.facts}>
                  <span>
                    <small>Responsável</small>
                    <b><i>CR</i>Camila R.</b>
                  </span>
                  <span>
                    <small>Valor</small>
                    <b>R$ 26,9k</b>
                  </span>
                  <span>
                    <small>Na etapa</small>
                    <b data-late={actionDone ? undefined : "true"}>{actionDone ? "hoje" : "38 dias"}</b>
                  </span>
                </div>

                <div className={styles.track}>
                  {["Orçamento", "Execução", "Medição", "Fat.", "Receb."].map((label, k) => {
                    const doneK = actionDone ? 2 : 1;
                    return (
                      <span key={label} data-state={k < doneK ? "done" : k === doneK ? "now" : undefined}>
                        <i />
                        <small>{label}</small>
                      </span>
                    );
                  })}
                </div>

                <div className={styles.next} data-done={actionDone ? "true" : undefined}>
                  <span className={styles.check}>
                    <svg viewBox="0 0 12 12"><motion.path d="M2.5 6.3l2.3 2.3 4.7-5" initial={false} animate={{ pathLength: actionDone ? 1 : 0 }} transition={{ duration: 0.35 }} /></svg>
                  </span>
                  <span className={styles.nextText}>
                    <small>Próxima ação</small>
                    <b>Medir área pintada e anexar fotos</b>
                  </span>
                  <span className={styles.nextWho}>
                    <i>CR</i>
                    <small>sex 12/12</small>
                  </span>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className={styles.labels} aria-hidden="true" style={{ gap }}>
        {STAGES.map((label, c) => (
          <motion.span
            key={label}
            data-hot={c === 1 && showLate && !moved ? "true" : c === 2 && moved && phase !== "leave" ? "up" : undefined}
            initial={false}
            animate={{ opacity: scattered ? 0.35 : 1 }}
          >
            <small>{label}</small>
            <Count value={scattered && !reduce ? 0 : counts[c]} />
          </motion.span>
        ))}
      </div>
    </div>
  );
}
