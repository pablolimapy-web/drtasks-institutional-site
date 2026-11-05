"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { megaMenuActions, megaMenuItems } from "@/lib/megaMenu";
import styles from "./StaggeredMegaMenu.module.css";

const PANEL_ID = "drtasks-staggered-mega-menu";
const focusableSelector = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function StaggeredMegaMenu() {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  // Native media query avoids loading the motion/react bundle just for a flag.
  const [reducedMotion, setReducedMotion] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const layerRefs = useRef<Array<HTMLDivElement | null>>([]);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);

  const closeMenu = useCallback((restoreFocus = true) => {
    setClosing(true);
    setOpen(false);
    if (restoreFocus) {
      window.requestAnimationFrame(() => triggerRef.current?.focus());
    }
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // Build the menu timeline ONCE, then play/reverse it on demand. Rebuilding
  // timelines and measuring all labels on every click produced a visible pause
  // against the continuously animated sticky hero.
  useLayoutEffect(() => {
    const panel = panelRef.current;
    const overlay = overlayRef.current;
    const layers = layerRefs.current.filter(Boolean) as HTMLDivElement[];
    if (!panel || !overlay) return;
    const labels = Array.from(panel.querySelectorAll<HTMLElement>("[data-mega-label]"));
    const numbers = Array.from(panel.querySelectorAll<HTMLElement>("[data-mega-number]"));
    const backdrop = overlay.querySelector<HTMLElement>("[data-mega-backdrop]");

    gsap.set([panel, ...layers], { xPercent: 105, force3D: true });
    gsap.set(labels, { yPercent: 115, rotate: 4 });
    gsap.set(numbers, { opacity: 0 });
    if (backdrop) gsap.set(backdrop, { opacity: 0 });

    const tl = gsap.timeline({ paused: true, onReverseComplete: () => setClosing(false) });
    if (backdrop) tl.to(backdrop, { opacity: 1, duration: .18, ease: "power1.out" }, 0);
    layers.forEach((layer, i) => {
      tl.to(layer, { xPercent: 0, duration: .38, ease: "power3.out", force3D: true }, i * .038);
    });
    const panelAt = .065;
    tl.to(panel, { xPercent: 0, duration: .45, ease: "power3.out", force3D: true }, panelAt);
    tl.to(labels, { yPercent: 0, rotate: 0, duration: .43, ease: "power3.out", stagger: .028 }, panelAt + .105);
    tl.to(numbers, { opacity: 1, duration: .24, ease: "power1.out", stagger: .02 }, panelAt + .14);
    timelineRef.current = tl;
    return () => {
      tl.kill();
      timelineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const panel = panelRef.current;
    const overlay = overlayRef.current;
    const layers = layerRefs.current.filter(Boolean) as HTMLDivElement[];
    const tl = timelineRef.current;
    if (!tl || !panel || !overlay) return;
    // Pause offscreen visual FX when the menu is in front of them.
    if (open || closing) document.body.dataset.drtasksMenuOpen = "true";
    else delete document.body.dataset.drtasksMenuOpen;

    if (reducedMotion) {
      tl.pause(open ? tl.duration() : 0);
      if (!open && closing) setClosing(false);
      return;
    }
    if (open) tl.timeScale(1.25).play();
    else tl.timeScale(1.4).reverse();
  }, [open, closing, reducedMotion]);

  useEffect(() => () => { delete document.body.dataset.drtasksMenuOpen; }, []);

  useEffect(() => {
    if (!open && !closing) return;

    const panel = panelRef.current;
    if (!panel) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const getFocusable = () => Array.from(panel.querySelectorAll<HTMLElement>(focusableSelector))
      .filter((element) => !element.hasAttribute("disabled") && element.getAttribute("aria-hidden") !== "true");

    if (open) window.requestAnimationFrame(() => {
      getFocusable()[0]?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu();
        triggerRef.current?.focus();
        return;
      }

      if (event.key === "Tab") {
        const focusable = getFocusable();
        if (!focusable.length) {
          event.preventDefault();
          panel.focus();
          return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;

        if (event.shiftKey && (active === first || active === panel)) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && active === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [closeMenu, open, closing]);

  const handleNavigate = () => {
    closeMenu(false);
  };

  return (
    <div className={styles.root}>
      <button
        ref={triggerRef}
        type="button"
        className={`${styles.trigger} ${open || closing ? styles.triggerOpen : ""}`}
        aria-label={open ? "Fechar menu completo" : "Abrir menu completo"}
        aria-expanded={open}
        aria-controls={PANEL_ID}
        onClick={() => {
          if (open) closeMenu(false);
          else { document.body.dataset.drtasksMenuOpen = "true"; setClosing(false); setOpen(true); }
        }}
      >
        <span className={styles.icon} aria-hidden="true">
          <span className={styles.iconLine} />
          <span className={`${styles.iconLine} ${styles.iconLineVertical}`} />
        </span>
      </button>

      <div
        ref={overlayRef}
        className={`${styles.overlay} ${open ? styles.overlayOpen : closing ? styles.overlayClosing : ""}`}
        aria-hidden={!open}
      >
        <button
          type="button"
          className={styles.backdrop}
          data-mega-backdrop
          aria-label="Fechar menu"
          tabIndex={-1}
          onClick={() => closeMenu()}
        />

        <div ref={(node) => { layerRefs.current[0] = node; }} className={`${styles.layer} ${styles.layerSoft}`} aria-hidden="true" />
        <div ref={(node) => { layerRefs.current[1] = node; }} className={`${styles.layer} ${styles.layerBright}`} aria-hidden="true" />
        <div ref={(node) => { layerRefs.current[2] = node; }} className={`${styles.layer} ${styles.layerDeep}`} aria-hidden="true" />

        <aside
          ref={panelRef}
          id={PANEL_ID}
          className={styles.panel}
          role="dialog"
          aria-modal="true"
          aria-label="Menu completo do Dr. Tasks"
          tabIndex={-1}
        >
          <div className={styles.panelTop}>
            <Image
              className={styles.wordmark}
              src="/brand/dr-tasks-wordmark.png"
              alt="Dr. Tasks"
              width={553}
              height={98}
              priority={false}
            />
            <p className={styles.panelKicker}>Clareza em movimento</p>
          </div>

          <nav className={styles.nav} aria-label="Navegação completa">
            <ol className={styles.list}>
              {megaMenuItems.map((item) => (
                <li className={styles.itemWrap} key={item.href}>
                  <Link className={styles.item} href={item.href} onClick={handleNavigate}>
                    <span className={styles.itemMain}>
                      <span className={styles.itemLabel} data-mega-label>{item.label}</span>
                      <span className={styles.itemEyebrow}>{item.eyebrow}</span>
                    </span>
                    <span className={styles.itemNumber} data-mega-number aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ol>
          </nav>

          <div className={styles.panelFooter}>
            <div className={styles.footerCopy}>
              <strong>Veja a operação sem pontos cegos.</strong>
              <span>FluxOS, responsáveis, prazos e próximas ações em uma leitura só.</span>
            </div>
            <div className={styles.footerActions}>
              <Link className={styles.login} href={megaMenuActions.login.href} onClick={handleNavigate}>
                {megaMenuActions.login.label}
              </Link>
              <Link className={styles.primary} href={megaMenuActions.primary.href} onClick={handleNavigate}>
                {megaMenuActions.primary.label}
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
