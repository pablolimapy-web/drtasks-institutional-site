"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { gsap } from "gsap";
import { isolateNavigation, lockPageScroll, tabStops } from "@/lib/site20Accessibility";
import { formatPhone, leadErrors, leadMessage, type LeadFields } from "@/lib/pricingLead";
import { trackEvent } from "@/lib/analytics";

// The two dialogs of the v82 prototype precos.html (#dm and #xi). The filled form registers the lead in
// /api/leads; WhatsApp stays as an optional shortcut to continue the conversation.
type Kind = "demo" | "exit";
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const EXIT_SEEN = "drt_exit";
const X = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>;
const Check = <svg className="okc" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="36"/><path d="M24 41l11 11 21-23"/></svg>;
const Arrow = <span className="arr">→</span>;

export function PricingDialogs({ whatsapp }: { whatsapp: string }) {
  const [open, setOpen] = useState<Kind | null>(null);
  const [plan, setPlan] = useState("");
  const current = useRef<Kind | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const show = useCallback((kind: Kind) => {
    if (current.current) return;
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    current.current = kind; setOpen(kind);
  }, []);
  const closed = useCallback(() => { current.current = null; setOpen(null); }, []);
  // Runs after the closed dialog has released the rest of the page (its cleanup comes first).
  useEffect(() => {
    if (open) return;
    const back = opener.current; opener.current = null;
    if (back?.isConnected && back.getClientRects().length) back.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    const life = new AbortController();
    document.addEventListener("click", e => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href="/demo"]') : null;
      if (!link) return;
      e.preventDefault();
      const name = link.closest(".pz-pl")?.querySelector("h3")?.textContent?.trim() ?? "";
      const annual = document.querySelector('.pz-tg button[data-c="a"]')?.getAttribute("aria-pressed") !== "false";
      setPlan(name === "Essencial" ? `${name} · ${annual ? "anual" : "mensal"}` : name);
      show("demo");
    }, { capture: true, signal: life.signal });
    const direct = window.location.hash === "#demo" ? window.setTimeout(() => show("demo"), 600) : 0;
    // Exit offer: once per session, when the mouse leaves through the top after 6 seconds.
    const armed = Date.now() + 6000;
    if (window.matchMedia("(pointer:fine)").matches) document.addEventListener("mouseout", e => {
      if (e.relatedTarget || e.clientY > 12 || Date.now() < armed || current.current) return;
      if (document.querySelector("dialog[open], .v82-drawer:not([hidden]), [data-site20-eva-mini]")) return;
      try { if (sessionStorage.getItem(EXIT_SEEN)) return; sessionStorage.setItem(EXIT_SEEN, "1"); } catch { return; }
      show("exit");
    }, { signal: life.signal });
    return () => { life.abort(); window.clearTimeout(direct); };
  }, [show, whatsapp]);

  if (!open) return null;
  return open === "demo" ? <DemoDialog plan={plan} whatsapp={whatsapp} onClosed={closed}/> : <ExitDialog whatsapp={whatsapp} onClosed={closed}/>;
}

function useDialog(kind: Kind, onClosed: () => void) {
  const root = useRef<HTMLDivElement>(null);
  const leaving = useRef(false);
  const close = useCallback(() => {
    const el = root.current;
    if (!el || leaving.current) return;
    leaving.current = true;
    if (still()) { onClosed(); return; }
    const card = el.children[1], bg = el.children[0], demo = kind === "demo";
    gsap.to(card, { y: demo ? 30 : -20, opacity: 0, duration: demo ? .3 : .25, ease: "power2.in" });
    gsap.to(bg, { opacity: 0, duration: demo ? .3 : .25, onComplete: onClosed });
  }, [kind, onClosed]);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    leaving.current = false;
    const release = lockPageScroll(), restore = isolateNavigation([el]);
    const context = gsap.context(() => {
      if (still()) return;
      const [bg, card] = Array.from(el.children);
      gsap.fromTo(bg, { opacity: 0 }, { opacity: 1, duration: kind === "demo" ? .4 : .35 });
      if (kind === "demo") {
        gsap.fromTo(card, { y: 40, scale: .96, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: .7, ease: "expo.out" });
        gsap.fromTo(el.querySelectorAll(".dm-side>*,.dm-main form>*,.dm-g>*"), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: .6, stagger: .03, ease: "expo.out", delay: .1 });
      } else gsap.fromTo(card, { y: -40, scale: .95, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: .7, ease: "expo.out" });
    }, el);
    const focus = window.setTimeout(() => el.querySelector<HTMLElement>('input[name="nome"]')?.focus({ preventScroll: true }), 120);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key !== "Tab") return;
      const stops = tabStops(el), first = stops[0], last = stops[stops.length - 1], at = document.activeElement as HTMLElement;
      if (!stops.includes(at) || (e.shiftKey ? at === first : at === last)) { e.preventDefault(); (e.shiftKey ? last : first)?.focus(); }
    };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); window.clearTimeout(focus); context.revert(); restore(); release(); };
  }, [kind, close]);
  return { root, close };
}

function useLead(whatsapp: string, plan: string, needsCompany: boolean) {
  const [values, setValues] = useState<LeadFields>({ nome: "", email: "", whats: "", empresa: "" });
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof LeadFields | "lgpd", string>>>({});
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState("");
  const shownAt = useRef(0);
  useEffect(() => { shownAt.current = Date.now(); }, []);
  const link = whatsapp ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(leadMessage(values, plan))}` : "";
  const check = (name: keyof LeadFields, next = values) => setErrors(e => ({ ...e, [name]: leadErrors(next, needsCompany)[name] }));
  const field = (name: keyof LeadFields) => ({
    name, value: values[name], "aria-invalid": Boolean(errors[name]),
    onChange: (e: { target: HTMLInputElement }) => {
      const next = { ...values, [name]: name === "whats" ? formatPhone(e.target.value) : e.target.value };
      setValues(next); if (errors[name]) check(name, next);
    },
    onBlur: () => { if (values[name]) check(name); },
  });
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending) return;
    const form = e.currentTarget, found: typeof errors = leadErrors(values, needsCompany);
    if (!consent) found.lgpd = "Marque a concordância para continuar.";
    setErrors(found); setFailure("");
    const first = (["nome", "email", "whats", "empresa", "lgpd"] as const).find(name => found[name]);
    if (first) { form.querySelector<HTMLInputElement>(`input[name="${first}"]`)?.focus(); return; }
    setSending(true);
    try {
      const response = await fetch("/api/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        name: values.nome, email: values.email, whatsapp: values.whats, company: values.empresa, consent: true, kind: "demo",
        page: window.location.pathname, message: plan ? `Plano de interesse: ${plan}` : "", elapsedMs: Date.now() - shownAt.current,
      }) });
      const body = await response.json().catch(() => ({})) as { accepted?: boolean; error?: string };
      if (response.ok && body.accepted) { setSent(true); trackEvent("generate_lead", { form_kind: needsCompany ? "pricing_demo" : "pricing_exit", form_page: window.location.pathname }); }
      else setFailure(body.error ?? "Confira os campos e tente de novo.");
    } catch { setFailure("Sem conexão no momento. Tente de novo em instantes."); }
    finally { setSending(false); }
  }
  return { values, consent, setConsent, errors, link, sent, sending, failure, field, submit };
}

function Field({ label, error, full, children }: { label: string; error?: string; full?: boolean; children: ReactNode }) {
  return <label className={`f${full ? " full" : ""}${error ? " bad" : ""}`}><span>{label}</span>{children}<em role={error ? "alert" : undefined}>{error}</em></label>;
}
function Ready({ className, name, link, onClose }: { className: string; name: string; link: string; onClose: () => void }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { title.current?.focus(); }, []);
  return <div className={`${className} go`}>{Check}
    <h2 tabIndex={-1} ref={title}>Pedido recebido.</h2>
    <p>Obrigado, <b>{name}</b>. A equipe chama você no WhatsApp para marcar o horário da demonstração.</p>
    {link && <a className="btn btn-p" href={link} target="_blank" rel="noopener noreferrer">Adiantar pelo WhatsApp {Arrow}</a>}
    <button className="btn btn-g" type="button" onClick={onClose}>Voltar ao site</button>
  </div>;
}

function DemoDialog({ plan, whatsapp, onClosed }: { plan: string; whatsapp: string; onClosed: () => void }) {
  const { root, close } = useDialog("demo", onClosed);
  const lead = useLead(whatsapp, plan, true);
  return <div className="dm" id="dm" ref={root}>
    <div className="dm-bg" onClick={close}/>
    <div className="dm-card" data-lenis-prevent role="dialog" aria-modal="true" aria-labelledby={lead.sent ? undefined : "dm-t"} aria-label={lead.sent ? "Pedido recebido" : undefined}>
      <button className="dm-x" type="button" aria-label="Fechar" onClick={close}>{X}</button>
      <aside className="dm-side">
        <span className="logo pill"><b>Dr.</b><span>Tasks</span></span>
        <h3>Veja o Dr. Tasks funcionando.</h3>
        <ul><li>Demonstração guiada, ao vivo</li><li>Com quem usa o sistema numa construtora</li><li>Tire suas dúvidas sobre a sua operação</li></ul>
        <p>Feito dentro de uma construtora com mais de mil obras executadas.</p>
      </aside>
      <div className="dm-main">
        {lead.sent ? <Ready className="dm-ok" name={lead.values.nome.trim().split(/\s+/)[0]} link={lead.link} onClose={close}/> : <form noValidate onSubmit={e => void lead.submit(e)}>
          {plan && <p className="dm-plan">Plano escolhido: <b>{plan}</b></p>}
          <h2 id="dm-t">Solicite uma demonstração</h2>
          <p className="dm-sub">A equipe chama no WhatsApp para marcar o horário. Sem compromisso.</p>
          <p className="dm-of"><b>Oferta de lançamento:</b> quem contrata ganha a implantação e 2 meses grátis.</p>
          <div className="dm-g">
            <Field label="Nome" error={lead.errors.nome} full><input {...lead.field("nome")} autoComplete="name" required placeholder="Seu nome"/></Field>
            <Field label="E-mail" error={lead.errors.email} full><input {...lead.field("email")} type="email" inputMode="email" autoComplete="email" required placeholder="voce@empresa.com.br"/></Field>
            <Field label="WhatsApp" error={lead.errors.whats}><input {...lead.field("whats")} type="tel" inputMode="tel" autoComplete="tel" required placeholder="(43) 90000-0000"/></Field>
            <Field label="Empresa" error={lead.errors.empresa}><input {...lead.field("empresa")} autoComplete="organization" required placeholder="Nome da construtora"/></Field>
          </div>
          <label className="ck"><input type="checkbox" name="lgpd" required checked={lead.consent} onChange={e => lead.setConsent(e.target.checked)}/><i/><span>Concordo com o uso dos meus dados para o contato, conforme a <a href="/privacidade" target="_blank" rel="noopener noreferrer">Política de Privacidade</a>.</span></label>
          <em className="ck-er" role="status">{lead.consent ? "" : lead.errors.lgpd}</em>
          <button className="btn btn-p dm-go" type="submit" disabled={lead.sending}>{lead.sending ? "Enviando…" : <>Quero agendar {Arrow}</>}</button>
          {lead.failure && <p className="ck-er" role="alert">{lead.failure}</p>}
        </form>}
      </div>
    </div>
  </div>;
}

function ExitDialog({ whatsapp, onClosed }: { whatsapp: string; onClosed: () => void }) {
  const { root, close } = useDialog("exit", onClosed);
  const lead = useLead(whatsapp, "", false);
  return <div className="xi" id="xi" ref={root}>
    <div className="xi-bg" onClick={close}/>
    <div className="xi-card" role="dialog" aria-modal="true" aria-labelledby="xi-t" data-lenis-prevent>
      <button className="dm-x" type="button" aria-label="Fechar" onClick={close}>{X}</button>
      <div className="xi-top"><span className="xi-badge">Oferta de lançamento</span>
        <h2 id="xi-t">Antes de sair: veja o sistema <em>funcionando</em>.</h2>
        <p>Deixe seu contato e marcamos uma demonstração ao vivo. Quem contrata ganha a <b>implantação</b> e <b>2 meses grátis</b>. Leva 20 segundos.</p></div>
      {lead.sent ? <Ready className="xi-ok" name={lead.values.nome.trim().split(/\s+/)[0]} link={lead.link} onClose={close}/> : <form id="xiForm" noValidate onSubmit={e => void lead.submit(e)}>
        <Field label="Nome" error={lead.errors.nome}><input {...lead.field("nome")} autoComplete="name" placeholder="Seu nome"/></Field>
        <Field label="E-mail" error={lead.errors.email}><input {...lead.field("email")} type="email" inputMode="email" autoComplete="email" placeholder="voce@empresa.com.br"/></Field>
        <Field label="WhatsApp" error={lead.errors.whats}><input {...lead.field("whats")} type="tel" inputMode="tel" autoComplete="tel" placeholder="(43) 90000-0000"/></Field>
        <label className="ck"><input type="checkbox" name="lgpd" checked={lead.consent} onChange={e => lead.setConsent(e.target.checked)}/><i/><span>Concordo com o uso dos meus dados para o contato, conforme a <a href="/privacidade" target="_blank" rel="noopener noreferrer">Política de Privacidade</a>.</span></label>
        <em className="ck-er" role="status">{lead.consent ? "" : lead.errors.lgpd}</em>
        <button className="btn btn-p" type="submit" disabled={lead.sending}>{lead.sending ? "Enviando…" : <>Quero agendar {Arrow}</>}</button>
        {lead.failure && <p className="ck-er" role="alert">{lead.failure}</p>}
        <button className="xi-no" type="button" onClick={close}>Agora não</button>
      </form>}
    </div>
  </div>;
}
