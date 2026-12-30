import {Header} from "@/components/Header";
import {Footer} from "@/components/Footer";
import type {Metadata} from "next";
export const metadata:Metadata={title:"Retorno da contratação",robots:{index:false,follow:false}};
export default function Page(){
  // Query strings/callbacks are NOT payment evidence. Even direct visits stay neutral.
  return <><link rel="stylesheet" href="/v82-pages/contratar.css" precedence="v82-extra"/><Header/>
    <main id="v82-main" tabIndex={-1} className="v82-extra" data-page="contratar"><section className="ct"><div className="wrap"><div className="ct-head"><h1>Retorno da contratação</h1><p>Esta página não confirma um pagamento ou a ativação de uma conta.</p></div>
      <div className="ct-box" style={{marginTop:28,maxWidth:760}}><h2>Acompanhe com a equipe do Dr. Tasks</h2><p className="ct-sub">Caso tenha concluído o pagamento, aguarde a validação pelo sistema de cobrança. Se cancelou ou o checkout expirou, confira o status antes de iniciar outro pedido.</p><div style={{display:"flex",flexWrap:"wrap",gap:12,marginTop:24}}><a className="btn btn-p" href="/contato">Falar com a equipe</a><a className="btn btn-g" href="/login">Entrar na plataforma</a><a className="btn btn-g" href="/checkout">Voltar à contratação</a></div></div>
    </div></section></main><Footer/></>;
}
