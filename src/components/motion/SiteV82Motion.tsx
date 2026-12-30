"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { gsap } from "gsap";
import { attachV82Reveal } from "./v82Reveal";
import { attachDirectionalHeader, attachSmoothScroll, loadLenis } from "./v82Scroll";
import "./v82-motion.css";

export function SiteV82Motion() {
  const pathname = usePathname();
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const desktop = window.matchMedia("(min-width: 1101px) and (pointer: fine)");
    let generation = 0;
    let dispose: (() => void)[] = [];
    let frame = 0;
    const stop = () => {generation++; cancelAnimationFrame(frame); dispose.splice(0).reverse().forEach(fn => fn());};
    const start = () => {
      stop();
      if (reduced.matches) return;
      const token = generation;
      frame = requestAnimationFrame(() => {
        if(token !== generation) return;
        gsap.registerPlugin(ScrollTrigger);
        const root = document.querySelector<HTMLElement>(".v82-home, main.v82-detail, main.v82-extra");
        if(root) dispose.push(attachV82Reveal(root));
        const header = document.querySelector<HTMLElement>(".v82-header");
        if(header) dispose.push(attachDirectionalHeader(header));
        // Use the exact original Lenis browser bundle, without a remote CDN.
        void loadLenis().then(Lenis => {
          if(token !== generation || reduced.matches) return;
          dispose.push(attachSmoothScroll(Lenis, () => ScrollTrigger.update()));
          ScrollTrigger.refresh();
        }).catch(() => { /* native scroll remains available on load failure */ });
      });
    };
    start();
    reduced.addEventListener("change",start);
    desktop.addEventListener("change",start);
    return () => {reduced.removeEventListener("change",start); desktop.removeEventListener("change",start); stop();};
  }, [pathname]);
  return null;
}
