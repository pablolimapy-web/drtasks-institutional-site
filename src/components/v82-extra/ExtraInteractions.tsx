"use client";
import { useEffect, useRef } from "react";
import { attachExtra } from "./extraMotion";

export function ExtraInteractions({ page }: { page: string }) {
  const marker=useRef<HTMLSpanElement>(null);
  useEffect(()=>{const root=marker.current?.closest<HTMLElement>("main.v82-extra");if(root)return attachExtra(root,page);},[page]);
  return <span ref={marker} hidden aria-hidden="true"/>;
}
