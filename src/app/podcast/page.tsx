import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PodcastCatalog } from "@/components/site18/PodcastCatalog";
import { createPageMetadata } from "@/lib/seo";
import { podcastEpisodes } from "@/lib/site18Data";
import { podcastChannels } from "@/lib/site18Podcast";
import "@/components/site18/podcast.css";

const title = "Podcast Dr. Tasks Entrevista: Engenharia sem filtro";
const description = "Personagens da construção civil conversam com EVA, a inteligência artificial do Dr. Tasks, sobre gestão de obras, finanças, compras e tecnologia.";
const meta = createPageMetadata(title, description, "/podcast");
const cover = podcastEpisodes.find(e => e.slug === "rdo")!.coverUrl;
export const metadata = {
  ...meta,
  openGraph: { ...meta.openGraph, images: [{url: cover}] },
  twitter: { ...meta.twitter, images: [cover] },
};

export default function PodcastPage() {
  return <>
    <Header dark />
    <main id="v82-main" tabIndex={-1} className="site18-podcast">
      <section className="p18-hero">
        <div className="p18-wrap">
          <nav className="p18-crumb" aria-label="Localização"><Link href="/">Início</Link><span aria-hidden="true">›</span><Link href="/blog">Conteúdo</Link><span aria-hidden="true">›</span><span>Podcast</span></nav>
          <div className="p18-hero-grid">
            <div>
              <span className="p18-eyebrow">Dr. Tasks Entrevista</span>
              <h1>Engenharia <span>sem filtro.</span></h1>
              <p>De um lado, quem vive a obra. Do outro, EVA, a inteligência artificial do Dr. Tasks. A cada episódio, uma personagem da construção civil conversa com a EVA sobre os problemas de quem trabalha e gere uma obra.</p>
              <div className="p18-actions"><a className="p18-button p18-primary" href="#temporadas">Explorar temporadas ↓</a><a className="p18-button p18-outline" href={podcastChannels[0].href} target="_blank" rel="noopener noreferrer">Nosso canal ↗</a></div>
            </div>
            <figure className="p18-scene"><img src={cover} alt="Cenário fictício do podcast: Mestre Zé e EVA em uma entrevista no canteiro de obras" width={1400} height={788} fetchPriority="high"/><figcaption><span>Mestre Zé · Pedreiro</span><span>EVA · Inteligência artificial</span></figcaption></figure>
          </div>
          <div className="p18-platforms"><span>Acompanhe o projeto nos canais oficiais</span><div>{podcastChannels.map(channel => <a key={channel.label} href={channel.href} target="_blank" rel="noopener noreferrer">{channel.label} ↗</a>)}</div></div>
        </div>
      </section>
      <div className="p18-wrap p18-body">
        <PodcastCatalog episodes={podcastEpisodes}/>
        <section className="p18-format">
          <img src={podcastEpisodes.find(e => e.slug === "ia")!.coverUrl} alt="EVA e Camila, personagens de IA, no cenário de entrevista" loading="lazy" width={1400} height={788}/>
          <div><span className="p18-kicker">O formato</span><h2>Quem pergunta conhece a obra. Quem responde é IA.</h2><p>O Dr. Tasks Entrevista propõe um diálogo entre a realidade da construção civil e a tecnologia. Em uma sala dentro do canteiro, cada episódio apresenta um novo convidado, o tema no monitor e um momento diferente da obra ao fundo.</p><div className="p18-people"><div><strong>O convidado da vez</strong><span>Um personagem de IA representa uma profissão da construção civil.</span></div><div><strong>EVA</strong><span>A personagem de inteligência artificial explica alternativas.</span></div></div><p className="p18-note">Personagens e cenários fictícios criados com IA.</p></div>
        </section>
        <section className="p18-resources"><h2>Leve a conversa para a prática.</h2><p>Explore os conteúdos e ferramentas do Dr. Tasks para aplicar o que aprender.</p><div><Link href="/materiais-gratuitos"><strong>Materiais gratuitos</strong><span>Guias, modelos e planilhas para construtoras. →</span></Link><Link href="/blog"><strong>Blog Dr. Tasks</strong><span>Conteúdos sobre gestão, finanças e tecnologia. →</span></Link></div></section>
      </div>
      <section className="p18-closing"><div className="p18-wrap"><div><h2>Da conversa à gestão de verdade.</h2><p>Conheça o sistema Dr. Tasks e veja como organizar sua operação.</p></div><div className="p18-actions"><Link className="p18-button p18-primary" href="/demo">Solicitar demonstração ↗</Link><a className="p18-button p18-outline" href={podcastChannels[1].href} target="_blank" rel="noopener noreferrer">Sugerir uma pauta no Instagram ↗</a></div></div></section>
    </main>
    <Footer/>
  </>;
}
