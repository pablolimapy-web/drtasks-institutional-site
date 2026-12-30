// Map the actual recording duration onto the supplied per-scene durations.
// This keeps visual beats and explanatory audio together, including after seek.
export function locateNarration(seconds: number, duration: number, parts: readonly number[]) {
  if (!parts.length || parts.some(value => !Number.isFinite(value) || value <= 0)) {
    return { index: 0, progress: 0 };
  }
  const total = parts.reduce((sum, value) => sum + value, 0);
  let elapsed = Math.max(0, Math.min(total, Number.isFinite(seconds) ? seconds * (Number.isFinite(duration) && duration > 0 ? total / duration : 1) : 0));
  for (let index = 0; index < parts.length; index++) {
    if (elapsed < parts[index] || index === parts.length - 1) {
      return { index, progress: Math.min(1, elapsed / parts[index]) };
    }
    elapsed -= parts[index];
  }
  return { index: parts.length - 1, progress: 1 };
}
