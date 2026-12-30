import Link from "next/link";
import { footerGroups } from "@/lib/siteV82";
import { V82Link } from "./V82Link";
import { V82Brand } from "./V82Brand";

const socials = [
  { label: "Instagram", text: "@drtasksbr", href: "https://www.instagram.com/drtasksbr/" },
  { label: "Facebook", text: "Facebook", href: "https://www.facebook.com/profile.php?id=61571812235950" },
  { label: "LinkedIn", text: "LinkedIn", href: "https://www.linkedin.com/company/drtasks/" },
  { label: "TikTok", text: "TikTok", href: "https://www.tiktok.com/@DrTasksBr" },
  { label: "YouTube", text: "YouTube", href: "https://www.youtube.com/@DrTasksBr" },
  { label: "X", text: "X", href: "https://x.com/DrTasksBr" },
];
function SocialIcon({ label }: { label: string }) {
  if (["X", "LinkedIn", "TikTok"].includes(label)) return null;
  if (label === "Facebook") return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8.2v3h2.5V21z"/></svg>;
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{label === "Instagram" ? <><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/></> : <><rect x="3" y="5" width="18" height="14" rx="4"/><path d="M10.5 9.5v5l4.5-2.5z" fill="currentColor"/></>}</svg>;
}
export function Footer() {
  return <footer className="v82-footer"><div className="v82-wrap v82-footer-inner">
    <nav className="v82-ft-map" aria-label="Páginas do site">{footerGroups.map(group => <div key={group.title}><p className="v82-ft-h">{group.title}</p><ul>{group.links.map((link, i) => <li key={i}><V82Link reference={link.reference}>{link.label}</V82Link></li>)}</ul></div>)}</nav>
    <Link href="/" aria-label="Dr. Tasks — início"><V82Brand pill/></Link><span>© {new Date().getFullYear()} Dr. Tasks</span>
    <div className="v82-soc" aria-label="Redes sociais">{socials.map(social => <a key={social.label} href={social.href} target="_blank" rel="noopener noreferrer" aria-label={`Dr. Tasks no ${social.label}`}><SocialIcon label={social.label}/>{social.text}</a>)}</div>
    <nav className="v82-legal" aria-label="Informações legais"><Link href="/privacidade">Privacidade</Link><Link href="/termos">Termos</Link><Link href="/cookies">Cookies</Link><Link href="/contato">Contato</Link></nav>
  </div></footer>;
}
