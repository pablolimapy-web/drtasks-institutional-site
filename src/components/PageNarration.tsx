"use client";

import { useEffect, useRef, useState } from "react";
import type { PageSummary } from "@/lib/site13Narration";

export function PageNarration({ summary }: { summary: PageSummary }) {
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const audio = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    const player = audio.current;
    if (!player) return;
    const onPlay = () => { setPlaying(true); setFailed(false); };
    const onPause = () => setPlaying(false);
    const onError = () => { setFailed(true); setPlaying(false); };
    const hide = () => { if (document.hidden) player.pause(); };
    // The /ia demo announces its own voice with this event; only one narration at a time.
    const other = (event: Event) => { if ((event as CustomEvent).detail !== "topo") player.pause(); };
    player.addEventListener("play", onPlay);
    player.addEventListener("pause", onPause);
    player.addEventListener("ended", onPause);
    player.addEventListener("error", onError);
    document.addEventListener("visibilitychange", hide);
    document.addEventListener("drt-audio", other);
    return () => {
      player.removeEventListener("play", onPlay);
      player.removeEventListener("pause", onPause);
      player.removeEventListener("ended", onPause);
      player.removeEventListener("error", onError);
      document.removeEventListener("visibilitychange", hide);
      document.removeEventListener("drt-audio", other);
      player.pause();
    };
  }, [summary.src]);

  // The transcript is independent of the audio: closing it never stops the narration.
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setOpen(false); toggle.current?.focus(); }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const label = playing ? "Parar o áudio" : summary.label;
  return <div ref={root} className="site13-page-narration">
    <button className="site13-summary-trigger" type="button" aria-label={label} title={label} aria-pressed={playing}
      onClick={() => {
        if (playing) { audio.current?.pause(); return; }
        document.dispatchEvent(new CustomEvent("drt-audio", { detail: "topo" }));
        if (audio.current) audio.current.currentTime = 0;
        // Only an explicit user gesture starts narration. A pause while loading rejects with AbortError.
        void audio.current?.play().catch(error => { if (error?.name !== "AbortError") setFailed(true); });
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
    <audio ref={audio} data-site13-audio="summary" src={summary.src} preload="none"/>
    {summary.transcript && <>
      <button ref={toggle} className="site13-transcript-toggle" type="button" aria-label="Ler a transcrição do áudio" title="Ler a transcrição do áudio"
        aria-controls="site13-page-transcript" aria-expanded={open} onClick={() => setOpen(value => !value)}><span aria-hidden="true">Aa</span></button>
      <div id="site13-page-transcript" className="site13-summary-transcript" role="region" aria-label="Transcrição do áudio" tabIndex={0} hidden={!open}>
        <b>Transcrição do áudio</b><p>{summary.transcript}</p>
      </div>
    </>}
    {failed && <p className="site13-audio-error" role="status">Não foi possível tocar o áudio. Tente de novo.</p>}
  </div>;
}
