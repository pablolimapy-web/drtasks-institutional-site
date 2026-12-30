"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { initialRevealState } from "@/lib/site20Accessibility";

export function SiteReveal() {
  const pathname = usePathname();

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const nodes = Array.from(document.querySelectorAll<HTMLElement>("[data-site-reveal]"));
    let observer: IntersectionObserver | undefined;
    const show = (node: HTMLElement) => {
      node.setAttribute("data-site-reveal-state", "visible");
      observer?.unobserve(node);
    };
    const showAll = () => nodes.forEach(show);
    const reduce = () => { if (media.matches) {showAll(); observer?.disconnect();} };
    const focus = (event: FocusEvent) => {
      // Nested reveals and tab/skip navigation must never leave focused content transparent.
      if (!(event.target instanceof Element)) return;
      nodes.forEach(node => { if (node.contains(event.target as Node)) show(node); });
    };
    if (media.matches || typeof IntersectionObserver === "undefined") {
      showAll();
      return;
    }
    try {
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) show(entry.target as HTMLElement);
      }, { threshold: 0 });
      for (const node of nodes) {
        if (node.getAttribute("data-site-reveal-state") === "visible") continue;
        const state = initialRevealState(node.getBoundingClientRect().top, window.innerHeight);
        node.setAttribute("data-site-reveal-state", state);
        if (state === "pending") observer.observe(node);
      }
    } catch {
      observer?.disconnect(); showAll();
    }
    media.addEventListener("change", reduce);
    document.addEventListener("focusin", focus);
    return () => {
      observer?.disconnect();
      showAll();
      media.removeEventListener("change", reduce);
      document.removeEventListener("focusin", focus);
    };
  }, [pathname]);

  return null;
}
