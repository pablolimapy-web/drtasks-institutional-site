"use client";

import { useSyncExternalStore } from "react";

/**
 * Hydration-safe replacement for `useReducedMotion` from "motion/react".
 *
 * The motion hook reads `prefers-reduced-motion` synchronously on the first
 * client render, while the server always renders as if it were `null`. Any
 * component whose markup depends on it (button labels, the step shown, which
 * nodes exist) then hydrates against different HTML: React error #418.
 *
 * Here the server snapshot (`null`) is also used while hydrating; React then
 * re-renders with the real preference right after, without a mismatch.
 * Same return type as the motion hook: `boolean | null`.
 */
const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

const getSnapshot = () => window.matchMedia(QUERY).matches;
const getServerSnapshot = () => null;

export function useReducedMotion(): boolean | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
