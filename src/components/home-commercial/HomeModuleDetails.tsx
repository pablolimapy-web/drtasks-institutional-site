"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { homeCommercialModules } from "@/lib/homeCommercialNarrative";
import { homeModuleDetails } from "@/lib/homeModuleDetails";
import styles from "./HomeModuleDetails.module.css";
import { FluxosStoryDemo } from "./demos/FluxosStoryDemo";
import { TasksBoardDemo } from "./demos/TasksBoardDemo";

/* Modules that already have their own live demonstration in place of the feature list.
   Eva's chat (EvaModuleStage) shows these same demos. */
export const DEMOS: Partial<Record<string, () => React.JSX.Element>> = {
  fluxos: FluxosStoryDemo,
  projects: TasksBoardDemo,
};

const ease = [0.16, 1, 0.3, 1] as const;

/**
 * "Módulo a módulo": one short, precise section per module. The cards in
 * HomeModulesOverview jump here (#modulo-*); each section then leads to the
 * module's own page.
 */
export function HomeModuleDetails() {
  const reduce = useReducedMotion();
  const rise = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 22, filter: "blur(6px)" },
          whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
          viewport: { once: true, amount: 0.35 },
          transition: { duration: 0.8, ease, delay },
        };

  return (
    <div className={styles.wrap} aria-label="Módulos em detalhe">
      {homeCommercialModules.map((module) => {
        const detail = homeModuleDetails[module.id];
        const Demo = DEMOS[module.id];
        return (
          <section
            key={module.id}
            id={module.anchor}
            className={styles.module}
            data-module={module.id}
            aria-labelledby={`${module.anchor}-title`}
          >
            <div className={styles.inner}>
              <motion.div className={styles.lead} data-demo={Demo ? "true" : undefined} {...rise(0)}>
                <h2 id={`${module.anchor}-title`}>{module.label}</h2>
                <p className={styles.what}>{detail.what}</p>
                <div className={styles.actions}>
                  <Link className={styles.cta} href={module.href}>
                    <span>Conhecer {module.label}</span>
                    <svg viewBox="0 0 18 18" fill="none" aria-hidden="true"><path d="M5 13 13 5M7 5h6v6" /></svg>
                  </Link>
                  <a className={styles.back} href="#modulos">Ver todos os módulos</a>
                </div>
              </motion.div>

              {Demo ? (
                <motion.div className={styles.body} {...rise(0.1)}>
                  <Demo />
                </motion.div>
              ) : (
              <div className={styles.body}>
                <motion.p className={styles.label} {...rise(0.08)}>O que você faz no módulo</motion.p>
                <ul className={styles.features}>
                  {detail.features.map((feature, index) => (
                    <motion.li key={feature.title} {...rise(0.12 + index * 0.07)}>
                      <strong>{feature.title}</strong>
                      <span>{feature.text}</span>
                    </motion.li>
                  ))}
                </ul>
              </div>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
