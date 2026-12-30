"use client";

import { useEffect, useRef, useState } from "react";
import type { PageSummary } from "@/lib/site13Narration";

export function PageNarration({ summary }: { summary: PageSummary }) {
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const audio = useRef<HTMLAudioElement>(null);

  function close(restoreFocus = false) {
    audio.current?.pause();
    setOpen(false);
    if (restoreFocus) button.current?.focus();
  }

  useEffect(() => {
    const player = audio.current;
    if (!player) return;
    const onPlay = () => { setPlaying(true); setFailed(false); };
    const onPause = () => setPlaying(false);
    const onError = () => { setFailed(true); setPlaying(false); };
    const hide = () => { if (document.hidden) player.pause(); };
    player.addEventListener("play", onPlay);
    player.addEventListener("pause", onPause);
    player.addEventListener("ended", onPause);
    player.addEventListener("error", onError);
    document.addEventListener("visibilitychange", hide);
    return () => {
      player.removeEventListener("play", onPlay);
      player.removeEventListener("pause", onPause);
      player.removeEventListener("ended", onPause);
      player.removeEventListener("error", onError);
      document.removeEventListener("visibilitychange", hide);
      player.pause();
    };
  }, [summary.src]);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) close();
    };
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
    };
  }, [open]);

  return <div ref={root} className="site13-page-narration"
    onKeyDown={event => {
      if (open && event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(true); }
    }}
    onBlur={event => { if (open && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close(); }}>
    <button ref={button} className="site13-summary-trigger" type="button" aria-label={summary.label}
      title={playing ? "Parar a narração" : summary.label} aria-controls="site13-page-summary" aria-expanded={open} aria-pressed={playing}
      onClick={() => {
        if (open) { close(); return; }
        setOpen(true);
        // Only an explicit user gesture starts narration. Failure leaves the accessible player available.
        void audio.current?.play().catch(() => setFailed(true));
      }}>
      {playing ? (
        <svg className="site13-speaker-stop" width="19" height="19" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <rect x="6" y="6" width="12" height="12" rx="2.5"/>
        </svg>
      ) : (
        <svg className="site13-speaker-on" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/>
          <path className="site13-sound-wave-one" d="M15.5 9a4.2 4.2 0 0 1 0 6"/>
          <path className="site13-sound-wave-two" d="M18.2 6.5a8 8 0 0 1 0 11"/>
        </svg>
      )}
    </button>
    <div id="site13-page-summary" className="site13-summary-panel" hidden={!open}>
      <div className="site13-summary-heading"><strong>{summary.label}</strong><button type="button" aria-label="Fechar narração" onClick={() => close(true)}>×</button></div>
      <audio ref={audio} data-site13-audio="summary" src={summary.src} preload="none" controls aria-label={summary.label}/>
      {failed && <p role="status">Não foi possível iniciar o áudio. Tente reproduzir novamente pelo controle.</p>}
      {summary.transcript && <details><summary>Ler transcrição</summary><p>{summary.transcript}</p></details>}
    </div>
  </div>;
}
