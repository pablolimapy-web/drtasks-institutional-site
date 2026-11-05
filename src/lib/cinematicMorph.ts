/** Mathematical motion model. Reads one scroll position and returns a reversible visual state. */
function clamp01(value: number): number {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
}

function smoothstep(start: number, end: number, value: number): number {
  const t = clamp01((value - start) / (end - start));
  return t * t * (3 - 2 * t);
}

export type CinematicMorph = {
  heroOpacity: number;
  productOpacity: number;
  graphicOpacity: number;
  closingOpacity: number;
  railProgress: number;
  closing: boolean;
  weights: readonly [number, number, number, number, number];
};

/** Five icon frames blend continuously. There are no time-driven loops or forced scroll locks. */
export function getCinematicMorph(progress: number): CinematicMorph {
  const p = clamp01(progress);
  const position = Math.min(4, Math.max(0, ((p - 0.18) / 0.82) * 5 - 0.5));
  const weights = [0, 1, 2, 3, 4].map((index) => clamp01(1 - Math.abs(index - position))) as [number, number, number, number, number];
  const exit = smoothstep(0.94, 1, p);

  return {
    heroOpacity: 1 - smoothstep(0.075, 0.22, p),
    productOpacity: 1 - smoothstep(0.12, 0.30, p) + exit,
    graphicOpacity: smoothstep(0.18, 0.29, p) * (1 - exit),
    closingOpacity: exit,
    railProgress: position / 4,
    closing: p >= 0.965,
    weights,
  };
}
