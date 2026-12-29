"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { homeCommercialModules } from "@/lib/homeCommercialNarrative";
import styles from "./HomeModulesOverview.module.css";

type ModuleId = (typeof homeCommercialModules)[number]["id"];

export const moduleIcons: Record<ModuleId, ReactNode> = {
  fluxos: (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path pathLength="1" d="M6 8h8m4 0h8M10 8v16m12-16v6m0 4v6M10 14h12" />
      <circle pathLength="1" cx="10" cy="8" r="2.5" /><circle pathLength="1" cx="22" cy="16" r="2.5" /><circle pathLength="1" cx="10" cy="24" r="2.5" />
    </svg>
  ),
  projects: (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect pathLength="1" x="5" y="6" width="8" height="7" rx="2" /><rect pathLength="1" x="19" y="19" width="8" height="7" rx="2" />
      <path pathLength="1" d="M13 9.5h4a5 5 0 0 1 5 5V19M10 13v5a5 5 0 0 0 5 5h4" />
    </svg>
  ),
  finance: (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path pathLength="1" d="M6 24V13m7 11V8m7 16v-7m6 7H4" />
      <path pathLength="1" d="m6 12 7-5 7 8 6-5" /><circle pathLength="1" cx="26" cy="10" r="2" />
    </svg>
  ),
  quotes: (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path pathLength="1" d="M6 8h8v8H6zM18 16h8v8h-8z" /><path pathLength="1" d="M14 12h5a4 4 0 0 1 4 4M18 20h-5a4 4 0 0 1-4-4" />
      <path pathLength="1" d="m20.5 8 2 2 4-4" />
    </svg>
  ),
  requests: (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path pathLength="1" d="M9 5h10l5 5v17H9z" /><path pathLength="1" d="M19 5v6h5M13 17h7M13 21h5" />
      <circle pathLength="1" cx="9" cy="9" r="3" />
    </svg>
  ),
  chat: (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path pathLength="1" d="M6 7h20v14H14l-6 5v-5H6z" /><path pathLength="1" d="M11 13h10M11 17h7" />
    </svg>
  ),
  "team-time": (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <circle pathLength="1" cx="11" cy="10" r="4" /><path pathLength="1" d="M4 25v-2a7 7 0 0 1 14 0v2" />
      <circle pathLength="1" cx="23" cy="18" r="6" /><path pathLength="1" d="M23 15v3l2 2" />
    </svg>
  ),
  resources: (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <path pathLength="1" d="M5 10h9l3 3h10v13H5z" /><path pathLength="1" d="M8 10V6h8l3 4" />
      <path pathLength="1" d="m18 19 2-2 3 3 2-2 2 2" /><circle pathLength="1" cx="12" cy="17" r="2" />
    </svg>
  ),
};

/* Same word-rise motion as the "Não pedimos que você acredite" title:
 * the first sentence rises in, holds, leaves, and the second takes its place. */
const TITLE_LINES = [
  "Sua empresa não funciona em departamentos isolados.",
  "Sua gestão também não deveria.",
] as const;
const ease = [0.16, 1, 0.3, 1] as const;
const WORD_STAGGER = 0.06;
const HOLD_MS = 1800;
/* how long the last line stays before the cycle starts over */
const RESTART_MS = 5000;

function RisingLine({ text }: { text: string }) {
  return (
    <>
      {text.split(" ").map((word, i) => (
        <Fragment key={i}>
          <span className={styles.word}>
            <motion.span
              initial={{ y: "110%", opacity: 0, filter: "blur(6px)" }}
              animate={{ y: "0%", opacity: 1, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
              transition={{ duration: 0.75, ease, delay: i * WORD_STAGGER }}
            >
              {word}
            </motion.span>
          </span>{" "}
        </Fragment>
      ))}
    </>
  );
}

function ModulesTitle({ run }: { run: boolean }) {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);

  // Loops for as long as the page is open: each line rises in, holds, and
  // hands over to the other.
  useEffect(() => {
    if (!run || reduce) return;
    const words = TITLE_LINES[step].split(" ").length;
    const id = window.setTimeout(
      () => setStep((s) => (s + 1) % TITLE_LINES.length),
      words * WORD_STAGGER * 1000 + 750 + (step === TITLE_LINES.length - 1 ? RESTART_MS : HOLD_MS),
    );
    return () => window.clearTimeout(id);
  }, [run, reduce, step]);

  if (reduce) {
    return (
      <h2 id="home-modules-title">
        {TITLE_LINES[0]}<br /> {TITLE_LINES[1]}
      </h2>
    );
  }

  return (
    <h2 id="home-modules-title" className={styles.titleSwap}>
      <span className={styles.srOnly}>{TITLE_LINES.join(" ")}</span>
      <span className={styles.titleGhost} aria-hidden="true">{TITLE_LINES[0]}</span>
      <span className={styles.titleLive} aria-hidden="true">
        <AnimatePresence mode="wait">
          {run && (
            <motion.span
              key={step}
              className={styles.titleLine}
              exit={{ opacity: 0, y: -24, filter: "blur(6px)", transition: { duration: 0.5, ease } }}
            >
              <RisingLine text={TITLE_LINES[step]} />
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </h2>
  );
}

export function HomeModulesOverview() {
  const sectionRef = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="modulos"
      className={styles.section}
      data-visible={visible ? "true" : "false"}
      aria-labelledby="home-modules-title"
    >
      <div className={styles.gridGlow} aria-hidden="true" />
      <div className={styles.inner}>
        <div className={styles.heading}>
          <ModulesTitle run={visible} />
          <motion.p
            initial={false}
            animate={visible ? { opacity: 1, y: 0, filter: "blur(0px)" } : { opacity: 0, y: 18, filter: "blur(6px)" }}
            transition={{ duration: 0.9, ease, delay: visible ? 0.55 : 0 }}
          >
            Conheça os recursos que aproximam o escritório, o canteiro de obras e a administração do negócio.
          </motion.p>
        </div>

        <nav className={styles.list} aria-label="Módulos do Dr. Tasks">
          {homeCommercialModules.map((module) => (
            <Link className={styles.item} href={`#${module.anchor}`} key={module.id} data-module={module.id}>
              <span className={styles.topline}>
                <span className={styles.index}>{module.index}</span>
                <span className={styles.icon}>{moduleIcons[module.id]}</span>
              </span>
              <strong>{module.label}</strong>
              <small>{module.painHeadline}</small>
              <span className={styles.cta}>{module.ctaLabel}</span>
              <span className={styles.rail} aria-hidden="true"><i /></span>
              <span className={styles.arrow} aria-hidden="true">↘</span>
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}
