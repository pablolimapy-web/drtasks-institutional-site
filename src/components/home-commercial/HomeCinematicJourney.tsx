"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { primaryCta } from "@/lib/commercial";
import { getCinematicMorph } from "@/lib/cinematicMorph";
import { getCinematicProgress, getCinematicStep } from "@/lib/cinematicScroll";
import styles from "./HomeCinematicJourney.module.css";

type StageKey = "os" | "etapa" | "aprovacao" | "pagamento" | "banco";

const stages = [
  { key: "os", name: "OS", label: "Tudo começa com uma OS.", description: "Uma origem, uma responsabilidade e o trabalho que precisa acontecer.", event: "ORIGEM REGISTRADA", detail: "OS-128 · Adequação de instalações" },
  { key: "etapa", name: "Etapa", label: "A execução avança. O contexto permanece.", description: "Cada mudança de etapa deixa um registro e mantém a operação conectada.", event: "ETAPA ATUALIZADA", detail: "Execução · histórico da OS-128" },
  { key: "aprovacao", name: "Aprovação", label: "Cada decisão tem um responsável.", description: "O pedido chega à alçada correta e a decisão humana fica registrada.", event: "DECISÃO REGISTRADA", detail: "Solicitação #S-042 · alçada N1" },
  { key: "pagamento", name: "Pagamento", label: "O compromisso financeiro tem origem.", description: "O pagamento segue vinculado à solicitação e à OS que o motivou.", event: "PAGAMENTO VINCULADO", detail: "#S-042 · exemplo ilustrativo" },
  { key: "banco", name: "Banco", label: "A conciliação completa a trilha.", description: "A movimentação bancária encontra seu pagamento, sem apagar o histórico.", event: "CONCILIAÇÃO REGISTRADA", detail: "Extrato → pagamento → OS-128" },
] as const;

function StageIcon({ icon }: { icon: StageKey }) {
  const base = { viewBox: "0 0 128 128", fill: "none", stroke: "currentColor", strokeWidth: 2.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
  switch (icon) {
    case "os":
      return <svg {...base}><rect x="36" y="28" width="56" height="77" rx="9" /><path d="M52 29v-8h24v8M49 53h31M49 66h31M49 79h17" /><rect x="54" y="19" width="20" height="15" rx="5" /><circle cx="88" cy="94" r="16" fill="#151d2b" stroke="#9dbaff" /><path d="m81 94 5 5 10-11" stroke="#dceaff" /></svg>;
    case "etapa":
      return <svg {...base}><rect x="15" y="44" width="28" height="28" rx="8" /><rect x="49" y="16" width="30" height="28" rx="8" /><rect x="85" y="44" width="28" height="28" rx="8" /><rect x="49" y="84" width="30" height="28" rx="8" /><path d="M43 58h10V44M79 30h12v14M99 72v26H79M49 98H29V72" /><path d="m55 30 6 6 12-12M94 57h10M63 93v10" stroke="#9dbaff" /></svg>;
    case "aprovacao":
      return <svg {...base}><path d="M64 13 99 27v31c0 27-17 42-35 56C46 100 29 85 29 58V27L64 13Z" /><circle cx="64" cy="45" r="11" /><path d="M45 79c3-12 11-17 19-17s16 5 19 17" /><path d="m48 88 10 10 23-24" stroke="#9dbaff" strokeWidth="3.4" /></svg>;
    case "pagamento":
      return <svg {...base}><rect x="20" y="33" width="88" height="65" rx="12" /><path d="M20 51h88M34 70h24M34 80h12" /><circle cx="85" cy="79" r="13" stroke="#9dbaff" /><path d="M80 79h10M85 74v10" stroke="#9dbaff" /><path d="M47 21h34M76 15l6 6-6 6" /></svg>;
    case "banco":
      return <svg {...base}><path d="M17 44 64 17l47 27H17ZM24 103h80M19 112h90M30 52v43M49 52v43M79 52v43M98 52v43" /><rect x="53" y="63" width="22" height="26" rx="7" fill="#151d2b" stroke="#9dbaff" /><path d="m57 76 5 5 9-11" stroke="#dceaff" /></svg>;
  }
}

export function HomeCinematicJourney() {
  const rootRef = useRef<HTMLElement>(null);
  const animationRef = useRef<number | null>(null);
  const [stage, setStage] = useState(-1);
  const [reducedMotion, setReducedMotion] = useState(false);
  const currentStage = stage >= 0 && stage < 5 ? stages[stage] : stages[0];
  const closing = stage === 5;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const symbols = Array.from(root.querySelectorAll<HTMLElement>("[data-morph-symbol]"));
    let stopped = false;

    const update = () => {
      animationRef.current = null;
      if (stopped || preference.matches) return;
      const bounds = root.getBoundingClientRect();
      const progress = getCinematicProgress(bounds.top, bounds.height, window.innerHeight);
      const frame = getCinematicMorph(progress);
      root.style.setProperty("--cinematic-progress", progress.toFixed(4));
      root.style.setProperty("--hero-opacity", frame.heroOpacity.toFixed(4));
      root.style.setProperty("--product-opacity", frame.productOpacity.toFixed(4));
      root.style.setProperty("--graphic-opacity", frame.graphicOpacity.toFixed(4));
      root.style.setProperty("--closing-opacity", frame.closingOpacity.toFixed(4));
      root.style.setProperty("--rail-progress", `${(frame.railProgress * 100).toFixed(3)}%`);
      symbols.forEach((symbol, index) => {
        const weight = frame.weights[index];
        symbol.style.opacity = weight.toFixed(4);
        symbol.style.transform = `translate3d(-50%, calc(-50% + ${((1 - weight) * 27).toFixed(2)}px), 0) scale(${(0.77 + weight * 0.23).toFixed(4)})`;
      });
      const next = frame.closing ? 5 : getCinematicStep(progress);
      setStage((current) => current === next ? current : next);
    };

    const onScroll = () => {
      if (animationRef.current !== null || preference.matches) return;
      animationRef.current = requestAnimationFrame(update);
    };

    const onPreferenceChange = () => {
      setReducedMotion(preference.matches);
      if (preference.matches) {
        if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
        root.style.setProperty("--cinematic-progress", "0");
        root.style.setProperty("--hero-opacity", "1");
        root.style.setProperty("--product-opacity", "1");
        root.style.setProperty("--graphic-opacity", "0");
        root.style.setProperty("--closing-opacity", "0");
        setStage(-1);
      } else {
        onScroll();
      }
    };

    onPreferenceChange();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    preference.addEventListener("change", onPreferenceChange);
    return () => {
      stopped = true;
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      preference.removeEventListener("change", onPreferenceChange);
      if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
    };
  }, []);

  const jumpTo = (index: number) => {
    const root = rootRef.current;
    if (!root) return;
    if (reducedMotion) {
      document.getElementById("dr-cinematic-summary")?.scrollIntoView({ behavior: "auto", block: "center" });
      return;
    }
    const top = window.scrollY + root.getBoundingClientRect().top;
    const scrollable = Math.max(0, root.offsetHeight - window.innerHeight);
    const fraction = 0.18 + ((index + 0.5) / stages.length) * 0.82;
    window.scrollTo({ top: top + scrollable * fraction, behavior: "smooth" });
  };

  return (
    <section ref={rootRef} id="inicio" className={styles.root} aria-label="Conheça o DR.TASKS pela jornada de uma OS" data-phase={stage} data-reduced={reducedMotion ? "true" : "false"}>
      <div className={styles.sticky}>
        <div className={styles.ambient} aria-hidden="true" />

        <div className={styles.heroCopy}>
          <h1>Toda a sua operação.<br /><span>Uma única direção.</span></h1>
          <p>Da ordem de serviço à aprovação, do pagamento à conciliação bancária. Tudo conectado, com histórico e responsabilidade em cada etapa.</p>
          <div className={styles.actions}>
            <Link className={styles.mainCta} href={primaryCta.href} data-eva-trigger="hero">Conhecer o DR.TASKS <span aria-hidden="true">↗</span></Link>
            <Link className={styles.altCta} href="#modulos">Explorar o produto <span aria-hidden="true">›</span></Link>
          </div>
        </div>

        <div className={styles.productDock} aria-hidden="true">
          <div className={styles.productFrame}>
            <div className={styles.chrome}><span className={styles.windowDots}><i /><i /><i /></span><span className={styles.chromeAddress}>DR.TASKS <span>/</span> Visão geral</span></div>
            <div className={styles.productImage}>
              <Image src="/hero/drtasks-home-hero-reference.png" alt="" fill priority sizes="(max-width: 800px) 150vw, 1500px" quality={82} />
            </div>
          </div>
        </div>

        <div className={styles.motionWorld} aria-hidden={stage === -1 || closing}>
          <div className={styles.motionHeader}>
            <div className={styles.storyEyebrow}><span>UMA OPERAÇÃO, DO INÍCIO AO FIM</span><span>OS-128 · EXEMPLO ILUSTRATIVO</span></div>
            <h2 key={closing ? "end" : currentStage.key}>{closing ? "Tudo conectado. Nada perdido." : currentStage.label}</h2>
            <p>{closing ? "Do início da execução até o banco, a mesma operação mantém seu contexto." : currentStage.description}</p>
          </div>

          <div className={styles.symbolCanvas}>
            <div className={styles.orbitOuter} aria-hidden="true" />
            <div className={styles.orbitInner} aria-hidden="true" />
            <button type="button" className={styles.symbolInteraction} onClick={() => jumpTo(stage < 0 || stage > 3 ? 0 : stage + 1)} aria-label={`Avançar a animação para ${stage < 0 || stage > 3 ? "OS" : stages[stage+1].name}`} tabIndex={stage < 0 || closing ? -1 : 0}>
              {stages.map((item) => (
                <span key={item.key} className={styles.symbol} data-morph-symbol="" aria-hidden="true">
                  <StageIcon icon={item.key} />
                </span>
              ))}
              <span className={styles.symbolHalo} aria-hidden="true" />
            </button>
            <div className={`${styles.contextChip} ${styles.contextLeft}`}><span>IDENTIFICADOR</span><strong>OS-128</strong></div>
            <div className={`${styles.contextChip} ${styles.contextRight}`}><span>CONTEXTO</span><strong>Preservado em todas as etapas</strong></div>
          </div>

          <div className={styles.eventCard}>
            <span className={styles.eventIndicator} aria-hidden="true" />
            <span className={styles.eventCopy}><small>{closing ? "TRILHA COMPLETA" : currentStage.event}</small><strong>{closing ? "OS → Etapa → Aprovação → Pagamento → Banco" : currentStage.detail}</strong></span>
            <span className={styles.eventVerified} aria-hidden="true">↗</span>
          </div>
        </div>

        <div className={styles.closingCopy} aria-hidden={!closing}>
          <span>DR.TASKS / UMA OPERAÇÃO CONECTADA</span>
          <h2>Tudo conectado. Nada perdido.</h2>
          <p>Uma mesma OS, uma linha de decisões e o histórico de ponta a ponta.</p>
        </div>

        <div className={styles.storyProgress} aria-hidden={stage === -1 || closing}>
          <div className={styles.scrollPrompt} aria-hidden="true">ROLE PARA EXPLORAR <span>↓</span></div>
          <nav className={styles.stageNavigation} aria-label="Etapas da jornada de uma ordem de serviço">
            <span className={styles.progressBack} aria-hidden="true" />
            <span className={styles.progressFill} aria-hidden="true" />
            {stages.map((item, index) => (
              <button key={item.key} type="button" tabIndex={stage === -1 || closing ? -1 : 0} onClick={() => jumpTo(index)} className={`${styles.stepButton} ${stage === index || closing && index === 4 ? styles.stepCurrent : ""} ${stage > index ? styles.stepPast : ""}`} aria-current={stage === index ? "step" : undefined} aria-label={`Ir para ${item.name}`}>
                <span className={styles.stepDot} /><span>{item.name}</span>
              </button>
            ))}
          </nav>
          <span className={styles.stepCount}>{stage < 0 ? "INTRO" : closing ? "FIM" : `${String(stage + 1).padStart(2, "0")} / 05`}</span>
        </div>
      </div>

      <div id="dr-cinematic-summary" className={styles.reducedSummary}>
        <h2>Da origem ao banco. Sem perder o contexto.</h2>
        <ol>{stages.map((item) => <li key={item.key}><strong>{item.name}</strong><span>{item.description}</span></li>)}</ol>
        <p>Dados ilustrativos de uma jornada representativa do DR.TASKS. Aprovação e conciliação são ações humanas registradas.</p>
      </div>
      <p className={styles.srOnly}>Role para acompanhar a jornada ilustrativa da OS-128. Os botões permitem navegar também pelo teclado.</p>
    </section>
  );
}
