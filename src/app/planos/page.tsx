import { V82ExtraPage, extraMetadata } from "@/components/v82-extra/V82ExtraPage";
import { PricingDialogs } from "@/components/v82-extra/PricingDialogs";
import { normalizeWhatsAppNumber } from "@/lib/whatsappContact";
import { hireLink } from "@/lib/pricingLead";
import page from "@/lib/v82-extra/precos.json";
export const metadata = extraMetadata(page);

const whatsapp = normalizeWhatsAppNumber(process.env.NEXT_PUBLIC_EVA_WHATSAPP_NUMBER);
const channel = whatsapp ? `https://wa.me/${whatsapp}?text=${encodeURIComponent("Olá! Quero conhecer o Dr. Tasks.")}` : "/contato";
// "Contrate agora" goes to WhatsApp; precosMotion swaps the link when the visitor changes the period.
const hire = `href="${hireLink(whatsapp, "a")}" data-a="${hireLink(whatsapp, "a")}" data-m="${hireLink(whatsapp, "m")}"${whatsapp ? ' target="_blank" rel="noopener noreferrer"' : ""}`;
const content = { ...page, html: page.html.replaceAll('href="#whatsapp"', `href="${channel}"`).replaceAll('href="/checkout#a"', hire) };
const jsonLd = {"@context":"https://schema.org","@type":"FAQPage","mainEntity":page.faq.map(f=>({"@type":"Question","name":f.q,"acceptedAnswer":{"@type":"Answer","text":f.a}}))};

export default function Page(){ return <>
  <V82ExtraPage page={content} offer={page.offer}><PricingDialogs whatsapp={whatsapp}/></V82ExtraPage>
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(jsonLd).replace(/</g,"\\u003c")}}/>
</>; }
