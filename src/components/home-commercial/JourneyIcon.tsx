"use client";

import { useId, type CSSProperties, type ReactNode } from "react";
import styles from "./JourneyIcon.module.css";

/**
 * Compact animated icons for the DR.TASKS journey
 * (OS → Etapas → Aprovação → Pagamento → Banco, plus Obra). Drawn on a 120
 * grid: bold gradient strokes, glass fills, no text, a few twinkling sparks.
 * Each icon loops a short story of its step; [data-draw] strokes draw in when
 * the parent tile sets --station-draw (see GalleryIconTile.module.css).
 */

export type JourneyIconKind = "document" | "layers" | "person" | "receipt" | "bank" | "obra";

const draw = { pathLength: 1, "data-draw": "" } as const;
const STAR = "M0-5 1.2-1.2 5 0 1.2 1.2 0 5-1.2 1.2-5 0-1.2-1.2Z";
const STAGE_PATH = "M16 86C38 86 40 38 60 38S82 86 104 86";

// Sparks around each icon: [x, y, scale, delay]
const SPARKS: Record<JourneyIconKind, [number, number, number, number][]> = {
  document: [[102, 16, 1, 0], [18, 40, .7, 1.3], [104, 66, .55, 2.4]],
  layers: [[60, 8, .8, .4], [22, 56, .6, 1.6], [100, 52, .7, 2.6]],
  person: [[102, 20, .9, .2], [16, 30, .6, 1.5], [108, 104, .55, 2.7]],
  receipt: [[22, 18, .8, .8], [100, 14, .6, 2], [10, 92, .5, 2.9]],
  bank: [[60, 8, .85, .3], [14, 40, .55, 1.4], [106, 92, .6, 2.5]],
  obra: [[58, 6, .8, .5], [112, 50, .6, 1.7], [12, 64, .5, 2.6]],
};

function Sparks({ kind }: { kind: JourneyIconKind }) {
  return <>{SPARKS[kind].map(([x, y, k, d], i) => (
    <g key={i} transform={`translate(${x} ${y}) scale(${k})`}>
      <path d={STAR} className={styles.spark} style={{ animationDelay: `${d}s` }} />
    </g>
  ))}</>;
}

function Art({ kind, ink, glass, brand }: { kind: JourneyIconKind; ink: string; glass: string; brand: string }) {
  switch (kind) {
    case "document":
      return <>
        <path {...draw} d="M36 14h36l18 18v70a6 6 0 0 1-6 6H36a6 6 0 0 1-6-6V20a6 6 0 0 1 6-6Z" fill={glass} stroke={ink} />
        <path d="M72 14v14a4 4 0 0 0 4 4h14Z" className={styles.fold} />
        <path {...draw} d="M72 14v14a4 4 0 0 0 4 4h14" stroke={ink} />
        <path d="M40 46h38" className={`${styles.write} ${styles.w1}`} pathLength={1} stroke={ink} />
        <path d="M40 58h30" className={`${styles.write} ${styles.w2}`} pathLength={1} stroke={ink} />
        <path d="M40 70h34" className={`${styles.write} ${styles.w3}`} pathLength={1} stroke={ink} />
        <path d="M40 88h40" className={styles.track} />
        <path d="M40 88h40" className={styles.progress} pathLength={1} stroke={ink} />
        <g className={styles.pen}>
          <path d="M0 0l2.5-8 17-17 5.5 5.5-17 17Z" fill={brand} stroke={ink} strokeWidth="1.8" />
          <path d="M16.5-22l5.5 5.5" stroke="#e8f0ff" strokeWidth="1.6" />
        </g>
        <g className={styles.badge}>
          <circle cx="88" cy="94" r="14" fill={brand} className={styles.badgeDisc} stroke={ink} />
          <path d="M81 94l5 5 9-10" className={styles.badgeTick} />
        </g>
      </>;
    case "layers":
      return <>
        <path d={STAGE_PATH} className={styles.track} />
        <path d={STAGE_PATH} className={styles.lit} pathLength={1} stroke={ink} />
        <circle cx="60" cy="38" r="20" className={styles.orbit} />
        <g className={`${styles.stage} ${styles.s1}`}><circle {...draw} cx="16" cy="86" r="10" fill={glass} stroke={ink} /><path d="M11 86l4 4 7-8" className={styles.stageMark} /></g>
        <g className={`${styles.stage} ${styles.s2}`}><circle {...draw} cx="60" cy="38" r="13" fill={glass} stroke={ink} /><path d="M54 38h12M60 32v12" className={styles.stageMark} /></g>
        <g className={`${styles.stage} ${styles.s3}`}><circle {...draw} cx="104" cy="86" r="10" fill={glass} stroke={ink} /><path d="M99 86h10m-4-4 4 4-4 4" className={styles.stageMark} /></g>
        <g className={styles.comet} style={{ offsetPath: `path("${STAGE_PATH}")` } as CSSProperties}>
          <circle r="8" className={styles.cometGlow} />
          <circle r="3.6" className={styles.cometCore} />
        </g>
      </>;
    case "person":
      return <>
        <path {...draw} d="M60 12l38 15v29c0 27-16 44-38 54-22-10-38-27-38-54V27z" fill={glass} stroke={ink} />
        <path d="M60 24l28 11v21c0 20-11 33-28 41-17-8-28-21-28-41V35z" className={styles.track} />
        <g className={styles.personBody}>
          <circle {...draw} cx="60" cy="48" r="10" stroke={ink} />
          <path {...draw} d="M42 80c2-11 9-17 18-17s16 6 18 17" stroke={ink} />
        </g>
        <circle cx="84" cy="84" r="13" className={styles.ripple} stroke={ink} />
        <g className={`${styles.badge} ${styles.seal}`}>
          <circle cx="84" cy="84" r="13" fill={brand} className={styles.badgeDisc} stroke={ink} />
          <path d="M77.5 84l4.5 4.5 8.5-9.5" className={styles.badgeTick} />
        </g>
      </>;
    case "receipt":
      return <>
        <rect {...draw} x="14" y="30" width="70" height="48" rx="9" fill={glass} stroke={ink} />
        <path {...draw} d="M14 46h70" stroke={ink} />
        <rect x="22" y="54" width="14" height="10" rx="2" className={styles.chip} />
        <path d="M44 66h22M44 72h14" className={styles.track} />
        <path d="M70 18c10 0 18 6 20 14" className={styles.trail} pathLength={1} stroke={ink} />
        <path d="M108 72a11 11 0 0 1 0 16" className={styles.wave} stroke={ink} />
        <path d="M113 67a18 18 0 0 1 0 26" className={`${styles.wave} ${styles.wave2}`} stroke={ink} />
        <g className={styles.coin}>
          <g className={styles.coinFlip}>
            <circle cx="88" cy="80" r="17" fill={brand} stroke={ink} className={styles.badgeDisc} />
            <circle cx="88" cy="80" r="12.5" className={styles.coinRim} />
            <path d="M93 73c-2-3-10-4-11 1-1 6 12 3 12 10 0 5-9 6-13 2M88 69v22" className={styles.coinMark} />
          </g>
        </g>
      </>;
    case "bank":
      return <>
        <path {...draw} d="M28 44 60 22l32 22Z" fill={glass} stroke={ink} />
        <circle cx="60" cy="36" r="3" className={styles.roofDot} />
        <g className={styles.columns}>
          <path {...draw} d="M36 52v34M50 52v34M70 52v34M84 52v34" stroke={ink} />
        </g>
        <path {...draw} d="M28 94h64M22 102h76" stroke={ink} />
        <path d="M2 68h22M118 68H96" className={styles.track} />
        <circle cx="4" cy="68" r="3.5" className={`${styles.packet} ${styles.pl}`} />
        <circle cx="116" cy="68" r="3.5" className={`${styles.packet} ${styles.pr}`} />
        <g className={styles.match}>
          <circle cx="60" cy="68" r="14" fill={brand} stroke={ink} className={styles.badgeDisc} />
          <path d="M53 68l5 5 9-10" className={styles.badgeTick} />
        </g>
      </>;
    case "obra":
      return <>
        <path {...draw} d="M30 106V26M40 106V26M30 34l10 8M40 42l-10 8M30 50l10 8M40 58l-10 8M30 66l10 8M40 74l-10 8M30 82l10 8M40 90l-10 8" stroke={ink} />
        <path {...draw} d="M22 106h88" stroke={ink} />
        <circle cx="35" cy="9" r="2.6" className={styles.beacon} />
        <g className={styles.craneJib}>
          <path {...draw} d="M16 26h88M22 20h82" stroke={ink} />
          <path d="M35 20V11M35 11l60 9M35 11 18 20" className={styles.track} />
          <rect x="12" y="26" width="12" height="9" rx="1.5" fill={glass} stroke={ink} />
          <g className={styles.craneLoad}>
            <path d="M90 26v26" stroke={ink} />
            <rect x="83" y="52" width="14" height="9" rx="1.5" fill={brand} stroke={ink} className={styles.badgeDisc} />
          </g>
        </g>
        {[0, 1, 2, 3].map((f) => (
          <rect key={f} x="62" y={94 - f * 12} width="34" height="11" rx="1.5" fill={glass} stroke={ink} strokeWidth="2" className={styles.floor} style={{ animationDelay: `${f * 0.55}s` }} />
        ))}
      </>;
  }
}

export function JourneyIcon({ kind }: { kind: JourneyIconKind }): ReactNode {
  const id = useId().replace(/:/g, "");
  const ink = `url(#${id}-ink)`, glass = `url(#${id}-glass)`, brand = `url(#${id}-brand)`;
  return (
    <svg className={styles.icon} data-kind={kind} viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-ink`} gradientUnits="userSpaceOnUse" x1="10" y1="10" x2="110" y2="110">
          <stop offset="0" stopColor="#e3ecff" />
          <stop offset=".5" stopColor="#86abff" />
          <stop offset="1" stopColor="#3f74f0" />
        </linearGradient>
        <linearGradient id={`${id}-glass`} gradientUnits="userSpaceOnUse" x1="0" y1="10" x2="0" y2="110">
          <stop offset="0" stopColor="#6a97ff" stopOpacity=".26" />
          <stop offset="1" stopColor="#1c55c9" stopOpacity=".05" />
        </linearGradient>
        <linearGradient id={`${id}-brand`} gradientUnits="userSpaceOnUse" x1="40" y1="40" x2="110" y2="110">
          <stop offset="0" stopColor="#4a80ff" />
          <stop offset="1" stopColor="#1a44ad" />
        </linearGradient>
      </defs>
      <Sparks kind={kind} />
      <Art kind={kind} ink={ink} glass={glass} brand={brand} />
    </svg>
  );
}
