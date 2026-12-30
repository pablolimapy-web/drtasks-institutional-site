import {Header} from "@/components/Header";
import {Footer} from "@/components/Footer";
import {CookiePreferences} from "@/components/site19/CookieNotice";
import {createPageMetadata} from "@/lib/seo";

export const metadata={...createPageMetadata("Preferências de navegação","Conheça e gerencie as preferências do site institucional do Dr. Tasks.","/cookies"),robots:{index:false,follow:true}};
export default function Page(){
  return <><Header/><main id="v82-main" tabIndex={-1} className="s19-cookie-page"><div className="s19-cookie-wrap"><h1>Preferências de cookies e armazenamento</h1><p>Confira as categorias usadas nesta versão do site. Você também pode gerenciar o armazenamento nas configurações do navegador.</p><CookiePreferences/></div></main><Footer/></>;
}
