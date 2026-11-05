import type { ReactNode } from "react";
import styles from "./GalleryIconTile.module.css";

/**
 * Brand-blue tiles of the sticky grid with an animated DR TASKS icon.
 * The icon moves gently on its own and wakes up on hover (pure CSS).
 */

export type GalleryIcon = "obra" | "ordem" | "aprovacao" | "financeiro" | "campo" | "fluxo";

const ICONS: Record<GalleryIcon, ReactNode> = {
  // Tower crane: jib swings, hook lifts its load
  obra: (
    <>
      <path d="M38 104V30M46 104V30M38 30l8 8M46 38l-8 8M38 46l8 8M46 54l-8 8M38 62l8 8M46 70l-8 8M38 78l8 8M46 86l-8 8" />
      <path d="M30 104h32" />
      <g className={styles.jib}>
        <path d="M24 30h76M24 24h76M30 30l6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6" />
        <path d="M42 24l0-8M42 16l50 8M42 16L26 24" />
        <rect x="18" y="30" width="12" height="9" rx="1" />
        <g className={styles.hook}>
          <path d="M86 30v34" />
          <rect x="79" y="64" width="14" height="11" rx="1.5" className={styles.fill} />
        </g>
      </g>
    </>
  ),
  // Service order: checklist ticks drawing in sequence
  ordem: (
    <>
      <rect x="28" y="20" width="64" height="84" rx="6" />
      <path d="M48 20v-6h24v6" />
      {[40, 58, 76].map((y, i) => (
        <g key={y}>
          <path d={`M40 ${y + 2}l5 5 9-10`} className={styles.tick} style={{ animationDelay: `${i * 0.45}s` }} />
          <path d={`M62 ${y + 2}h20`} className={styles.dim} />
        </g>
      ))}
    </>
  ),
  // Approval: the stamp comes down on the document
  aprovacao: (
    <>
      <path d="M24 28h46l14 14v62H24z" />
      <path d="M70 28v14h14M34 52h30M34 62h22" className={styles.dim} />
      <g className={styles.stamp}>
        <path d="M78 58h16v10l8 6v6H70v-6l8-6z" className={styles.fill} />
        <path d="M82 58V44a4 4 0 0 1 8 0v14" />
      </g>
      <circle cx="54" cy="86" r="11" className={styles.seal} />
      <path d="M49 86l4 4 7-8" className={styles.seal} />
    </>
  ),
  // Finance: bars grow, cash flows in
  financeiro: (
    <>
      <path d="M20 100h82" />
      {[{ x: 28, h: 30 }, { x: 46, h: 46 }, { x: 64, h: 36 }, { x: 82, h: 58 }].map((b, i) => (
        <rect key={b.x} x={b.x} y={100 - b.h} width="12" height={b.h} rx="2" className={styles.bar} style={{ animationDelay: `${i * 0.25}s` }} />
      ))}
      <path d="M26 56l20-16 18 10 30-24" className={styles.trend} />
      <path d="M86 24h10v10" />
    </>
  ),
  // Field record: the pin drops and pings on the map
  campo: (
    <>
      <path d="M18 90l26-10 32 10 26-10v26l-26 10-32-10-26 10z" className={styles.dim} />
      <path d="M44 80v26M76 90v26" className={styles.dim} />
      <ellipse cx="60" cy="88" rx="10" ry="4" className={styles.ping} />
      <g className={styles.pin}>
        <path d="M60 86s-20-20-20-36a20 20 0 0 1 40 0c0 16-20 36-20 36z" />
        <circle cx="60" cy="50" r="7" className={styles.fill} />
      </g>
    </>
  ),
  // Stage flow: a task travels across the stages
  fluxo: (
    <>
      <path d="M22 60h76" className={styles.dim} />
      {[22, 47, 72, 98].map((x) => <circle key={x} cx={x} cy="60" r="9" />)}
      <circle cx="22" cy="60" r="5" className={`${styles.fill} ${styles.token}`} />
      <path d="M30 34h22M30 86h40M64 34h26" className={styles.dim} />
    </>
  ),
};

export function GalleryIconTile({ icon, title, caption }: { icon: GalleryIcon; title: string; caption: string }) {
  return (
    <div className={styles.tile} data-icon={icon}>
      <svg className={styles.icon} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
        {ICONS[icon]}
      </svg>
      <div className={styles.label}>
        <strong>{title}</strong>
        <span>{caption}</span>
      </div>
    </div>
  );
}
