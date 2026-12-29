"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { DEMOS } from "../home-commercial/HomeModuleDetails";
import { ProductPreview as SystemScreen } from "../home-commercial/ProductHero";
import { TimeModuleDemo } from "../product-showcase/TimeModuleDemo";
import { homeCommercialModules, type HomeCommercialModuleId } from "@/lib/homeCommercialNarrative";
import { homeModuleDetails } from "@/lib/homeModuleDetails";
import styles from "./EvaCallWidget.module.css";

// First choice: the real system screens from the home banner (ProductHero).
const SYSTEM_SCREENS: Partial<Record<HomeCommercialModuleId, "fluxos" | "financeiro" | "solicitacoes" | "chat">> = {
  fluxos: "fluxos",
  finance: "financeiro",
  requests: "solicitacoes",
  chat: "chat",
};

// Older animated demos, used only while a module has no newer preview.
const LEGACY_DEMOS: Partial<Record<HomeCommercialModuleId, (props: { reducedMotion: boolean }) => React.JSX.Element>> = {
  "team-time": ({ reducedMotion }) => <TimeModuleDemo paused={false} reducedMotion={reducedMotion} loop />,
};

// Banner screens and home demos are fluid (laid out for the ~760px home column, natural height);
// legacy demos fill a fixed desktop frame. Both render at that size and scale to fit.
const HOME_DEMO_WIDTH = 760;
// ProductPreview lays the banner window out at 1120px wide.
const SYSTEM_SCREEN_WIDTH = 1120;
const LEGACY_SIZE = { width: 920, height: 620 };
const MAX_SCALE = 1.15;

function ScaledCanvas({ width, height, children }: { width: number; height?: number; children: React.ReactNode }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);

  useEffect(() => {
    const viewport = viewportRef.current;
    const canvas = canvasRef.current;
    if (!viewport || !canvas) return;
    const fit = () => {
      const box = viewport.getBoundingClientRect();
      // offsetHeight ignores the transform, so it is the demo's own height.
      const contentHeight = height ?? canvas.offsetHeight;
      if (!contentHeight) return;
      setScale(Math.min(box.width / width, box.height / contentHeight, MAX_SCALE));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(viewport);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [width, height]);

  return (
    <div ref={viewportRef} className={styles.demoViewport}>
      <div
        ref={canvasRef}
        className={styles.demoCanvas}
        style={{ width, height, transform: `translate(-50%, -50%) scale(${scale})`, opacity: scale ? 1 : 0 }}
      >
        {children}
      </div>
    </div>
  );
}

export function EvaModuleStage({
  moduleId,
  onSelect,
  onClose,
}: {
  moduleId: HomeCommercialModuleId;
  onSelect: (id: HomeCommercialModuleId) => void;
  onClose: () => void;
}) {
  const reducedMotion = Boolean(useReducedMotion());
  const module = homeCommercialModules.find((item) => item.id === moduleId) ?? homeCommercialModules[0];
  const detail = homeModuleDetails[module.id];
  const screen = SYSTEM_SCREENS[module.id];
  const HomeDemo = DEMOS[module.id];
  const LegacyDemo = LEGACY_DEMOS[module.id];

  return (
    <section className={styles.demoStage} aria-label={module.storyAriaLabel}>
      <header className={styles.demoHead}>
        <div className={styles.demoTitle}>
          <span>Demonstração · {module.label}</span>
          <strong>{module.painHeadline}</strong>
        </div>
        <button type="button" className={styles.panelClose} onClick={onClose} aria-label="Fechar demonstração" title="Fechar demonstração">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </header>

      <nav className={styles.demoTabs} aria-label="Módulos do DR TASKS">
        {homeCommercialModules.map((item) => (
          <button
            key={item.id}
            type="button"
            className={item.id === module.id ? styles.demoTabActive : undefined}
            aria-pressed={item.id === module.id}
            onClick={() => onSelect(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {screen ? (
        <ScaledCanvas key={module.id} width={SYSTEM_SCREEN_WIDTH}><SystemScreen only={screen} /></ScaledCanvas>
      ) : HomeDemo ? (
        <ScaledCanvas key={module.id} width={HOME_DEMO_WIDTH}><HomeDemo /></ScaledCanvas>
      ) : LegacyDemo ? (
        <ScaledCanvas key={module.id} {...LEGACY_SIZE}><LegacyDemo reducedMotion={reducedMotion} /></ScaledCanvas>
      ) : (
        <ul key={module.id} className={styles.demoFeatures}>
          {detail.features.map((feature) => (
            <li key={feature.title}>
              <strong>{feature.title}</strong>
              <span>{feature.text}</span>
            </li>
          ))}
        </ul>
      )}

      <footer className={styles.demoFoot}>
        <p>{detail.what}</p>
        <a href={module.href}>{module.ctaLabel} →</a>
      </footer>
    </section>
  );
}
