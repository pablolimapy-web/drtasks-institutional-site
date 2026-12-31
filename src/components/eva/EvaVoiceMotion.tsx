"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/** The v82 three-layer wave: the SDK's real remote level in a call, the prototype's speech curve while text is revealed. */
export function EvaVoiceWave({ volumeRef, ringing, speaking, reading = false }: {
  volumeRef: RefObject<number>;
  ringing: boolean;
  speaking: boolean;
  reading?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mode = useRef({ ringing, speaking, reading });
  useEffect(() => { mode.current = { ringing, speaking, reading }; }, [ringing, speaking, reading]);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let level = 0;
    const draw = (ts: number) => {
      frame = 0;
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const t = ts / 1000;
      const { ringing, speaking, reading } = mode.current;
      const target = motion.matches ? .045 : ringing ? .1 : speaking ? Math.max(.025, volumeRef.current)
        : reading ? .35 + .65 * Math.abs(Math.sin(t * 5.1) * Math.sin(t * 1.7 + 1) + .25 * Math.sin(t * 11)) : .045;
      level += (target - level) * .14;
      if (w > 0 && h > 0) {
        const layers = [
          { color: "rgba(147,197,253,.95)", width: 2.2, gain: 1, phase: 0 },
          { color: "rgba(96,165,250,.6)", width: 1.6, gain: .62, phase: 1.3 },
          { color: "rgba(255,255,255,.35)", width: 1.2, gain: .38, phase: 2.6 },
        ];
        layers.forEach(({ color, width, gain, phase }, i) => {
          ctx.beginPath();
          for (let x = 0; x <= w; x += 3) {
            const u = x / w;
            const envelope = Math.pow(Math.sin(Math.PI * u), 1.6);
            const y = h / 2 + Math.sin(u * (7 + i * 2.2) + t * (2.2 + i * .7) + phase) * envelope * level * gain * h * .42;
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.stroke();
        });
      }
      if (!motion.matches && !document.hidden) frame = requestAnimationFrame(draw);
    };
    const refresh = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      if (!document.hidden) draw(performance.now());
    };
    const observer = new ResizeObserver(() => { if (motion.matches) refresh(); });
    observer.observe(canvas);
    motion.addEventListener("change", refresh);
    document.addEventListener("visibilitychange", refresh);
    refresh();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      motion.removeEventListener("change", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [volumeRef]);
  return <canvas className="eva-wave" ref={canvasRef} aria-hidden="true" />;
}

/**
 * Caption revealed word by word, 210 ms each as in the prototype. Only text it receives is shown.
 * A growing live transcript continues from the words already on screen instead of starting over.
 */
export function EvaVoiceCaption({ text, me, onReading }: { text: string; me?: string; onReading?: (reading: boolean) => void }) {
  const words = text.split(/\s+/).filter(Boolean);
  const [shown, setShown] = useState(0);
  const shownRef = useRef(0);
  const previous = useRef<string[]>([]);
  const report = useRef(onReading);
  useEffect(() => { report.current = onReading; }, [onReading]);
  useEffect(() => {
    const next = text.split(/\s+/).filter(Boolean);
    let same = 0;
    while (same < next.length && next[same] === previous.current[same]) same++;
    previous.current = next;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { shownRef.current = next.length; setShown(next.length); if (next.length) report.current?.(false); return; }
    let count = Math.min(shownRef.current, same);
    const show = (value: number) => { shownRef.current = value; setShown(value); };
    show(count);
    if (!next.length) return;
    report.current?.(true);
    const timer = window.setInterval(() => {
      count += 1;
      show(count);
      if (count >= next.length) { window.clearInterval(timer); report.current?.(false); }
    }, 210);
    return () => window.clearInterval(timer);
  }, [text]);
  return <p className="eva-say" aria-live="polite">
    {me && <span className="me on">Você: {me}</span>}
    {words.map((word, index) => <span key={index} className={index < shown ? "on" : undefined}>{word}{" "}</span>)}
  </p>;
}
