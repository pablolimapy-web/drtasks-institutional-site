import styles from "./EvaMark.module.css";

type Props = {
  /** px; the whole mark scales from this */
  size: number;
  /** idle breathes; talking moves the voice bars; ringing pulses the halo */
  state?: "idle" | "talking" | "ringing";
  /** tiny avatars: no aura, calmer bars */
  compact?: boolean;
};

const BARS = [0.34, 0.62, 0.92, 0.62, 0.34];

/** Eva's mark, drawn in code: a glass sphere with a slow aurora and voice bars. */
export function EvaMark({ size, state = "idle", compact = false }: Props) {
  return (
    <span
      className={styles.mark}
      data-state={state}
      data-compact={compact ? "true" : undefined}
      style={{ fontSize: size }}
      aria-hidden="true"
    >
      {!compact && <span className={styles.aura} />}
      <span className={styles.core} />
      <span className={styles.bars}>
        {BARS.map((h, i) => (
          <span key={i} style={{ "--h": h, "--d": `${i * -0.18}s` } as React.CSSProperties} />
        ))}
      </span>
      <span className={styles.gloss} />
    </span>
  );
}
