import {Header} from "@/components/Header";
import {Footer} from "@/components/Footer";
import {CheckoutForm} from "@/components/commercial/CheckoutForm";
import {publicCheckout} from "@/lib/site15Checkout";
import {createPageMetadata} from "@/lib/seo";

export const dynamic="force-dynamic";
export const runtime="nodejs";
export const metadata={...createPageMetadata("Contratar o Essencial","Escolha o período e os módulos do Dr. Tasks.","/checkout"),robots:{ index: false, follow: false }};
export default function Page(){
  return <>
    <link rel="stylesheet" href="/v82-pages/contratar.css" precedence="v82-extra"/>
    <Header/>
    <main id="v82-main" tabIndex={-1} className="v82-extra" data-page="contratar"><CheckoutForm offer={publicCheckout()}/></main>
    <Footer/>
  </>;
}
