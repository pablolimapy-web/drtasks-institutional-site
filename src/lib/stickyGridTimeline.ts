/** Normalized GSAP positions. One short sticky scene replaces the old 12-viewport journey. */
export const STICKY_GRID_PHASES = {
  openingEnd: .18,
  revealStart: .08,
  revealEnd: .45,
  expandStart: .45,
  expandEnd: .90,
  contentStart: .895,
  settleStart: .95,
} as const;

/** Columns 0 and 2 come down; column 1 rises, as in the Codrops reference. */
export function gridColumnDirection(columnIndex: number): -1 | 1 {
  return columnIndex % 2 === 0 ? -1 : 1;
}

/** The centre column splits vertically away from the message. */
export function gridRowDirection(indexWithinColumn: number): -1 | 1 {
  return indexWithinColumn < 2 ? -1 : 1;
}
