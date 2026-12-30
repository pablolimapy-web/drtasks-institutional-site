import { V82ExtraPage, extraMetadata } from "@/components/v82-extra/V82ExtraPage";
import page from "@/lib/v82-extra/ia.json";
import { site } from "@/lib/site";
export const metadata = extraMetadata(page);

// Structured data of the v82 prototype: breadcrumb and the FAQ shown on the page.
const jsonLd = [
  {"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[
    {"@type":"ListItem","position":1,"name":"Dr. Tasks","item":new URL("/",site.url).href},
    {"@type":"ListItem","position":2,"name":"Inteligência artificial","item":new URL(page.path,site.url).href}]},
  {"@context":"https://schema.org","@type":"FAQPage","mainEntity":page.faq.map(f=>({"@type":"Question","name":f.q,"acceptedAnswer":{"@type":"Answer","text":f.a}}))},
];
export default function Page(){ return <>
  <V82ExtraPage page={page}/>
  <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(jsonLd).replace(/</g,"\\u003c")}}/>
</>; }
