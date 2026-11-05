"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { primaryCta } from "@/lib/commercial";
import { STICKY_GRID_PHASES, gridColumnDirection, gridRowDirection } from "@/lib/stickyGridTimeline";
import styles from "./StickyGridHome.module.css";

/**
 * Motion choreography adapted from Theo Plawinski's MIT-licensed Codrops Sticky Grid Scroll.
 * https://github.com/theoplawinski/codrops-sticky-grid-scroll
 *
 * One native scroll-driven GSAP timeline. CSS position:sticky owns the pin;
 * no wheel interception, extra requestAnimationFrame or second pin controller.
 */

const gallery = [
  { src: "/segments/construction-cinematic.webp", alt: "Obra de construção civil em andamento", position: "center" },
  { src: "/product/overview.png", alt: "Visão operacional da plataforma DR.TASKS", position: "20% 30%" },
  { src: "/product/resources/field-record.png", alt: "Profissional de obra com equipamento de segurança", position: "center" },
  { src: "/product/finance/requests.jpg", alt: "Solicitações financeiras e pagamentos vinculados", position: "22% center" },
  { src: "/product/resources/field-photo.png", alt: "Canteiro de obras em execução", position: "center" },
  { src: "/product/resources/field-document.png", alt: "Documento técnico da obra", position: "center" },
  { src: "/product/pillars/projects.jpg", alt: "Projetos gerenciados no DR.TASKS", position: "30% center" },
  { src: "/product/finance/quotes.jpg", alt: "Cotações de materiais da operação", position: "22% center" },
  { src: "/product/resources/field-location.png", alt: "Localização de atividades no mapa", position: "center" },
  { src: "/product/team/users.jpg", alt: "Equipe e responsáveis por atividades", position: "25% center" },
  { src: "/product/stages.png", alt: "Etapas de execução e acompanhamento", position: "center" },
  { src: "/product/control.png", alt: "Painel de controle operacional", position: "center" },
] as const;

export function StickyGridHome() {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    gsap.registerPlugin(ScrollTrigger);
    const opening = root.querySelector<HTMLElement>("[data-sticky-opening]");
    const openingArt = root.querySelector<HTMLElement>("[data-sticky-opening-art]");
    const scrollCue = root.querySelector<HTMLElement>("[data-sticky-cue]");
    const grid = root.querySelector<HTMLElement>("[data-sticky-grid]");
    const tiles = Array.from(root.querySelectorAll<HTMLElement>("[data-sticky-tile]"));
    const title = root.querySelector<HTMLElement>("[data-sticky-title]");
    const description = root.querySelector<HTMLElement>("[data-sticky-description]");
    const action = root.querySelector<HTMLElement>("[data-sticky-action]");

    if (!opening || !openingArt || !scrollCue || !grid || !title || !description || !action || tiles.length !== 12) return;

    // One matchMedia instance and one context: both are reverted on unmount.
    const match = gsap.matchMedia();
    const context = gsap.context(() => {
      // GSAP recreates the timeline when the OS motion preference changes.
      match.add("(prefers-reduced-motion: no-preference)", () => {
        const columns = [0, 1, 2].map((column) => tiles.filter((_, i) => i % 3 === column));
        const t = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: root,
            start: "top top",
            end: "bottom bottom",
            scrub: true,
            invalidateOnRefresh: true,
          },
        });

        gsap.set(grid, { autoAlpha: 1, scale: 1, transformOrigin: "50% 50%" });
        gsap.set(tiles, { autoAlpha: 1, xPercent: 0, yPercent: 0, force3D: true });
        gsap.set([title, description, action], { autoAlpha: 0, yPercent: 24 });

        // A full-frame ribbon layer recedes upward, revealing the same grid
        // composition employed by the Codrops demonstration.
        t.to(opening, { yPercent: -108, duration: STICKY_GRID_PHASES.openingEnd, ease: "none" }, 0);
        t.to(openingArt, { scale: 1.13, yPercent: -8, duration: STICKY_GRID_PHASES.openingEnd, ease: "none" }, 0);
        t.to(scrollCue, { autoAlpha: 0, duration: .10, ease: "power1.out" }, 0);

        // Three columns / four rows: outer columns enter from above, middle
        // from below. The distance is calculated from current viewport size.
        const revealDuration = STICKY_GRID_PHASES.revealEnd - STICKY_GRID_PHASES.revealStart;
        columns.forEach((columnItems, columnIndex) => {
          const direction = gridColumnDirection(columnIndex);
          const distance = () => (window.innerHeight + grid.offsetHeight) / 2 + 150;
          t.fromTo(
            columnItems,
            { y: () => direction * distance() },
            {
              y: 0,
              duration: revealDuration - .05,
              stagger: { each: .014, from: direction < 0 ? "end" : "start" },
              ease: "power1.inOut",
              immediateRender: true,
            },
            STICKY_GRID_PHASES.revealStart,
          );
        });

        // This is the important Codrops motion: group zoom, lateral columns
        // spreading apart and centre-column items moving in opposite directions.
        const expandDuration = STICKY_GRID_PHASES.expandEnd - STICKY_GRID_PHASES.expandStart;
        t.to(grid, { scale: 2.05, duration: expandDuration, ease: "power3.inOut" }, STICKY_GRID_PHASES.expandStart);
        t.to(columns[0], { xPercent: -43, duration: expandDuration, ease: "power3.inOut" }, STICKY_GRID_PHASES.expandStart);
        t.to(columns[2], { xPercent: 43, duration: expandDuration, ease: "power3.inOut" }, STICKY_GRID_PHASES.expandStart);
        t.to(columns[1], {
          yPercent: (i: number) => gridRowDirection(i) * 42,
          duration: expandDuration * .7,
          ease: "power2.inOut",
        }, STICKY_GRID_PHASES.expandStart + expandDuration * .28);

        // The wordmark, tagline and action appear in the space opened by the grid.
        t.to(title, { autoAlpha: 1, yPercent: 0, duration: .065, ease: "power2.out" }, STICKY_GRID_PHASES.contentStart);
        t.to(description, { autoAlpha: 1, yPercent: 0, duration: .055, ease: "power2.out" }, STICKY_GRID_PHASES.contentStart + .012);
        t.to(action, { autoAlpha: 1, yPercent: 0, duration: .055, ease: "power2.out" }, STICKY_GRID_PHASES.contentStart + .018);

        // The last few percent hold the exact final arrangement before native
        // scrolling resumes, without a snap or a second sticky pin.
        t.to({ frame: 0 }, { frame: 1, duration: .05 }, STICKY_GRID_PHASES.settleStart);
      });
    }, root);

    return () => {
      match.revert();
      context.revert();
    };
  }, []);

  return (
    <section ref={rootRef} id="inicio" className={styles.root} aria-label="Apresentação DR.TASKS com animação controlada pela rolagem">
      <div className={styles.sticky}>
        <div className={styles.opening} data-sticky-opening aria-hidden="true">
          <div className={styles.openingArtwork} data-sticky-opening-art />
          <div className={styles.openingShade} />
          <span className={styles.scrollCue} data-sticky-cue>ROLE PARA EXPLORAR <span aria-hidden="true">↓</span></span>
        </div>
        <div className={styles.gallery} data-sticky-grid aria-hidden="true">
          <div className={styles.galleryGrid}>
            {gallery.map((item, index) => (
              <div className={styles.galleryItem} data-sticky-tile key={item.src}>
                <Image
                  src={item.src}
                  alt=""
                  fill
                  className={styles.galleryImage}
                  style={{ objectPosition: item.position }}
                  sizes="(max-width: 700px) 42vw, (max-width: 1200px) 28vw, 340px"
                  loading={index < 6 ? "eager" : "lazy"}
                  quality={74}
                />
              </div>
            ))}
          </div>
        </div>
        <div className={styles.message}>
          <h1 data-sticky-title className={styles.wordmark}>DR<span>.</span>TASKS</h1>
          <p data-sticky-description className={styles.tagline}>Da obra ao financeiro.<br />Toda a operação conectada.</p>
          <Link data-sticky-action className={styles.action} data-eva-trigger="hero" href={primaryCta.href}>Conhecer o DR.TASKS <span aria-hidden="true">↗</span></Link>
        </div>
      </div>
    </section>
  );
}
