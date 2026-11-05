/** A scroll position is the sole clock for the DR.TASKS operational film. */
export const FILM_MARKERS = [0, 0.235, 0.345, 0.46, 0.575, 0.69, 0.84, 0.965] as const;

export const clampFilm = (value: number) => Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));

export function filmEase(from: number, to: number, at: number): number {
  if (from >= to) return at >= to ? 1 : 0;
  const t = clampFilm((at - from) / (to - from));
  return t * t * (3 - 2 * t);
}

export function getFilmChapter(progress: number): number {
  const p = clampFilm(progress);
  for (let i = FILM_MARKERS.length - 1; i >= 0; i--) {
    if (p >= FILM_MARKERS[i]) return i;
  }
  return 0;
}

export type FilmFrame = {
  progress: number;
  chapter: number;
  introOpacity: number;
  dockOpacity: number;
  dockLift: number;
  dockAngle: number;
  journeyOpacity: number;
  routePosition: number;
  gridOpacity: number;
  gridReveal: number;
  gridExpansion: number;
  finaleOpacity: number;
  track: number;
};

/** Stateless, reversible frames: wheel, keyboard, touch and reverse scrolling all agree. */
export function getOperationalFilmFrame(progress: number): FilmFrame {
  const p = clampFilm(progress);
  const exit = filmEase(.925, .972, p);
  return {
    progress: p,
    chapter: getFilmChapter(p),
    introOpacity: 1 - filmEase(.085, .215, p),
    dockOpacity: 1 - filmEase(.135, .26, p),
    dockLift: filmEase(.04, .27, p),
    dockAngle: 1 - filmEase(.04, .255, p),
    journeyOpacity: filmEase(.135, .24, p) * (1 - filmEase(.685, .78, p)),
    routePosition: filmEase(.215, .705, p) * 4,
    gridOpacity: filmEase(.685, .785, p) * (1 - filmEase(.905, .965, p)),
    gridReveal: filmEase(.71, .835, p),
    gridExpansion: filmEase(.83, .945, p),
    finaleOpacity: exit,
    track: p,
  };
}

export type FilmGridTile = { x: number; y: number; scale: number; opacity: number; rotation: number };

/** Alternate column entrances, then open the columns like the Sticky Grid example. */
export function getFilmGridTileFrame(progress: number, index: number, viewportHeight: number): FilmGridTile {
  const p = clampFilm(progress);
  const reveal = filmEase(.705 + (index % 3) * .011 + Math.floor(index / 3) * .007, .825 + Math.floor(index / 3) * .006, p);
  const expand = filmEase(.833, .952, p);
  const column = index % 3 - 1;
  const row = Math.floor(index / 3);
  const height = Math.max(340, Math.min(viewportHeight || 800, 1250));
  const fromAbove = column !== 0;
  const startY = (fromAbove ? -1 : 1) * (height * .82 + row * 80);
  return {
    x: column * expand * 155,
    y: (1 - reveal) * startY + expand * (row < 2 ? -140 : 140),
    scale: .84 + reveal * .16 + expand * .17,
    opacity: reveal * (1 - filmEase(.922, .971, p)),
    rotation: column * (1 - reveal) * 5 + column * expand * -1.8,
  };
}

export type FilmStationFrame = {
  opacity: number;
  scale: number;
  enter: number;
  draw: number;
  offsetY: number;
  active: boolean;
};

/** Each illustration draws its own internal paths while the camera passes it.
 * No component advances on timers; returning to a scroll position restores its frame. */
export function getFilmStationFrame(position: number, index: number): FilmStationFrame {
  const safePosition = Number.isFinite(position) ? Math.max(0, Math.min(4, position)) : 0;
  const delta = safePosition - index;
  const enter = filmEase(-1.05, -.03, delta);
  const exit = filmEase(.78, 1.50, delta);
  const proximity = Math.max(0, 1 - Math.abs(delta) / 1.35);
  return {
    opacity: clampFilm((.09 + enter * .91) * (1 - exit)),
    scale: .83 + proximity * .17,
    enter,
    draw: filmEase(-.72, .38, delta),
    offsetY: (1 - enter) * 27 - exit * 31,
    active: Math.abs(delta) < .55,
  };
}
