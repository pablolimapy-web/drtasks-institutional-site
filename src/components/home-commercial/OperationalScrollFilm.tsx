"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { primaryCta } from "@/lib/commercial";
import { getCinematicProgress } from "@/lib/cinematicScroll";
import { filmEase, getFilmGridTileFrame, getFilmStationFrame, getOperationalFilmFrame } from "@/lib/operationalFilm";
import { OperationalIllustration } from "./OperationalIllustrations";
import styles from "./OperationalScrollFilm.module.css";

type Glyph = "document" | "layers" | "person" | "receipt" | "bank" | "check" | "link" | "arrow" | "clock" | "chart";


const stations = [
  { name: "Ordem de serviço", tag: "01 / ORIGEM", title: "Uma operação nasce com contexto.", detail: "OS, obra, responsável e próxima ação entram juntos no fluxo.", glyph: "document" as const },
  { name: "Etapa", tag: "02 / EXECUÇÃO", title: "O trabalho avança. O histórico acompanha.", detail: "Cada evolução mantém o vínculo com a mesma ordem de serviço.", glyph: "layers" as const },
  { name: "Aprovação", tag: "03 / DECISÃO HUMANA", title: "Decidir também deixa um registro.", detail: "A solicitação chega à alçada correta e registra quem aprovou.", glyph: "person" as const },
  { name: "Pagamento", tag: "04 / FINANCEIRO", title: "O dinheiro não perde sua origem.", detail: "A obrigação nasce vinculada à solicitação e à OS correspondente.", glyph: "receipt" as const },
  { name: "Banco", tag: "05 / CONCILIAÇÃO", title: "O banco fecha o caminho. Não a história.", detail: "A saída do extrato é conciliada ao pagamento, por ação de um responsável.", glyph: "bank" as const },
] as const;

const tiles = [
  { label: "Visão geral", meta: "CONTROLE", image: "/hero/drtasks-home-hero-reference.png", kind: "screen" },
  { label: "Uma OS", meta: "ORIGEM", kind: "os" },
  { label: "FluxOS", meta: "ESTÁGIOS", image: "/product/stages.png", kind: "screen" },
  { label: "Solicitação", meta: "ALÇADA N1", kind: "approval" },
  { label: "Projetos", meta: "EXECUÇÃO", image: "/product/overview.png", kind: "screen" },
  { label: "Etapas", meta: "RASTREABILIDADE", kind: "steps" },
  { label: "Equipe", meta: "RESPONSÁVEIS", image: "/product/tasks.png", kind: "screen" },
  { label: "Pagamento", meta: "FINANCEIRO", kind: "payment" },
  { label: "Vínculo bancário", meta: "CONCILIAÇÃO", kind: "bank" },
  { label: "Histórico", meta: "TODAS AS DECISÕES", kind: "history" },
  { label: "Controle", meta: "EM TEMPO REAL", image: "/product/control.png", kind: "screen" },
  { label: "Uma operação", meta: "CONTEXTO INTACTO", kind: "connected" },
] as const;

function FilmGlyph({ kind, size = 24 }: { kind: Glyph; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 32 32", fill: "none", stroke: "currentColor", strokeWidth: 1.55, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
  switch (kind) {
    case "document": return <svg {...common}><rect x="8" y="4" width="16" height="24" rx="3"/><path d="M12 12h8M12 16h8M12 20h5M13 4V2h6v2"/></svg>;
    case "layers": return <svg {...common}><path d="M16 4 29 12 16 20 3 12 16 4ZM4 17l12 8 12-8M4 22l12 8 12-8"/></svg>;
    case "person": return <svg {...common}><path d="M16 2 27 7v9c0 7-5 11-11 14C10 27 5 23 5 16V7L16 2Z"/><circle cx="16" cy="12" r="3.5"/><path d="M10.5 21c1-3 3-4 5.5-4s4.5 1 5.5 4"/></svg>;
    case "receipt": return <svg {...common}><path d="M7 3h18v26l-4-2-5 2-5-2-4 2V3ZM11 10h10M11 15h10M11 20h5"/></svg>;
    case "bank": return <svg {...common}><path d="m3 12 13-8 13 8H3ZM5 27h22M3 30h26M8 14v11M13 14v11M19 14v11M24 14v11"/></svg>;
    case "check": return <svg {...common}><circle cx="16" cy="16" r="12"/><path d="m9 16 5 5 9-10"/></svg>;
    case "link": return <svg {...common}><path d="M13 11 10 8a5 5 0 0 0-7 7l5 5a5 5 0 0 0 7 0l3-3M19 21l3 3a5 5 0 0 0 7-7l-5-5a5 5 0 0 0-7 0l-3 3"/><path d="m11 21 10-10"/></svg>;
    case "arrow": return <svg {...common}><path d="M5 16h22M18 7l9 9-9 9"/></svg>;
    case "clock": return <svg {...common}><circle cx="16" cy="16" r="12"/><path d="M16 8v8l6 3"/></svg>;
    case "chart": return <svg {...common}><path d="M4 27V7M4 27h24M9 21l6-6 5 3 7-11"/></svg>;
  }
}

function TileContent({ tile }: { tile: (typeof tiles)[number] }) {
  if (tile.kind === "screen" && "image" in tile) return <div className={styles.tileScreen}><Image src={tile.image} alt="" fill sizes="(max-width: 700px) 46vw, 400px" loading="lazy" quality={70}/></div>;
  if (tile.kind === "os") return <div className={styles.tileFeature}><FilmGlyph kind="document" size={30}/><span className={styles.tileFigure}>OS-128</span><small>Adequação de instalações</small></div>;
  if (tile.kind === "approval") return <div className={styles.tileFeature}><FilmGlyph kind="person" size={30}/><span className={styles.tileFigure}>Aprovada</span><small>Decisão humana registrada</small></div>;
  if (tile.kind === "steps") return <div className={styles.tileFeature}><FilmGlyph kind="layers" size={30}/><div className={styles.tileBars}><i/><i/><i/></div><small>Histórico por etapa</small></div>;
  if (tile.kind === "payment") return <div className={styles.tileFeature}><FilmGlyph kind="receipt" size={30}/><span className={styles.tileFigure}>R$ 2.480</span><small>Vínculo preservado</small></div>;
  if (tile.kind === "bank") return <div className={styles.tileFeature}><FilmGlyph kind="bank" size={30}/><span className={styles.tileFigure}>Conciliado</span><small>Extrato ↔ pagamento</small></div>;
  if (tile.kind === "history") return <div className={styles.tileFeature}><FilmGlyph kind="clock" size={30}/><span className={styles.tileFigure}>5 etapas</span><small>Uma única origem</small></div>;
  return <div className={styles.tileFeature}><FilmGlyph kind="link" size={32}/><span className={styles.tileFigure}>OS → Banco</span><small>Nada perde o contexto</small></div>;
}

export function OperationalScrollFilm() {
  const rootRef = useRef<HTMLElement>(null);
  const rafRef = useRef<number | null>(null);
  const [chapter, setChapter] = useState(0);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const opening = root.querySelector<HTMLElement>("[data-film-opening]");
    const cue = root.querySelector<HTMLElement>("[data-film-cue]");
    const route = root.querySelector<HTMLElement>("[data-film-route]");
    const journey = root.querySelector<HTMLElement>("[data-film-journey]");
    const grid = root.querySelector<HTMLElement>("[data-film-grid]");
    const gridPlane = root.querySelector<HTMLElement>("[data-film-grid-plane]");
    const statement = root.querySelector<HTMLElement>("[data-film-statement]");
    const finale = root.querySelector<HTMLElement>("[data-film-finale]");
    const stationsList = Array.from(root.querySelectorAll<HTMLElement>("[data-film-station]"));
    const tileList = Array.from(root.querySelectorAll<HTMLElement>("[data-film-tile]"));
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let stopped = false;
    let stationGap = 700;
    let narrow = false;
    let viewportHeight = 800;
    let lastChapter = -1;
    let lastProgress = -1;

    const setLive = (name: "sceneLive" | "gridLive" | "endLive", state: boolean) => {
      const value = state ? "true" : "false";
      if (root.dataset[name] !== value) root.dataset[name] = value;
    };

    const measure = () => {
      viewportHeight = window.innerHeight;
      narrow = window.innerWidth <= 620;
      stationGap = narrow
        ? Math.max(660, Math.min(940, viewportHeight * 1.05))
        : Math.max(690, Math.min(1020, viewportHeight * .98));
      stationsList.forEach((station, index) => {
        station.style.top = `${Math.round(stationGap * index)}px`;
        station.dataset.visible = "false";
      });
      lastProgress = -1;
    };

    // One animation frame per native scroll event; no persistent JS clock.
    // CSS microanimations remain autonomous while their station is active.
    const render = () => {
      rafRef.current = null;
      if (stopped || media.matches) return;
      const rect = root.getBoundingClientRect();
      const inView = rect.bottom > 0 && rect.top < viewportHeight;
      if (!inView) {
        setLive("sceneLive", false);
        setLive("gridLive", false);
        setLive("endLive", false);
        return;
      }

      const progress = getCinematicProgress(rect.top, rect.height, viewportHeight);
      if (Math.abs(progress - lastProgress) < .000035) return;
      lastProgress = progress;
      const motion = getOperationalFilmFrame(progress);
      const openingTravel = Math.min(1, progress / .22);
      const openingOpacity = 1 - filmEase(.105, .24, progress);
      if (opening) {
        opening.style.opacity = openingOpacity.toFixed(3);
        // Carry the full original ribbon composition upward rather than
        // deforming individual SVG paths: one inexpensive compositor transform.
        opening.style.transform = `translate3d(0,${Math.round(-viewportHeight * .77 * openingTravel)}px,0) scale(${(1 + openingTravel * .09).toFixed(3)})`;
        opening.style.visibility = openingOpacity < .005 ? "hidden" : "visible";
      }
      if (cue) cue.style.opacity = Math.max(0, 1 - progress / .063).toFixed(3);

      if (journey) {
        journey.style.opacity = motion.journeyOpacity.toFixed(3);
        journey.style.visibility = motion.journeyOpacity > .001 ? "visible" : "hidden";
      }
      const showJourney = motion.journeyOpacity > .001;
      setLive("sceneLive", showJourney);
      if (!showJourney) {
        stationsList.forEach((station) => {
          if (station.dataset.active !== "false") station.dataset.active = "false";
        });
      }
      if (showJourney) {
        if (route) route.style.transform = `translate3d(-50%,${(-stationGap * motion.routePosition).toFixed(1)}px,0)`;
        stationsList.forEach((station, index) => {
          const illustrated = getFilmStationFrame(motion.routePosition, index);
          const isVisible = illustrated.opacity > .025;
          const value = isVisible ? "true" : "false";
          if (station.dataset.visible !== value) station.dataset.visible = value;
          if (!isVisible) {
            if (station.dataset.active !== "false") station.dataset.active = "false";
            return;
          }
          const lateral = (narrow ? [0, 24, -20, 26, -16] : [0, 82, -96, 118, -76])[index];
          const delta = motion.routePosition - index;
          const wave = Math.sin(delta * 1.15) * (narrow ? 11 : 25);
          const sway = Math.cos(delta * .82) * (narrow ? 6 : 17);
          const rotate = Math.sin(delta * .55) * (narrow ? 1 : 2.5);
          station.style.opacity = illustrated.opacity.toFixed(3);
          station.style.setProperty("--station-scale", illustrated.scale.toFixed(3));
          station.style.setProperty("--station-enter", illustrated.enter.toFixed(3));
          station.style.setProperty("--station-draw", illustrated.draw.toFixed(3));
          station.style.setProperty("--station-offset", `${illustrated.offsetY.toFixed(1)}px`);
          station.style.setProperty("--station-shift-x", `${(lateral + wave).toFixed(1)}px`);
          station.style.setProperty("--station-sway", `${sway.toFixed(1)}px`);
          station.style.setProperty("--station-rotate", `${rotate.toFixed(2)}deg`);
          const live = illustrated.active ? "true" : "false";
          if (station.dataset.active !== live) station.dataset.active = live;
        });
      }

      if (grid) {
        grid.style.opacity = motion.gridOpacity.toFixed(3);
        grid.style.visibility = motion.gridOpacity > .001 ? "visible" : "hidden";
      }
      const showGrid = motion.gridOpacity > .001;
      setLive("gridLive", showGrid);
      if (showGrid) {
        if (gridPlane) gridPlane.style.transform = `translate3d(-50%,-50%,0) rotateX(${(10 - motion.gridExpansion * 13).toFixed(2)}deg) scale(${(.92 + motion.gridExpansion * .12).toFixed(3)})`;
        if (statement) {
          statement.style.opacity = Math.max(0, Math.min(1, (motion.gridExpansion - .50) * 2)).toFixed(3);
          statement.style.transform = `translate3d(-50%,${((1 - motion.gridExpansion) * 35).toFixed(1)}px,0)`;
        }
        tileList.forEach((tile, index) => {
          const state = getFilmGridTileFrame(progress, index, viewportHeight);
          tile.style.opacity = state.opacity.toFixed(3);
          tile.style.transform = `translate3d(${state.x.toFixed(0)}px,${state.y.toFixed(0)}px,0) rotate(${state.rotation.toFixed(2)}deg) scale(${state.scale.toFixed(3)})`;
        });
      }
      if (finale) {
        finale.style.opacity = motion.finaleOpacity.toFixed(3);
        finale.style.visibility = motion.finaleOpacity > .001 ? "visible" : "hidden";
      }
      setLive("endLive", motion.finaleOpacity > .15);
      if (lastChapter !== motion.chapter) {
        lastChapter = motion.chapter;
        setChapter(motion.chapter);
      }
    };

    const schedule = () => {
      if (!stopped && !media.matches && rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(render);
      }
    };
    const onResize = () => { measure(); schedule(); };
    const preferenceChanged = () => {
      setReduced(media.matches);
      if (media.matches) {
        if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
        setLive("sceneLive", false);
        setLive("gridLive", false);
        setLive("endLive", false);
        setChapter(0);
      } else { lastProgress = -1; schedule(); }
    };

    measure();
    preferenceChanged();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    media.addEventListener("change", preferenceChanged);
    return () => {
      stopped = true;
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", onResize);
      media.removeEventListener("change", preferenceChanged);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);


  return <section ref={rootRef} id="inicio" className={styles.root} data-chapter={chapter} data-reduced={reduced} aria-label="Jornada interativa de uma ordem de serviço DR.TASKS">
    <div className={styles.sticky}>
      <div className={styles.ambient} aria-hidden="true" />
      <div className={styles.openingBackground} data-film-opening="" aria-hidden="true">
        <div className={styles.openingArt}/>
        <div className={styles.openingShade}/>
      </div>
      <div className={styles.openingCue} data-film-cue="" aria-hidden="true"><span>ROLE PARA EXPLORAR</span><i>↓</i></div>

      <div className={styles.journey} data-film-journey="" aria-hidden="true">
        <div className={styles.routeWorld} data-film-route="">
          {stations.map((station,index) => <div className={styles.station} data-film-station="" data-kind={station.glyph} key={station.name} style={{ "--station-index": index } as CSSProperties} data-side={index%2===0?"left":"right"}>
            <div className={styles.stationVisual}>
              <div className={styles.illustrationBackdrop} aria-hidden="true"><i/><i/><i/></div>
              <div className={styles.illustrationCore}><OperationalIllustration kind={station.glyph}/></div>
              <span className={styles.illustrationCaption}>{station.name} <i aria-hidden="true">/</i> {String(index+1).padStart(2,"0")}</span>
            </div>
            <div className={styles.stationNarrative}>
              <span className={styles.stationKicker}>{station.tag}</span>
              <h2>{station.title}</h2>
              <p>{station.detail}</p>
            </div>
          </div>)}
        </div>
      </div>

      <div className={styles.gridWorld} data-film-grid="" aria-hidden="true">
        <div className={styles.gridEyebrow}>DO CONTEXTO À VISÃO COMPLETA</div>
        <div className={styles.gridPlane} data-film-grid-plane="">
          {tiles.map((tile,index) => <div key={tile.label+index} className={styles.gridTile} data-kind={tile.kind} data-film-tile="">
            <div className={styles.gridTileContent}><TileContent tile={tile}/></div>
            <div className={styles.gridTileCaption}><span>{tile.label}</span><small>{tile.meta}</small></div>
          </div>)}
        </div>
        <div className={styles.gridCenterStatement} data-film-statement="">
          <h2 className={styles.gridBrand}>DR<span>.</span>TASKS</h2>
          <p>Tudo muda de etapa. Nada perde o contexto.</p>
        </div>
      </div>

      <div className={styles.finale} data-film-finale="" aria-hidden={chapter < 7}>
        <div className={styles.finaleLight} aria-hidden="true"><i/><i/></div>
        <div className={styles.finaleCopy}>
          <span className={styles.finaleEyebrow}>A OPERAÇÃO CONECTADA, DO INÍCIO AO FIM</span>
          <h2 className={styles.finaleBrand}><span>DR</span><i>.</i>TASKS</h2>
          <p className={styles.finaleTagline}>Tudo muda de etapa.<br/>Nada perde o contexto.</p>
          <span className={styles.finaleRule} aria-hidden="true" />
          <Link href={primaryCta.href} data-eva-trigger="hero" tabIndex={chapter < 7 ? -1 : 0} className={styles.finaleLink}>Conhecer a plataforma <span>↗</span></Link>
        </div>
      </div>

    </div>

    <div className={styles.accessibleOutline} id="dr-film-outline">
      <h2>Da OS ao banco, sem perder o contexto</h2>
      <ol>{stations.map((station)=><li key={station.name}><span>{station.name}</span><p>{station.detail}</p></li>)}</ol>
      <p>Esta jornada é ilustrativa. Aprovações e conciliações dependem de ações humanas registradas no sistema.</p>
    </div>
    <span className={styles.srOnly}>Role para conhecer a jornada, da ordem de serviço à conciliação bancária. A narrativa acompanha a página, inclusive ao voltar.</span>
  </section>;
}
