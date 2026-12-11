"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { siteNav, type NavIcon } from "@/lib/siteNav";
import styles from "./SiteNav.module.css";

const ICONS: Record<NavIcon, string> = {
  flux: "M4 6h10M4 12h16M4 18h7M17 4l3 2-3 2",
  tasks: "M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2",
  finance: "M3 7h18v10H3zM3 11h18M7 15h3",
  team: "M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6M21 19v-1a4 4 0 0 0-3-3.9M16 4.1a3 3 0 0 1 0 5.8",
  resources: "M4 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z",
  build: "M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6",
  guide: "M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2zM4 21V5M8 7h6",
  steps: "M4 17h4v-4h4V9h4V5h4",
  about: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 11v5M12 8h.01",
  contact: "M4 5h16v11H8l-4 4z",
  play: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M10 8.5v7l6-3.5z",
};

function Icon({ name }: { name: NavIcon }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

// Desktop navigation: hover or click opens a dropdown card; Escape and
// clicks outside close it. Mobile keeps the full-screen StaggeredMegaMenu.
export function SiteNav() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const closeTimer = useRef<number | null>(null);

  const cancelClose = () => {
    if (closeTimer.current) window.clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };
  const scheduleClose = () => {
    cancelClose();
    closeTimer.current = window.setTimeout(() => setOpenIndex(null), 140);
  };
  const close = useCallback(() => {
    cancelClose();
    setOpenIndex(null);
  }, []);

  useEffect(() => {
    if (openIndex === null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const trigger = navRef.current?.querySelector<HTMLButtonElement>(`[data-nav-trigger="${openIndex}"]`);
      close();
      trigger?.focus();
    };
    const onPointer = (event: PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) close();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [openIndex, close]);

  useEffect(() => () => cancelClose(), []);

  return (
    <nav ref={navRef} className={styles.nav} aria-label="Navegação principal">
      <ul className={styles.list}>
        {siteNav.map((entry, index) => {
          if (entry.kind === "link") {
            return (
              <li key={entry.label}>
                <Link className={styles.top} href={entry.href}>{entry.label}</Link>
              </li>
            );
          }
          const isOpen = openIndex === index;
          const panelId = `site-nav-panel-${index}`;
          const wide = entry.columns.length > 1 || Boolean(entry.feature);
          return (
            <li
              key={entry.label}
              className={styles.item}
              onPointerEnter={(event) => { if (event.pointerType === "mouse") { cancelClose(); setOpenIndex(index); } }}
              onPointerLeave={(event) => { if (event.pointerType === "mouse") scheduleClose(); }}
            >
              <button
                type="button"
                className={`${styles.top} ${isOpen ? styles.topOpen : ""}`}
                aria-expanded={isOpen}
                aria-controls={panelId}
                data-nav-trigger={index}
                onClick={() => setOpenIndex(isOpen ? null : index)}
              >
                {entry.label}
                <svg className={styles.chevron} viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
              </button>
              <div id={panelId} className={`${styles.panel} ${wide ? styles.panelWide : ""} ${isOpen ? styles.panelOpen : ""}`} hidden={!isOpen}>
                <div className={styles.columns}>
                  {entry.columns.map((column) => (
                    <div key={column.title} className={styles.column}>
                      <p className={styles.columnTitle}>{column.title}</p>
                      <ul>
                        {column.links.map((link) => (
                          <li key={link.href}>
                            <Link className={styles.link} href={link.href} onClick={close}>
                              <span className={styles.icon}><Icon name={link.icon} /></span>
                              <span className={styles.linkText}>
                                <strong>{link.label}</strong>
                                <small>{link.description}</small>
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
                {entry.feature && (
                  <Link className={styles.feature} href={entry.feature.href} onClick={close}>
                    <strong>{entry.feature.title}</strong>
                    <p>{entry.feature.text}</p>
                    <span>{entry.feature.cta} →</span>
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
