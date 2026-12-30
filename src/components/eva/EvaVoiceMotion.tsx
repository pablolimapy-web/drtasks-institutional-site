"use client";

import { useEffect, useRef, type RefObject, type CSSProperties } from "react";
import styles from "./EvaCallWidget.module.css";

/** The v82 three-layer wave, driven by the SDK's actual remote audio level. */
export function EvaVoiceWave({ volumeRef, ringing, speaking }: {
  volumeRef: RefObject<number>;
  ringing: boolean;
  speaking: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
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
      const target = motion.matches ? 0 : ringing ? .035 : speaking ? Math.max(.025, volumeRef.current) : 0;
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
  }, [volumeRef, ringing, speaking]);
  return <canvas className={styles.miniVoiceWave} ref={canvasRef} aria-hidden="true" />;
}

/** Only actual provider transcript text is revealed; never invent a greeting. */
export function EvaVoiceCaption({ text }: { text: string }) {
  return <p className={styles.miniVoiceCaption} aria-live="polite">
    {text.split(/\s+/).filter(Boolean).map((word, index) => (
      <span key={`${index}-${word}`} style={{ "--eva-word-delay": `${Math.min(index * 35, 210)}ms` } as CSSProperties}>{word}{" "}</span>
    ))}
  </p>;
}
