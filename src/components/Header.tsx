"use client";

import { normalizeWhatsAppNumber } from "@/lib/whatsappContact";
import { isolateNavigation, lockPageScroll, SITE20_MOBILE_HEADER, tabStops } from "@/lib/site20Accessibility";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { featureColumns, segmentCards, partnerCards } from "@/lib/siteV82";
import { januaryCampaignLink } from "@/lib/januaryCampaign";
import { navLogin } from "@/lib/siteNav";
import { V82Link } from "./V82Link";
import { V82Brand } from "./V82Brand";
import { PageNarration } from "./PageNarration";
import type { PageSummary } from "@/lib/site13Narration";

type Menu = "func" | "seg" | "par";
const menus: { id: Menu; label: string }[] = [
  { id: "func", label: "Funcionalidades" }, { id: "seg", label: "Segmentos" }, { id: "par", label: "Parceiros" },
];
const whatsapp = normalizeWhatsAppNumber(process.env.NEXT_PUBLIC_EVA_WHATSAPP_NUMBER);
function Chevron() { return <svg className="v82-chevron" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>; }
function Icon({ path }: { path: string }) { return <span className="v82-menu-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path}/></svg></span>; }

export type LaunchOffer = { long: string[]; short: string[] };
/** `dark`: for pages that open with a dark background. */
export function Header({ summary, offer, dark = false }: { summary?: PageSummary; offer?: LaunchOffer; dark?: boolean } = {}) {
  const campaign=januaryCampaignLink(process.env.NEXT_PUBLIC_JANUARY_CAMPAIGN_ENABLED,"menu");
  const [open, setOpen] = useState<Menu | null>(null);
  const [mobile, setMobile] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const root = useRef<HTMLElement>(null);
  const drawer = useRef<HTMLElement>(null);
  const burger = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pathname = usePathname();
  // Hover previews, explicit pointer/keyboard clicks pin the disclosure.
  const pinned = useRef<Menu | null>(null);
  function cancelClose() { if (timer.current !== null) clearTimeout(timer.current); timer.current = null; }
  function closeDesktop() { cancelClose(); pinned.current = null; setOpen(null); }
  function close() { closeDesktop(); setMobile(false); }
  function delayedClose(menu: Menu) {
    cancelClose();
    timer.current = setTimeout(() => {
      timer.current = null;
      const item = root.current?.querySelector<HTMLElement>(`[data-v82-item="${menu}"]`);
      if (pinned.current === menu || item?.matches(":focus-within")) return;
      setOpen(current => current === menu ? null : current);
    }, 150);
  }
  useEffect(() => { close(); }, [pathname]);
  useEffect(() => () => { if (timer.current !== null) clearTimeout(timer.current); }, []);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 12);
    update(); window.addEventListener("scroll", update, { passive: true });
    const mq = window.matchMedia(SITE20_MOBILE_HEADER);
    const resize = () => { close(); };
    mq.addEventListener("change", resize);
    return () => { window.removeEventListener("scroll", update); mq.removeEventListener("change", resize); };
  }, []);
  useEffect(() => {
    if (!open && !mobile) return;
    function outside(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node) && !drawer.current?.contains(e.target as Node)) close();
    }
    function focus(e: FocusEvent) {
      if (mobile || !open || !(e.target instanceof Element)) return;
      if (!root.current?.querySelector(`[data-v82-item="${open}"]`)?.contains(e.target)) closeDesktop();
    }
    function key(e: KeyboardEvent) {
      if (e.defaultPrevented || (e.target instanceof Element && e.target.closest("dialog[open], [role=dialog]"))) return;
      if (e.key === "Escape") {
        e.preventDefault();
        // Close before focusing the trigger so its focus remains visible.
        close();
        if (mobile) burger.current?.focus();
        else root.current?.querySelector<HTMLButtonElement>(`[data-v82-trigger="${open}"]`)?.focus();
        return;
      }
      if (mobile && e.key === "Tab" && root.current && drawer.current) {
        const focusable = tabStops(root.current, drawer.current);
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (!focusable.includes(document.activeElement as HTMLElement)) { e.preventDefault(); (e.shiftKey ? last : first)?.focus(); }
        else if (e.shiftKey && document.activeElement === first && last) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last && first) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", focus);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("keydown", key);
    };
  }, [open, mobile]);
  useEffect(() => {
    if (!mobile || !root.current || !drawer.current) return;
    const release = lockPageScroll();
    const restore = isolateNavigation([root.current, drawer.current]);
    drawer.current.querySelector<HTMLElement>("summary")?.focus();
    return () => { restore(); release(); };
  }, [mobile]);
  return <>
    <header ref={root} data-mobile-open={mobile} className={`v82-header${dark ? " is-dark" : ""}${scrolled ? " is-scrolled" : ""}${open || mobile ? " menu-open" : ""}`}>
      {offer && <Link className="v82-ofb" href="/planos" onClick={close}><span className="l"><b>{offer.long[0]}</b> {offer.long[1]}</span><span className="c"><b>{offer.short[0]}</b> {offer.short[1]}</span><span className="ar" aria-hidden="true">→</span></Link>}
      <div className="v82-wrap v82-header-row">
        <Link href="/" className="v82-brand" onClick={close} aria-label="Dr. Tasks, gestão de obras e manutenção. Início"><V82Brand/><small>Gestão de obras e manutenção</small></Link>
        <nav aria-label="Navegação principal" className="v82-desktop-nav">
          {menus.map(menu => <div key={menu.id} data-v82-item={menu.id} className="v82-nav-item">
            <button type="button" data-v82-trigger={menu.id} className="v82-nv" aria-controls={`v82-menu-${menu.id}`} aria-expanded={open === menu.id}
              onPointerEnter={e => {
                if (e.pointerType !== "mouse") return;
                const focused = document.activeElement?.closest(".v82-mega");
                if (focused && focused.id !== `v82-menu-${menu.id}`) return;
                cancelClose();
                if (pinned.current !== menu.id) pinned.current = null;
                setOpen(menu.id);
              }}
              onPointerLeave={e => { if (e.pointerType === "mouse") delayedClose(menu.id); }}
              onClick={e => {
                cancelClose();
                if (open === menu.id && (pinned.current === menu.id || e.detail === 0)) closeDesktop();
                else { pinned.current = menu.id; setOpen(menu.id); }
              }}>{menu.label}<Chevron/></button>
            <div id={`v82-menu-${menu.id}`} role="region" aria-label={menu.label} hidden={open !== menu.id} className="v82-mega" onPointerEnter={cancelClose} onPointerLeave={e => { if (e.pointerType === "mouse") delayedClose(menu.id); }}>
        {menu.id === "func" ? <div className="v82-wrap v82-grid v82-grid5">{featureColumns.map(column => <div key={column[0].title} className="v82-mcol">{column.map(group => <section key={group.title}><h4><Icon path={group.icon}/>{group.title}</h4><ul>{group.links.map((link, i) => <li key={i}><V82Link reference={link.reference} onNavigate={close}>{link.label}</V82Link></li>)}</ul></section>)}</div>)}</div>
          : <div className={`v82-wrap v82-grid ${menu.id === "seg" ? "v82-grid4" : "v82-grid3"}`}>{(menu.id === "seg" ? segmentCards : partnerCards).map(card => <V82Link key={card.reference} reference={card.reference} className="v82-mcard" onNavigate={close}><Icon path={card.icon}/><span><b>{card.label}</b><small>{card.description}</small></span></V82Link>)}<V82Link className="v82-mall" reference={menu.id === "seg" ? "#para-quem" : "parceiros.html#inscricao"} onNavigate={close}>{menu.id === "seg" ? "Ver para quem é o Dr. Tasks →" : "Quero ser parceiro →"}</V82Link></div>}
            </div>
          </div>)}
          <V82Link reference="ia.html" className="v82-nv" onNavigate={close}>IA</V82Link>
          <V82Link reference="precos.html" className="v82-nv" onNavigate={close}>Preço</V82Link>
        </nav>
        <div className="v82-right">
          <Link className="v82-login" href={navLogin.href} onClick={close}>{navLogin.label}</Link>
          {whatsapp ? <a className="v82-wa" aria-label="Falar no WhatsApp" href={`https://wa.me/${whatsapp}?text=${encodeURIComponent("Olá! Quero conhecer o Dr. Tasks.")}`} target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.4-4A8 8 0 1 1 20 11.5zM9.3 9.2c.3 2.1 1.8 3.8 3.9 4.5l1.3-1.2 1.5.7"/></svg><span>WhatsApp</span></a> : <Link className="v82-wa" href="/contato" onClick={close}>Contato</Link>}
          {summary && <PageNarration key={summary.src} summary={summary} />}
          <Link className="v82-cta" href="/demo" onClick={close}>Solicite uma demonstração</Link>
          <button ref={burger} className="v82-burger" type="button" aria-controls="v82-drawer" aria-expanded={mobile} aria-label={mobile ? "Fechar menu" : "Abrir menu"} onClick={() => { closeDesktop(); setMobile(v => !v); }}><span/><span/></button>
        </div>
      </div>
    </header>
    <nav ref={drawer} className="v82-drawer" id="v82-drawer" hidden={!mobile} aria-label="Navegação móvel">
      <div className="v82-dr-in">
        <details><summary>Funcionalidades<Chevron/></summary>{featureColumns.flat().map(group => <section key={group.title}><p className="v82-dh">{group.title}</p>{group.links.map((link, i) => <V82Link key={i} reference={link.reference} onNavigate={close}>{link.label}</V82Link>)}</section>)}</details>
        {[{ label: "Segmentos", cards: segmentCards }, { label: "Parceiros", cards: partnerCards }].map(group => <details key={group.label}><summary>{group.label}<Chevron/></summary>{group.cards.map(card => <V82Link key={card.reference} reference={card.reference} onNavigate={close}>{card.label}</V82Link>)}</details>)}
        <V82Link className="v82-dl" reference="ia.html" onNavigate={close}>Inteligência artificial</V82Link>
        <V82Link className="v82-dl" reference="#como-funciona" onNavigate={close}>Antes e depois</V82Link>
        <V82Link className="v82-dl" reference="precos.html" onNavigate={close}>Preço</V82Link>
        <V82Link className="v82-dl" reference="blog.html" onNavigate={close}>Blog</V82Link>
        <V82Link className="v82-dl" reference="materiais-gratuitos.html" onNavigate={close}>Materiais gratuitos</V82Link>
        <V82Link className="v82-dl" reference="podcast.html" onNavigate={close}>Podcast</V82Link>
        {campaign&&<a className="v82-dl" href={campaign} onClick={close}>Condições de janeiro</a>}
        {whatsapp ? <a className="v82-dl" href={`https://wa.me/${whatsapp}?text=${encodeURIComponent("Olá! Quero conhecer o Dr. Tasks.")}`} target="_blank" rel="noopener noreferrer" onClick={close}>WhatsApp</a> : <Link className="v82-dl" href="/contato" onClick={close}>Contato</Link>}
        <Link className="v82-dl" href={navLogin.href} onClick={close}>Entrar</Link>
        <Link className="v82-cta" href="/demo" onClick={close}>Solicite uma demonstração</Link>
      </div>
    </nav>
  </>;
}
