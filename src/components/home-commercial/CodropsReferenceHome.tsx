"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import styles from "./CodropsReferenceHome.module.css";
import dynamic from "next/dynamic";

// The React Bits component is rendered on the client. No substitute SVG is
// placed underneath: failed WebGL2 initialization is reported explicitly.
// The renderer includes an isolated Strict Mode-safe teardown.
const Topography = dynamic(() => import("@/components/motion/TopographyStrictMode"), { ssr: false });
import Link from "next/link";
import { Archivo } from "next/font/google";
import { GalleryIconTile, type GalleryIcon } from "./GalleryIconTile";

// Wide, heavy geometric sans — the closest match to the DR TASKS wordmark.
const brandFont = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-brand", display: "swap" });

/**
 * A direct Next.js/React port of Theo Plawinski's MIT-licensed Codrops
 * Sticky Grid Scroll demo, retaining its reference look and choreography.
 * Source: https://github.com/theoplawinski/codrops-sticky-grid-scroll
 * Original photography: Lummi.ai, credited by the upstream project.
 *
 * DR.TASKS brand integration: the original navigation is restored and the
 * sticky grid keeps its reference choreography while the cover carries our art.
 */
// Sticky grid tiles: real DR TASKS screens alternating with animated icons.
// 3 columns; the pattern keeps screens and icons in a checkerboard.
type GalleryTile =
  | { id: number; kind: "screen"; src: string }
  | { id: number; kind: "icon"; icon: GalleryIcon; index: string; title: string };
const galleryImages: GalleryTile[] = [
  { id: 1, kind: "screen", src: "/home-grid/dashboard.webp" },
  { id: 2, kind: "icon", icon: "document", index: "01", title: "Ordem de serviço" },
  { id: 3, kind: "screen", src: "/home-grid/financeiro.webp" },
  { id: 4, kind: "icon", icon: "layers", index: "02", title: "Etapas" },
  { id: 5, kind: "screen", src: "/home-grid/estagios.webp" },
  { id: 6, kind: "icon", icon: "person", index: "03", title: "Aprovação" },
  { id: 7, kind: "screen", src: "/home-grid/solicitacoes.webp" },
  { id: 8, kind: "icon", icon: "receipt", index: "04", title: "Pagamento" },
  { id: 9, kind: "screen", src: "/home-grid/controle.webp" },
  { id: 10, kind: "icon", icon: "bank", index: "05", title: "Banco e conciliação" },
  { id: 11, kind: "screen", src: "/home-grid/ordens.webp" },
  { id: 12, kind: "screen", src: "/home-grid/linha-do-tempo.webp" },
];

// Final composition: three icons on each side of the wordmark, never below
// the button. Positions live in CodropsReferenceHome.module.css (V33).
const finalIconSet: { icon: GalleryIcon; title: string; side: "left" | "right" }[] = [
  { icon: "document", title: "Ordem de serviço", side: "left" },
  { icon: "obra", title: "Obra", side: "left" },
  { icon: "person", title: "Aprovação", side: "left" },
  { icon: "layers", title: "Etapas", side: "right" },
  { icon: "bank", title: "Banco e conciliação", side: "right" },
  { icon: "receipt", title: "Pagamento", side: "right" },
];

export function CodropsReferenceHome() {
  const rootRef = useRef<HTMLElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const galleryRef = useRef<HTMLUListElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const finalIconsRef = useRef<HTMLDivElement>(null);
  const descriptionRef = useRef<HTMLParagraphElement>(null);
  const buttonRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const main = mainRef.current;
    const wrapper = wrapperRef.current;
    const root = rootRef.current;
    const gallery = galleryRef.current;
    const title = titleRef.current;
    const finalIcons = finalIconsRef.current;
    const description = descriptionRef.current;
    const button = buttonRef.current;
    const intro = root?.querySelector<HTMLElement>("[data-codrops-intro]");
    const introArtwork = root?.querySelector<HTMLElement>("[data-codrops-intro-artwork]");
    const introCaption = root?.querySelector<HTMLElement>("[data-codrops-intro-caption]");
    if (!root || !main || !wrapper || !gallery || !title || !finalIcons || !description || !button || !intro || !introArtwork || !introCaption) return;

    gsap.registerPlugin(ScrollTrigger);
    // Final icons lean toward the cursor (3D tilt + depth parallax, CSS-driven).
    const onPointer = (event: PointerEvent) => {
      const box = wrapper.getBoundingClientRect();
      finalIcons.style.setProperty("--mx", (((event.clientX - box.left) / box.width) * 2 - 1).toFixed(3));
      finalIcons.style.setProperty("--my", (((event.clientY - box.top) / box.height) * 2 - 1).toFixed(3));
    };
    const tilt = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (tilt) wrapper.addEventListener("pointermove", onPointer);
    // Topography owns its canvas animation and pauses outside the viewport.
    // No overlapping WebGL renderer is mounted beside it.
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      // The original opening is still one viewport tall. Only its image and
      // caption glide at different speeds while native scrolling moves the scene.
      // No wheel interception, independent RAF, layout reads per frame or pin.
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Move the photo and the SVG on the same plane, preventing the animated
        // highlights from drifting away from the waves in the source image.
        gsap.set(introArtwork, { scale: 1.025, xPercent: -.25, yPercent: 0, transformOrigin: "50% 50%", force3D: true });
        const introTimeline = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: intro,
            start: "top top",
            end: "bottom top",
            scrub: 0.2,
            invalidateOnRefresh: true,
          },
        });
        introTimeline
          .to(introArtwork, { scale: 1.065, xPercent: 0.65, yPercent: 3.25, duration: 1, force3D: true }, 0)
          .to(introCaption, { y: () => -Math.min(window.innerHeight * 0.15, 132), opacity: 0.48, duration: 1 }, 0);
      });

      mm.add("(prefers-reduced-motion: no-preference) and (min-width: 701px)", () => {
        const tiles = Array.from(gallery.querySelectorAll<HTMLElement>("[data-codrops-tile]"));
        const columns = [0, 1, 2].map((column) => tiles.filter((_, i) => i % 3 === column));
        const titleOffset = () => {
          const contentHeight = title.parentElement?.offsetHeight ?? window.innerHeight;
          return ((contentHeight - title.offsetHeight) / Math.max(1, contentHeight)) * 100;
        };

        gsap.set([description, button], { autoAlpha: 0, pointerEvents: "none" });
        gsap.set(title, { yPercent: titleOffset });
        gsap.set(finalIcons, { autoAlpha: 0, y: 24 });
        // Never hide the whole gallery: the offscreen initial transforms of
        // the three columns control the entrance. Hiding its parent made all
        // 12 images disappear when the visibility tween was not advanced.
        gsap.set(gallery, { scale: 1, transformOrigin: "50% 50%" });

        // Match the reference: the sticky block rises as the full-cover intro leaves.
        gsap.from(wrapper, {
          yPercent: -100,
          ease: "none",
          scrollTrigger: {
            trigger: main,
            start: "top bottom",
            end: "top top",
            scrub: 0.34,
          },
        });

        gsap.from(title, {
          opacity: 0,
          duration: 0.9,
          ease: "power2.out",
          scrollTrigger: {
            trigger: main,
            start: "top 57%",
            toggleActions: "play none none reset",
          },
        });

        // Fix the first-scroll flash: an implicit `from()` depends on the current
        // rendered transform. On hydration/refresh, GSAP can sample the finished
        // grid before the initial offsets have been committed. An explicit
        // fromTo() makes both endpoints deterministic on the *first* scroll.
        // The CSS supplies equivalent offscreen positions before hydration.
        const reveal = gsap.timeline();
        const distance = () => Math.max(
          (window.innerHeight + gallery.offsetHeight) / 2 + 40,
          window.innerHeight * 1.75,
        );
        columns.forEach((column, columnIndex) => {
          const fromTop = columnIndex % 2 === 0;
          reveal.fromTo(column,
            { y: () => distance() * (fromTop ? -1 : 1), force3D: true },
            {
              y: 0,
              duration: 1.25,
              stagger: { each: 0.09, from: fromTop ? "end" : "start" },
              ease: "power2.inOut",
              force3D: true,
              immediateRender: true,
            },
            "grid-reveal",
          );
        });

        const zoom = gsap.timeline({ defaults: { duration: 1.25, ease: "power2.inOut" } });
        zoom.to(gallery, { scale: 2.05 })
          .to(columns[0], { xPercent: -40 }, "<")
          .to(columns[2], { xPercent: 40 }, "<")
          .to(columns[1], {
            yPercent: (i: number) => (i < Math.floor(columns[1].length / 2) ? -1 : 1) * 40,
            duration: 0.8,
            ease: "power2.inOut",
          }, "-=0.55");

        // A single, scrubbable master timeline — including the text reveal.
        // Reversing the scroll restores every element deterministically.
        gsap.timeline({
          scrollTrigger: {
            trigger: main,
            // The cover is gone before the gallery begins. This avoids the
            // half-flower / title / square-tiles collision on the first scroll.
            start: "top top",
            end: "bottom bottom",
            scrub: 0.42,
            invalidateOnRefresh: true,
          },
        })
          // The columns begin beyond the viewport; do not gate the entire
          // gallery's visibility behind a scrubbed tween.
          .add(reveal, 0)
          .add(zoom, "-=0.42")
          .to(title, { yPercent: 0, duration: .85, ease: "power2.inOut" }, "-=0.4")
          // Final composition: the screens leave, only the journey icons stay.
          .to(gallery, { autoAlpha: 0, duration: .5, ease: "power1.out" }, "-=0.6")
          .to(finalIcons, { autoAlpha: 1, y: 0, duration: .65, ease: "power2.out" }, "<")
          .to([description, button], {
            autoAlpha: 1,
            duration: .55,
            ease: "power2.out",
            pointerEvents: "auto",
          }, "-=0.68");
      });

      // Compact screens retain the same visual components but use natural
      // vertical scrolling rather than a 425vh pin with cropped side columns.
      mm.add("(prefers-reduced-motion: no-preference) and (max-width: 700px)", () => {
        gsap.set([description, button], { autoAlpha: 1, pointerEvents: "auto" });
        gsap.set(title, { opacity: 1, yPercent: 0 });
      });
    }, root);

    return () => {
      wrapper.removeEventListener("pointermove", onPointer);
      mm.revert();
      ctx.revert();
    };
  }, []);

  return (
    <section id="codrops-reference" ref={rootRef} className={`${styles.replica} ${brandFont.variable}`} aria-label="Apresentação DR.TASKS com Sticky Grid Scroll">
      <div className={styles.intro} data-codrops-intro>
        <figure className={styles.media}>
          <div className={styles.mediaArtwork} data-codrops-intro-artwork>
            <div className={styles.topographyHost} data-react-bits-topography="true">
              <Topography
                color="#4f7cff"
                lineCount={22}
                lineWidth={1.2}
                elevation={1}
                foreground={0.2}
                tilt={32}
                speed={0.25}
                direction="forward"
                glow={0.6}
                depthOfField={0.4}
                fog={0.35}
                hoverEffect="lift"
                clickEffect="pulse"
                dpr={1}
                style={{ width: "100%", height: "100%" }}
              />
            </div>
          </div>
          <figcaption className={styles.mediaCaption} data-codrops-intro-caption>Gestão que acompanha<br />cada etapa da obra</figcaption>
        </figure>
      </div>

      <section ref={mainRef} className={styles.main} aria-label="Sticky Grid Scroll — grade animada">
        <div ref={wrapperRef} className={styles.sticky}>
          <div className={styles.content}>
            <div ref={finalIconsRef} className={styles.finalIcons} aria-hidden="true">
              {finalIconSet.map((item) => (
                <div className={styles.finalIcon} data-icon={item.icon} data-side={item.side} key={item.icon}>
                  <GalleryIconTile icon={item.icon} index="" title={item.title} showLabel={false} />
                </div>
              ))}
            </div>
            <h1 ref={titleRef} className={styles.title}>
              {/* The wordmark itself (vector trace of /brand/dr-tasks-wordmark.png). */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/dr-tasks-wordmark.svg" alt="DR TASKS" className={styles.titleMark} width={2212} height={392} />
            </h1>
            <p ref={descriptionRef} className={styles.description}>Da obra à aprovação. Do financeiro ao banco. Uma operação conectada, do início ao fim.</p>
            <Link ref={buttonRef} href="/demo" className={styles.readTutorial}>Conhecer o DR.TASKS</Link>
          </div>
          <div className={styles.gallery} aria-hidden="true">
            <ul ref={galleryRef} className={styles.galleryGrid}>
              {galleryImages.map((item) => <li className={styles.galleryItem} data-codrops-tile data-tile-kind={item.kind} key={item.id}>
                {item.kind === "screen" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.src} alt="" className={styles.galleryImage} loading={item.id <= 6 ? "eager" : "lazy"} />
                ) : (
                  <GalleryIconTile icon={item.icon} index={item.index} title={item.title} showLabel={false} />
                )}
              </li>)}
            </ul>
          </div>
        </div>
      </section>
    </section>
  );
}
