"use client";
import { useEffect, useRef } from "react";
import type { Scene, PhoneScene, KanbanData } from "@/lib/v82Pages";
import { attachCalculator, attachDesktop, attachPhone, attachVitrine, attachKanban, attachMobileCta, attachSite13Comparisons, attachSite13Flow, attachSite13Collection, attachSite13Narrations } from "./detailMotion";

export function DetailInteractions({ scenes, phone, kanban }: { scenes?: Scene[]; phone?: PhoneScene[]; kanban?: KanbanData }) {
  const marker = useRef<HTMLSpanElement>(null);
  useEffect(()=>{
    const root=marker.current?.closest<HTMLElement>("main.v82-detail"); if(!root)return;
    const dispose=[attachCalculator(root),attachVitrine(root),attachMobileCta(root),attachSite13Comparisons(root),attachSite13Flow(root),attachSite13Collection(root),attachSite13Narrations(root)];
    if(scenes)dispose.push(attachDesktop(root,scenes));
    if(phone)dispose.push(attachPhone(root,phone));
    if(kanban)dispose.push(attachKanban(root,kanban));
    return ()=>dispose.forEach(fn=>fn());
  },[scenes,phone,kanban]);
  return <span ref={marker} hidden aria-hidden="true"/>;
}
