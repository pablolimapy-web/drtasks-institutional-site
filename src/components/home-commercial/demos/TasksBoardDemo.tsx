"use client";

import { useEffect, useRef, useState } from "react";
import { animate, AnimatePresence, LayoutGroup, motion, useInView, useMotionValue } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import styles from "./TasksBoardDemo.module.css";

/*
 * Home "Projetos e Tarefas" moment, modelled on the real Tarefas kanban
 * (columns by deadline). A cursor ticks off today's task (it lands in
 * Concluídas), drags an overdue one to this week, then creates a new task.
 * The KPI strip follows every move. Fictional data only.
 */

type Col = "late" | "today" | "week" | "done";
const COLS: { id: Col; label: string; tone: string }[] = [
  { id: "late", label: "Em atraso", tone: "#e5484d" },
  { id: "today", label: "Para hoje", tone: "#f5a524" },
  { id: "week", label: "Nesta semana", tone: "#3e63dd" },
  { id: "done", label: "Concluídas", tone: "#30a46c" },
];

type Task = { id: string; title: string; obra: string; dot: string; who: string[]; col: Col; due?: string; late?: number };

const TASKS: Task[] = [
  { id: "T-218", title: "Enviar cotação de esquadrias", obra: "Residencial Jardins", dot: "#e0613a", who: ["AR", "LC"], col: "late", late: 6 },
  { id: "T-204", title: "Revisar medição e evidências", obra: "Hotel Mirante", dot: "#8b5cf6", who: ["MT", "AR", "PN"], col: "late", late: 4 },
  { id: "T-231", title: "Conferir medição da Torre B", obra: "Condomínio Aurora", dot: "#3e63dd", who: ["PN"], col: "today" },
  { id: "T-236", title: "Liberar frente de pintura", obra: "Clínica Vida Leve", dot: "#30a46c", who: ["LC", "MT"], col: "today" },
  { id: "T-240", title: "Aprovar projeto elétrico", obra: "Colégio Boa Vista", dot: "#0ea5e9", who: ["AR"], col: "week", due: "qui 11/12" },
  { id: "T-189", title: "Registrar pendências da etapa", obra: "Galpão Logístico Sul", dot: "#64748b", who: ["PN", "MT"], col: "done" },
  { id: "T-176", title: "Validar escopo com a equipe", obra: "Hotel Mirante", dot: "#8b5cf6", who: ["AR"], col: "done" },
];
const NEW_TASK: Task = { id: "T-242", title: "Vistoria da laje do Bloco C", obra: "Edifício Atlântico", dot: "#d6409f", who: ["MT"], col: "today" };

const DONE_ID = "T-231";
const MOVE_ID = "T-218";
const FINAL = 3;

/* step 1: T-231 done · step 2: T-218 rescheduled · step 3: new task */
function tasksAt(step: number) {
  const list = TASKS.map((t) => ({ ...t }));
  if (step >= 1) list.find((t) => t.id === DONE_ID)!.col = "done";
  if (step >= 2) {
    const t = list.find((x) => x.id === MOVE_ID)!;
    t.col = "week";
    t.due = "sex 12/12";
    t.late = undefined;
  }
  if (step >= 3) list.splice(4, 0, { ...NEW_TASK });
  return list;
}

const CAPTIONS = [
  "4 tarefas abertas em 6 obras",
  "T-231 concluída: medição conferida",
  "T-218 reprogramada para sexta",
  "Nova tarefa criada na obra certa",
];

const SCATTER = [
  { x: 140, y: 90, r: -10 }, { x: 60, y: -50, r: 7 }, { x: -40, y: 120, r: 5 }, { x: -120, y: -40, r: -8 },
  { x: 90, y: 160, r: 9 }, { x: -160, y: 80, r: -6 }, { x: 30, y: -110, r: 4 }, { x: -80, y: 140, r: -5 },
];

type Tween = { duration: number; ease: [number, number, number, number] };
const MOVE: Tween = { duration: 0.85, ease: [0.22, 1, 0.36, 1] };
const AIM: Tween = { duration: 0.9, ease: [0.45, 0, 0.2, 1] };
/* cards travel on a soft spring and settle with a hint of overshoot */
const LAYOUT = { type: "spring", stiffness: 210, damping: 26, mass: 0.9 } as const;
/* the arrow arcs instead of sliding in straight lines: y eases differently from x */
const ARC_Y: [number, number, number, number] = [0.2, 0.75, 0.25, 1];

const BURST = [0, 60, 120, 180, 240, 300];

function Kpi({ label, value, tone, hint }: { label: string; value: number; tone: string; hint: string }) {
  const first = useRef(value);
  return (
    <div className={styles.kpi} style={{ "--tone": tone } as React.CSSProperties}>
      {value !== first.current && <i key={value} className={styles.kpiFlash} aria-hidden="true" />}
      <small>{label}</small>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.b key={value} initial={{ y: 14, opacity: 0, filter: "blur(3px)" }} animate={{ y: 0, opacity: 1, filter: "blur(0px)" }} exit={{ y: -14, opacity: 0, filter: "blur(3px)" }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}>
          {value}
        </motion.b>
      </AnimatePresence>
      <em>{hint}</em>
    </div>
  );
}

export function TasksBoardDemo() {
  const reduce = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const refs = useRef<Record<string, HTMLElement | null>>({});
  const inView = useInView(rootRef, { amount: 0.4 });

  const [round, setRound] = useState(0);
  const [step, setStep] = useState(reduce ? FINAL : 0);
  const [grab, setGrab] = useState<string | null>(null);
  const [ticking, setTicking] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [cursorOn, setCursorOn] = useState(false);
  const [press, setPress] = useState(false);
  const [typed, setTyped] = useState(reduce ? NEW_TASK.title.length : 0);
  const [dropped, setDropped] = useState<string | null>(null);
  const [pressNew, setPressNew] = useState(false);
  const cx = useMotionValue(0);
  const cy = useMotionValue(0);

  useEffect(() => {
    if (reduce || !inView) return;
    let alive = true;
    const running: { stop: () => void }[] = [];
    const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));
    const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()));

    const spot = (key: string, fx = 0.62, fy = 0.55) => {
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
      return { x: x + w * fx, y: y + h * fy };
    };
    const glide = async (key: string, t: Tween = MOVE, fx?: number, fy?: number) => {
      const p = spot(key, fx, fy);
      if (!p) return;
      const a = animate(cx, p.x, t);
      const b = animate(cy, p.y, t === AIM ? { ...t, ease: ARC_Y } : t);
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
        setGrab(null);
        setTicking(null);
        setTyped(0);
        setDropped(null);
        setStep(0);
        setRound((r) => r + 1);
        const root = rootRef.current;
        cx.set(root ? root.offsetWidth * 0.9 : 600);
        cy.set(root ? root.offsetHeight * 0.95 : 400);
        await wait(1800);
        if (!alive) return;
        setCursorOn(true);

        // 1 · tick today's task: it lands in Concluídas
        await glide(`check-${DONE_ID}`, AIM, 0.5, 0.5);
        if (!alive) return;
        await click();
        setTicking(DONE_ID);
        await wait(650);
        setGrab(DONE_ID);
        setStep(1);
        await frame();
        await frame();
        await glide(DONE_ID);
        if (!alive) return;
        setGrab(null);
        setTicking(null);
        setDropped(DONE_ID);
        await wait(900);

        // 2 · drag the overdue task to this week
        await glide(MOVE_ID, AIM);
        if (!alive) return;
        setPress(true);
        setGrab(MOVE_ID);
        await wait(260);
        setStep(2);
        await frame();
        await frame();
        await glide(MOVE_ID);
        if (!alive) return;
        setPress(false);
        setGrab(null);
        setDropped(MOVE_ID);
        await wait(900);

        // 3 · Nova tarefa: a new card types itself in Para hoje
        await glide("new", AIM, 0.5, 0.5);
        if (!alive) return;
        setPressNew(true);
        await click();
        setPressNew(false);
        setStep(3);
        for (let i = 1; i <= NEW_TASK.title.length && alive; i++) {
          setTyped(i);
          await wait(38);
        }
        await wait(3600);
        if (!alive) return;
        setCursorOn(false);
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
  const tasks = tasksAt(current);
  const count = (c: Col) => tasks.filter((t) => t.col === c).length;
  const open = 34 + tasks.filter((t) => t.col !== "done").length;
  const dest = grab ? tasks.find((t) => t.id === grab)?.col : null;

  return (
    <div
      ref={rootRef}
      className={styles.root}
      role="img"
      aria-label="Tarefas: uma tarefa de hoje é concluída, uma atrasada é reprogramada para a semana e uma nova tarefa é criada, com os indicadores atualizando."
    >
      <div className={styles.window} aria-hidden="true">
        <div className={styles.top}>
          <strong>Tarefas</strong>
          <span className={styles.views}>
            <i>Minhas tarefas</i>
            <i data-on="true">Kanban</i>
            <i>Tabela</i>
            <i>Gantt</i>
            <i>Calendário</i>
          </span>
          <motion.span
            ref={(el) => { refs.current.new = el; }}
            className={styles.newBtn}
            animate={pressNew ? { scale: 0.92 } : { scale: 1 }}
            transition={{ type: "spring", stiffness: 600, damping: 18 }}
          >
            + Nova tarefa
          </motion.span>
        </div>

        <div className={styles.kpis}>
          <Kpi label="Abertas" value={open} tone="#3e63dd" hint="6 obras" />
          <Kpi label="Atrasadas" value={count("late")} tone="#e5484d" hint="prazo vencido" />
          <Kpi label="Vencem hoje" value={count("today")} tone="#f5a524" hint="qua 10/12" />
          <Kpi label="Concluídas" value={39 + count("done")} tone="#30a46c" hint="este mês" />
        </div>

        <LayoutGroup id={`tasks-${round}`}>
          <div className={styles.board}>
            {COLS.map((col) => {
              const here = tasks.filter((t) => t.col === col.id);
              return (
                <div key={col.id} className={styles.lane} data-target={dest === col.id ? "true" : undefined} style={{ "--tone": col.tone } as React.CSSProperties}>
                  <div className={styles.laneHead}>
                    <span><i />{col.label}</span>
                    <motion.b key={`${round}-${here.length}`} initial={reduce ? false : { scale: 1.4, opacity: 0.4 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.45 }}>
                      {here.length}
                    </motion.b>
                  </div>
                  <div className={styles.cards}>
                    {here.map((t) => {
                      const n = TASKS.findIndex((x) => x.id === t.id);
                      const from = SCATTER[n < 0 ? 7 : n];
                      const isNew = t.id === NEW_TASK.id;
                      const done = t.col === "done" || ticking === t.id;
                      const lifted = grab === t.id;
                      return (
                        <motion.div
                          key={`${round}-${t.id}`}
                          ref={(el) => { refs.current[t.id] = el; }}
                          layoutId={`${round}-${t.id}`}
                          layout
                          layoutCrossfade={false}
                          className={styles.card}
                          data-col={t.col}
                          data-lifted={lifted ? "true" : undefined}
                          data-new={isNew && !reduce ? "true" : undefined}
                          initial={reduce ? false : isNew ? { opacity: 0, scale: 0.85, y: -10 } : { x: from.x, y: from.y, rotate: from.r, opacity: 0 }}
                          animate={
                            leaving
                              ? { x: 0, y: -18, rotate: 0, opacity: 0, filter: "blur(4px)" }
                              : lifted
                                ? { x: 0, y: -8, rotate: 2.5, opacity: 1, scale: 1.04, filter: "blur(0px)" }
                                : dropped === t.id
                                  ? { x: 0, y: 0, rotate: 0, opacity: 1, scale: [1.04, 0.985, 1], filter: "blur(0px)" }
                                  : { x: 0, y: 0, rotate: 0, opacity: 1, scale: 1, filter: "blur(0px)" }
                          }
                          transition={{
                            layout: LAYOUT,
                            default: leaving
                              ? { duration: 0.5, ease: [0.4, 0, 1, 1], delay: (n < 0 ? 7 : n) * 0.035 }
                              : isNew
                                ? { type: "spring", stiffness: 320, damping: 24 }
                                : lifted
                                  ? { type: "spring", stiffness: 380, damping: 22 }
                                  : dropped === t.id
                                    ? { duration: 0.5, ease: [0.22, 1, 0.36, 1] }
                                  : { type: "spring", stiffness: 190, damping: 22, delay: current === 0 ? 0.15 + n * 0.08 : 0 },
                          }}
                        >
                          <span className={styles.cardTop}>
                            <span
                              ref={(el) => { refs.current[`check-${t.id}`] = el; }}
                              className={styles.check}
                              data-on={done ? "true" : undefined}
                            >
                              {ticking === t.id && BURST.map((deg) => (
                                <i key={deg} className={styles.spark} style={{ "--a": `${deg}deg` } as React.CSSProperties} />
                              ))}
                              <svg viewBox="0 0 12 12"><motion.path d="M2.5 6.3l2.3 2.3 4.7-5" initial={false} animate={{ pathLength: done ? 1 : 0 }} transition={{ duration: 0.3 }} /></svg>
                            </span>
                            <span className={styles.tid}>{t.id}</span>
                          </span>
                          <span className={styles.title} data-done={done ? "true" : undefined}>
                            {isNew ? NEW_TASK.title.slice(0, typed) : t.title}
                            {isNew && typed < NEW_TASK.title.length && <i className={styles.caret} />}
                          </span>
                          <span className={styles.obra}><i style={{ background: t.dot }} />{t.obra}</span>
                          <span className={styles.foot}>
                            {t.col === "late" && <em data-tone="late">Atrasada {t.late} dias</em>}
                            {t.col === "today" && <em data-tone="today">Hoje</em>}
                            {t.col === "week" && <em data-tone="week">{t.due}</em>}
                            {t.col === "done" && <em data-tone="done">Concluída</em>}
                            <span className={styles.avatars}>
                              {t.who.map((w) => <i key={w}>{w}</i>)}
                            </span>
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
      </div>

      <div className={styles.caption} aria-hidden="true">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={current} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }}>
            <i data-step={current} />{CAPTIONS[current]}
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
