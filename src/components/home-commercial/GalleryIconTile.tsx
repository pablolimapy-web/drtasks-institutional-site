"use client";

import { useEffect, useRef } from "react";
import { JourneyIcon, type JourneyIconKind } from "./JourneyIcon";
import styles from "./GalleryIconTile.module.css";

/**
 * Tile showing one of the five DR.TASKS journey icons
 * (OS → Etapas → Aprovação → Pagamento → Banco), with no background.
 * The icon loops its own story; its outline draws in when the tile appears
 * and again on hover.
 */

export type GalleryIcon = JourneyIconKind;

export function GalleryIconTile({ icon, index, title, showLabel = true }: { icon: GalleryIcon; index: string; title: string; showLabel?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  // Re-assemble every time the tile comes into view.
  useEffect(() => {
    const tile = ref.current;
    if (!tile) return;
    const io = new IntersectionObserver(([entry]) => {
      tile.dataset.inView = entry.isIntersecting ? "true" : "false";
    }, { threshold: 0.35 });
    io.observe(tile);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={styles.tile} data-in-view="false">
      <div className={styles.art}>
        <JourneyIcon kind={icon} />
      </div>
      {showLabel ? <p className={styles.label}><span>{index}</span> {title}</p> : null}
    </div>
  );
}
