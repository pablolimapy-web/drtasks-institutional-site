"use client";

import { useEffect } from "react";

export function Site13MediaCoordinator() {
  useEffect(() => {
    let evaVoiceActive = false;
    function pauseNarrations(except?: HTMLMediaElement) {
      document.querySelectorAll<HTMLAudioElement>("audio[data-site13-audio]").forEach(audio => {
        if (audio !== except && !audio.paused) audio.pause();
      });
    }
    function onPlay(event: Event) {
      const player = event.target;
      if (!(player instanceof HTMLMediaElement) || player.muted || player.volume === 0) return;
      if (evaVoiceActive && player.matches("audio[data-site13-audio], .v82-home video, main.v82-detail video, main.site17 video")) {
        player.pause();
        return;
      }
      pauseNarrations(player);
      // Never play a recorded narration over another visible audio/video player.
      if (player.matches("audio[data-site13-audio]")) {
        document.querySelectorAll<HTMLMediaElement>(".v82-home video, main.v82-detail video, main.site17 video").forEach(media => {
          if (media !== player && !media.muted && !media.paused) media.pause();
        });
      }
    }
    // A player started muted can become audible without another play event.
    function onVolumeChange(event: Event) {
      const player = event.target;
      if (player instanceof HTMLMediaElement && !player.paused &&
        player.matches("audio[data-site13-audio], .v82-home video, main.v82-detail video, main.site17 video")) onPlay(event);
    }
    function onHidden() { if (document.hidden) pauseNarrations(); }
    function stop() { pauseNarrations(); }
    function onEvaVoice(event: Event) {
      evaVoiceActive = (event as CustomEvent<boolean>).detail === true;
      if (!evaVoiceActive) return;
      pauseNarrations();
      document.querySelectorAll<HTMLVideoElement>(".v82-home video, main.v82-detail video, main.site17 video").forEach(media => {
        if (!media.muted && !media.paused) media.pause();
      });
    }
    document.addEventListener("play", onPlay, true);
    document.addEventListener("volumechange", onVolumeChange, true);
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("pagehide", stop);
    window.addEventListener("site13:pause-narration", stop);
    window.addEventListener("site16:eva-voice", onEvaVoice);
    return () => {
      pauseNarrations();
      document.removeEventListener("play", onPlay, true);
      document.removeEventListener("volumechange", onVolumeChange, true);
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("pagehide", stop);
      window.removeEventListener("site13:pause-narration", stop);
      window.removeEventListener("site16:eva-voice", onEvaVoice);
    };
  }, []);
  return null;
}
