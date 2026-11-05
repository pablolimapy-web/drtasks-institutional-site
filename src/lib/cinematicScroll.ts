/** Pure, frame-rate-independent helpers for the homepage scroll story. */
export function getCinematicProgress(top: number, height: number, viewportHeight: number): number {
  const available = height - viewportHeight;
  if (available <= 0) return top < 0 ? 1 : 0;
  return Math.min(1, Math.max(0, -top / available));
}

/** -1: editorial hero; 0..4: OS, Etapa, Aprovação, Pagamento, Banco. */
export function getCinematicStep(progress: number): number {
  if (!Number.isFinite(progress) || progress < 0.18) return -1;
  return Math.min(4, Math.floor(((progress - 0.18) / 0.82) * 5));
}
