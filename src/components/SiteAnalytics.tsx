"use client";
import {useEffect} from "react";
import {classifyClick,trackEvent} from "@/lib/analytics";

// Click measurement for the actions that matter (WhatsApp, demonstration, plans, login).
// Page views come from GA4 itself, including client-side navigation (browser history changes).
export function SiteAnalytics(){
  useEffect(()=>{
    const onClick=(event:MouseEvent)=>{
      const link=(event.target as Element|null)?.closest?.("a[href]");
      if(!(link instanceof HTMLAnchorElement))return;
      const name=classifyClick(link.href,window.location.origin);
      if(!name)return;
      const label=(link.getAttribute("aria-label")||link.textContent||"").replace(/\s+/g," ").trim().slice(0,80);
      trackEvent(name,{link_text:label,link_url:link.href.split("?")[0],page_path:window.location.pathname});
    };
    document.addEventListener("click",onClick,{capture:true});
    return()=>document.removeEventListener("click",onClick,{capture:true});
  },[]);
  return null;
}
