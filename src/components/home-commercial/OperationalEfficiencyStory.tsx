"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useMotionValue, useSpring, useTransform } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import type { MotionValue } from "motion/react";
import { operationalEfficiencyStories } from "@/lib/homeCommercialNarrative";
import styles from "./OperationalEfficiencyStory.module.css";

/*
 * One routine at a time, autoplaying while on screen:
 *   phase 0 — the old routine is shown
 *   phase 1 — it gets struck through
 *   phase 2 — the Dr. Tasks version replaces it, with its effect
 * Pausable; stops off-screen, in background tabs and with reduced motion.
 */

const PHASE_MS = [1900, 900, 3200];
const ease = [0.16, 1, 0.3, 1] as const;
const labels = ["Consolidação", "Status", "Aprovação", "Caixa"] as const;

/* the headline opens the film: words rise in, then the routines start */
const TITLE = [
  { text: "Não pedimos que você acredite.", tone: "soft" },
  { text: "Mostramos o trabalho que deixa de existir.", tone: "strong" },
] as const;
const WORD_STAGGER = 0.06;
const TITLE_WORDS = TITLE.reduce((n, line) => n + line.text.split(" ").length, 0);
const TITLE_MS = Math.round((TITLE_WORDS * WORD_STAGGER + 0.7) * 1000);

function AnimatedTitle({ run }: { run: boolean }) {
  let w = 0;
  return (
    <p className={styles.title} aria-hidden="true">
      {TITLE.map((line) => (
        <span key={line.text} className={styles.titleLine} data-tone={line.tone}>
          {line.tone === "strong" && (
            <motion.i
              className={styles.titleSweep}
              initial={{ scaleX: 0 }}
              animate={run ? { scaleX: 1 } : undefined}
              transition={{ duration: 0.9, ease, delay: TITLE_WORDS * WORD_STAGGER + 0.45 }}
            />
          )}
          {line.text.split(" ").map((word, i) => {
            const delay = w++ * WORD_STAGGER;
            return (
              <Fragment key={i}>
                <span className={styles.word}>
                  <motion.span
                    initial={{ y: "110%", opacity: 0, filter: "blur(6px)" }}
                    animate={run ? { y: "0%", opacity: 1, filter: "blur(0px)", transitionEnd: { filter: "none" } } : undefined}
                    transition={{ duration: 0.75, ease, delay }}
                  >
                    {word}
                  </motion.span>
                </span>{" "}
              </Fragment>
            );
          })}
        </span>
      ))}
    </p>
  );
}

type Tool = { name: string; icon: keyof typeof toolIcons; tone: string; ping: string };

/* what each routine used to depend on, and the connected steps that replace it */
const visuals: { tools: Tool[]; steps: string[] }[] = [
  {
    tools: [
      { name: "Planilha", icon: "sheet", tone: "#1e7e43", ping: "v7_final" },
      { name: "WhatsApp", icon: "chat", tone: "#148a4b", ping: "12" },
      { name: "Sistema financeiro", icon: "money", tone: "#56677c", ping: "!" },
    ],
    steps: ["OS", "Medição", "NF", "Pagamento"],
  },
  {
    tools: [
      { name: "Ligações", icon: "phone", tone: "#b26a00", ping: "3" },
      { name: "WhatsApp", icon: "chat", tone: "#148a4b", ping: "27" },
      { name: "Reunião de status", icon: "calendar", tone: "#56677c", ping: "14h" },
    ],
    steps: ["Etapa", "Responsável", "Prazo"],
  },
  {
    tools: [
      { name: "Áudio", icon: "mic", tone: "#148a4b", ping: "0:48" },
      { name: "Print do orçamento", icon: "image", tone: "#56677c", ping: "IMG" },
      { name: "E-mail encaminhado", icon: "mail", tone: "#b3261e", ping: "Fwd:" },
    ],
    steps: ["Solicitação", "Alçada", "Aprovação", "Rastro"],
  },
  {
    tools: [
      { name: "Extrato bancário", icon: "bank", tone: "#56677c", ping: "OFX" },
      { name: "Planilha de caixa", icon: "sheet", tone: "#1e7e43", ping: "v3" },
      { name: "Saldo global", icon: "money", tone: "#56677c", ping: "?" },
    ],
    steps: ["Receitas", "Despesas", "Obra / OS"],
  },
];

const toolIcons = {
  sheet: <path d="M4 4h16v16H4zM4 10h16M4 15h16M10 4v16" />,
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  money: <path d="M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6 12h.01M18 12h.01" />,
  phone: <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />,
  calendar: <path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" />,
  mic: <path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3" />,
  image: <path d="M4 5h16v14H4zM8 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM20 15l-5-5-9 9" />,
  mail: <path d="M4 6h16v12H4zM4 7l8 6 8-6" />,
  bank: <path d="M3 10h18M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18M12 3l9 5H3z" />,
};

function Icon({ name, size = 16 }: { name: keyof typeof toolIcons; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {toolIcons[name]}
    </svg>
  );
}

/* panel checks: first check time and spacing (s) */
const STEP_START = 0.75;
const STEP_GAP = 0.3;

/* fan positions of the loose tool cards */
const fan = [
  { x: -96, y: -112, r: -6 },
  { x: 76, y: -4, r: 4 },
  { x: -56, y: 108, r: -2 },
];

function Visual({ index, phase, px, py }: { index: number; phase: number; px: MotionValue<number>; py: MotionValue<number> }) {
  const v = visuals[index];
  const merged = phase === 2;
  // depth: loose tools float closer to the viewer than the panel
  const toolsX = useTransform(px, (n) => n * 34);
  const toolsY = useTransform(py, (n) => n * 26);
  const panelX = useTransform(px, (n) => n * 14);
  const panelY = useTransform(py, (n) => n * 10);
  const panelRY = useTransform(px, (n) => n * 10);
  const panelRX = useTransform(py, (n) => n * -8);
  const glowX = useTransform(px, (n) => n * -30);
  const doneAt = STEP_START + (v.steps.length - 1) * STEP_GAP + 0.35;
  return (
    <div className={styles.visual} aria-hidden="true">
      {/* soft light that blooms when the routine collapses into one view */}
      <motion.i
        className={styles.bloom}
        style={{ x: glowX }}
        initial={false}
        animate={{ opacity: merged ? 1 : 0, scale: merged ? 1 : 0.6 }}
        transition={{ duration: 1.1, ease, delay: merged ? 0.25 : 0 }}
      />
      <motion.div className={styles.layer} style={{ x: toolsX, y: toolsY }}>
      {/* loose tools */}
      {v.tools.map((tool, i) => (
        <motion.div
          key={`${index}-${tool.name}`}
          className={styles.tool}
          initial={{ opacity: 0, x: fan[i].x * 1.4, y: fan[i].y * 1.4, rotate: fan[i].r * 2 }}
          animate={
            merged
              ? { opacity: 0, x: 0, y: 0, rotate: 0, scale: 0.5, filter: "grayscale(1)" }
              : phase === 1
                ? { opacity: 0.75, x: [fan[i].x, fan[i].x - 6, fan[i].x + 5, fan[i].x - 3, fan[i].x], y: fan[i].y, rotate: fan[i].r, scale: 0.97, filter: "grayscale(1)" }
                : { opacity: 1, x: fan[i].x, y: [fan[i].y, fan[i].y - 7, fan[i].y], rotate: fan[i].r, scale: 1, filter: "grayscale(0)" }
          }
          transition={
            merged
              ? { duration: 0.55, ease: [0.6, 0, 0.9, 0.2], delay: i * 0.06 }
              : phase === 1
                ? { x: { duration: 0.45, ease: "easeInOut", delay: 0.15 + i * 0.07 }, default: { duration: 0.4, ease } }
                : { default: { type: "spring", stiffness: 160, damping: 18, delay: 0.3 + i * 0.1 }, y: { duration: 3 + i * 0.5, repeat: Infinity, ease: "easeInOut" } }
          }
        >
          <i style={{ color: tool.tone }}><Icon name={tool.icon} /></i>
          <span>{tool.name}</span>
          <motion.em
            className={styles.ping}
            initial={{ scale: 0, opacity: 0 }}
            animate={phase === 0 ? { scale: [0, 1.25, 1], opacity: 1 } : { scale: 0.9, opacity: phase === 1 ? 0.35 : 0 }}
            transition={phase === 0 ? { duration: 0.5, ease: "easeOut", delay: 0.55 + i * 0.32 } : { duration: 0.25 }}
          >
            {tool.ping}
          </motion.em>
          <motion.b initial={false} animate={{ scale: phase >= 1 ? 1 : 0, opacity: phase >= 1 ? 1 : 0, rotate: phase >= 1 ? 0 : -90 }} transition={{ type: "spring", stiffness: 520, damping: 20, delay: 0.1 + i * 0.08 }}>×</motion.b>
        </motion.div>
      ))}
      </motion.div>

      {/* shockwave where the tools collapse */}
      <AnimatePresence>
        {merged && (
          <motion.i
            key={`wave-${index}`}
            className={styles.wave}
            initial={{ scale: 0.2, opacity: 0.55 }}
            animate={{ scale: 2.4, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.1, ease: [0.2, 0.7, 0.3, 1], delay: 0.32 }}
          />
        )}
      </AnimatePresence>

      {/* the single connected view */}
      <motion.div className={styles.layer} style={{ x: panelX, y: panelY, rotateX: panelRX, rotateY: panelRY }}>
      <AnimatePresence>
        {merged && (
          <motion.div
            className={styles.panel}
            initial={{ opacity: 0, scale: 0.6, y: 10, filter: "blur(8px)" }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
            exit={{ opacity: 0, scale: 0.92, filter: "blur(6px)", transition: { duration: 0.25, ease: [0.4, 0, 1, 1] } }}
            transition={{ type: "spring", stiffness: 230, damping: 20, delay: 0.3 }}
          >
            <div className={styles.panelHead}>
              <span className={styles.panelLogo}>DT</span>
              <b>Dr. Tasks</b>
              <small>{labels[index]}</small>
            </div>
            <ol className={styles.steps}>
              <motion.i
                className={styles.stepsRail}
                initial={{ scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ duration: (v.steps.length - 1) * STEP_GAP, ease: "linear", delay: STEP_START + 0.15 }}
              />
              <span className={styles.cometTrack}>
              <motion.i
                className={styles.comet}
                initial={{ top: "0%", opacity: 0 }}
                animate={{ top: ["0%", "100%"], opacity: [0, 1, 1, 0] }}
                transition={{ duration: (v.steps.length - 1) * STEP_GAP + 0.1, ease: "linear", delay: STEP_START + 0.1, opacity: { duration: (v.steps.length - 1) * STEP_GAP + 0.3, times: [0, 0.1, 0.85, 1], delay: STEP_START + 0.1 } }}
              />
              </span>
              {v.steps.map((step, i) => (
                <motion.li
                  key={step}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.45, ease, delay: 0.45 + i * 0.08 }}
                >
                  <motion.u
                    className={styles.ripple}
                    initial={{ scale: 1, opacity: 0 }}
                    animate={{ scale: [1, 2.3], opacity: [0.5, 0] }}
                    transition={{ duration: 0.7, ease: "easeOut", delay: STEP_START + i * STEP_GAP }}
                  />
                  <motion.i
                    initial={{ backgroundColor: "#ffffff", borderColor: "#cfd6df", scale: 1 }}
                    animate={{ backgroundColor: "#1769e0", borderColor: "#1769e0", scale: [1, 1.25, 1] }}
                    transition={{ duration: 0.4, delay: STEP_START + i * STEP_GAP }}
                  >
                    <svg viewBox="0 0 12 12" width="10" height="10"><motion.path d="M2 6.5l2.6 2.6L10 3.6" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.3, delay: STEP_START + 0.1 + i * STEP_GAP }} /></svg>
                  </motion.i>
                  <motion.span
                    initial={{ color: "#8a96a4" }}
                    animate={{ color: "#0a1726" }}
                    transition={{ duration: 0.3, delay: STEP_START + i * STEP_GAP }}
                  >
                    {step}
                  </motion.span>
                </motion.li>
              ))}
            </ol>
            <motion.i
              className={styles.shine}
              initial={{ x: "-130%" }}
              animate={{ x: "330%" }}
              transition={{ duration: 0.9, ease: [0.4, 0, 0.2, 1], delay: doneAt }}
            />
          </motion.div>
        )}
      </AnimatePresence>
      </motion.div>
    </div>
  );
}

export function OperationalEfficiencyStory() {
  const reduce = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const inView = useInView(stageRef, { amount: 0.4 });
  /* index -1 is the opening title slide; 0..3 are the routines */
  const [index, setIndex] = useState(-1);
  const [phase, setPhase] = useState(0);
  const [paused, setPaused] = useState(false);
  const [pageHidden, setPageHidden] = useState(false);

  useEffect(() => {
    const onVis = () => setPageHidden(document.visibilityState === "hidden");
    onVis();
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const playing = inView && !paused && !pageHidden && !reduce;

  // pointer parallax (-0.5..0.5 across the film), springy
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const px = useSpring(rawX, { stiffness: 90, damping: 18, mass: 0.6 });
  const py = useSpring(rawY, { stiffness: 90, damping: 18, mass: 0.6 });
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    rawX.set((e.clientX - r.left) / r.width - 0.5);
    rawY.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onPointerLeave = () => { rawX.set(0); rawY.set(0); };
  const isTitle = index === -1;

  useEffect(() => {
    if (!playing) return;
    const ms = isTitle ? TITLE_MS + 1600 : PHASE_MS[phase];
    const id = window.setTimeout(() => {
      if (isTitle) {
        setIndex(0);
        setPhase(0);
      } else if (phase < 2) {
        setPhase(phase + 1);
      } else {
        const next = index + 1;
        setIndex(next >= operationalEfficiencyStories.length ? -1 : next);
        setPhase(0);
      }
    }, ms);
    return () => window.clearTimeout(id);
  }, [index, phase, playing, isTitle]);

  const story = operationalEfficiencyStories[Math.max(0, index)];
  const goTo = (i: number) => {
    setIndex(i);
    setPhase(0);
  };

  const titleText = TITLE.map((l) => l.text).join(" ");

  return (
    <section id="eficiencia" className={styles.section} data-home-motion="process" data-home-replay="true" aria-labelledby="efficiency-title">
      <div className={styles.inner}>
        <h2 id="efficiency-title" className={reduce ? styles.title : styles.srOnly}>
          {reduce
            ? TITLE.map((line) => <span key={line.text} className={styles.titleLine} data-tone={line.tone}>{line.text} </span>)
            : titleText}
        </h2>

        {reduce ? (
          <ol className={styles.staticList}>
            {operationalEfficiencyStories.map((s, i) => (
              <li key={s.before}>
                <small>{labels[i]}</small>
                <s>{s.before}</s>
                <strong>{s.drTasks}</strong>
              </li>
            ))}
          </ol>
        ) : (
          <div ref={stageRef} className={styles.film} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
            <AnimatePresence mode="wait">
              {isTitle ? (
                /* slide 1: the headline itself */
                <motion.div
                  key="title"
                  className={styles.titleSlide}
                  exit={{ opacity: 0, y: -24, filter: "blur(6px)", transition: { duration: 0.5, ease } }}
                >
                  <AnimatedTitle run={inView} />
                </motion.div>
              ) : (
                /* slides 2..5: one routine each */
                <motion.div
                  key="routines"
                  className={styles.stage}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -16, transition: { duration: 0.4 } }}
                  transition={{ duration: 0.6, ease }}
                >
                  <div className={styles.copy}>
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={index}
                        className={styles.slide}
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12, transition: { duration: 0.3 } }}
                        transition={{ duration: 0.5, ease }}
                      >
                        <span className={styles.label}>{labels[index]}</span>
                        <div className={styles.lines}>
                          <p className={styles.before} data-struck={phase >= 1 ? "true" : undefined} data-faded={phase === 2 ? "true" : undefined}>
                            <span>{story.before}</span>
                          </p>
                          <AnimatePresence>
                            {phase === 2 && (
                              <motion.p className={styles.after} exit={{ opacity: 0 }}>
                                {story.drTasks.split(" ").map((word, i) => (
                                  <Fragment key={i}>
                                    <span className={styles.word}>
                                      <motion.span
                                        className={/^[+→/]$/.test(word) ? styles.sep : undefined}
                                        initial={{ y: "105%", opacity: 0 }}
                                        animate={{ y: "0%", opacity: 1 }}
                                        transition={{ duration: 0.6, ease, delay: 0.1 + i * 0.05 }}
                                      >
                                        {word}
                                      </motion.span>
                                    </span>{" "}
                                  </Fragment>
                                ))}
                              </motion.p>
                            )}
                          </AnimatePresence>
                        </div>
                        <AnimatePresence>
                          {phase === 2 && (
                            <motion.span
                              className={styles.result}
                              initial={{ opacity: 0, scale: 0.7, y: 8 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0 }}
                              transition={{ type: "spring", stiffness: 420, damping: 18, delay: 0.55 }}
                            >
                              {story.result}
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                  <Visual index={index} phase={phase} px={px} py={py} />
                </motion.div>
              )}
            </AnimatePresence>

            <div className={styles.controls}>
              <div className={styles.dots} role="group" aria-label="Cenas da animação">
                {[-1, 0, 1, 2, 3].map((i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => goTo(i)}
                    aria-label={i === -1 ? "Abertura" : labels[i]}
                    aria-current={i === index ? "step" : undefined}
                    data-on={i === index ? "true" : undefined}
                  >
                    {i === index && (
                      <b
                        key={`${index}-${i}`}
                        className={styles.dotFill}
                        style={{
                          animationDuration: `${i === -1 ? TITLE_MS + 1600 : PHASE_MS.reduce((a, b) => a + b, 0)}ms`,
                          animationPlayState: playing ? "running" : "paused",
                        }}
                      />
                    )}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className={styles.playToggle}
                onClick={() => setPaused((v) => !v)}
                aria-label={paused ? "Reproduzir animação" : "Pausar animação"}
                aria-pressed={paused}
              >
                <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true">
                  {paused ? <path d="M8 5v14l11-7z" /> : <path d="M7 5h4v14H7zM13 5h4v14h-4z" />}
                </svg>
              </button>
            </div>

            <p className={styles.srOnly} aria-live="polite">
              {!isTitle && phase === 2 ? `${labels[index]}: antes, ${story.before}. Com o Dr. Tasks, ${story.drTasks}.` : ""}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
