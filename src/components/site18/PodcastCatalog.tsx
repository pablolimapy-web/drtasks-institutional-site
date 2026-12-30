"use client";

import { lockPageScroll } from "@/lib/site20Accessibility";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { episodeCategories, episodeFromHash, episodeHash, episodeReference, filterEpisodes, formatEpisodeDuration, podcastChannels, seasons, type Episode } from "@/lib/site18Podcast";

function PlayIcon() {
  return <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>;
}

function EpisodePlayer({ episode }: { episode: Episode }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [status,setStatus] = useState("");
  const [failed,setFailed] = useState(false);
  useEffect(() => {
    const player = audio.current;
    return () => player?.pause();
  }, []);
  function toggle() {
    const player = audio.current;
    if (!player) return;
    if (!player.paused) { player.pause(); return; }
    if (failed) { player.load(); setFailed(false); }
    setStatus("");
    void player.play().catch(() => setStatus("Não foi possível iniciar o áudio. Tente novamente pelo controle."));
  }
  return <div className="p18-player">
    <div className="p18-player-art">
      <img src={episode.coverUrl} alt={`EVA e ${episode.guest} no cenário fictício do podcast`} width={1400} height={788}/>
      <div className="p18-player-caption"><span>{episode.partial ? "Prévia em áudio" : "Episódio em áudio"}</span><span>{formatEpisodeDuration(episode.durationSeconds)}</span></div>
      <button type="button" className="p18-big-play" aria-label={playing ? "Pausar episódio" : "Reproduzir episódio"} onClick={toggle}>
        {playing ? <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg> : <PlayIcon/>}
      </button>
    </div>
    {/* A physically separate MP3 makes native seek/replay incapable of reaching another episode.
        The shared site media coordinator uses data-site13-audio to prevent overlap with EVA or narration. */}
    <audio ref={audio} src={episode.audioUrl} data-site13-audio="podcast" controls preload="none" aria-label={`Áudio: ${episode.title}`}
      onPlay={() => {setPlaying(true);setFailed(false);setStatus("");}}
      onPause={() => setPlaying(false)}
      onEnded={() => {setPlaying(false);setStatus(episode.partial ? "Prévia encerrada. O episódio completo será publicado em breve." : "Episódio encerrado.");}}
      onError={() => {setPlaying(false);setFailed(true);setStatus("Não foi possível carregar o áudio. Tente novamente.");}}/>
    {status && <p className="p18-player-status" role="status">{status}</p>}
    {episode.partial && <p className="p18-player-status">Esta é a prévia fornecida do episódio. A versão completa ainda não está disponível.</p>}
  </div>;
}

export function PodcastCatalog({ episodes }: { episodes: Episode[] }) {
  const [season,setSeason] = useState<number>(1);
  const [category,setCategory] = useState("");
  const [query,setQuery] = useState("");
  const [active,setActive] = useState<Episode|null>(null);
  const [copyStatus,setCopyStatus] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const restore = useRef<HTMLElement|null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const tabRefs = useRef<(HTMLButtonElement|null)[]>([]);
  const filtered = useMemo(() => filterEpisodes(episodes,season,category,query),[episodes,season,category,query]);
  const available = episodes.some(e => e.season === season);

  function selectSeason(n: number, focus = false) {
    setSeason(n); setCategory(""); setQuery("");
    if (focus) tabRefs.current[seasons.indexOf(n as typeof seasons[number])]?.focus();
  }
  function clearFilters() { setQuery(""); setCategory(""); search.current?.focus(); }
  function openEpisode(e: Episode, trigger: HTMLElement) {
    restore.current = trigger;
    setCopyStatus(""); setActive(e);
    history.replaceState(history.state,"",episodeHash(e.slug));
  }
  function finishClose() {
    dialog.current?.querySelector("audio")?.pause();
    setActive(null); setCopyStatus("");
    if (episodeFromHash(episodes,location.hash)) history.replaceState(history.state,"",location.pathname+location.search);
    if (restore.current?.isConnected) restore.current.focus();
    else tabRefs.current[0]?.focus();
    restore.current = null;
  }
  useEffect(() => {
    const syncHash = () => {
      const e = episodeFromHash(episodes,location.hash);
      if (e) {setSeason(e.season);setQuery("");setCategory("");setCopyStatus("");setActive(e);}
      else if (dialog.current?.open) dialog.current.close();
    };
    syncHash(); window.addEventListener("hashchange",syncHash);
    return () => window.removeEventListener("hashchange",syncHash);
  }, [episodes]);
  useEffect(() => {
    if (!active) return;
    const el = dialog.current;
    if (!el) return;
    if (!el.open) { el.showModal(); closeButton.current?.focus(); }
    return lockPageScroll();
  }, [active]);
  async function copyEpisode(e: Episode) {
    const url = new URL(location.pathname + location.search + episodeHash(e.slug),location.origin).href;
    const reference = episodeReference(e,url);
    try { await navigator.clipboard.writeText(reference); setCopyStatus("Referência copiada."); }
    catch { setCopyStatus(reference); }
  }
  return <section className="p18-library" id="temporadas" aria-labelledby="p18-library-title">
    <div className="p18-library-head"><div><h2 id="p18-library-title">Temporadas e episódios</h2><p>Escolha uma temporada e explore as conversas de quem vive a obra.</p></div></div>
    <div className="p18-tabs" role="tablist" aria-label="Temporadas">
      {seasons.map((n,i) => <button key={n} ref={el => {tabRefs.current[i]=el;}} id={`p18-season-${n}`} type="button" role="tab" aria-selected={season===n} aria-controls="p18-season-panel" tabIndex={season===n?0:-1}
        onClick={() => selectSeason(n)}
        onKeyDown={event => {
          const next = event.key==="ArrowRight" ? (i+1)%seasons.length : event.key==="ArrowLeft" ? (i+seasons.length-1)%seasons.length : event.key==="Home" ? 0 : event.key==="End" ? seasons.length-1 : -1;
          if(next>=0){event.preventDefault();selectSeason(seasons[next],true);}
        }}><strong>Temporada {n}</strong><span>{n===1 ? `${episodes.filter(e=>e.season===n).length} episódios` : "Em breve"}</span></button>)}
    </div>
    <div role="tabpanel" id="p18-season-panel" aria-labelledby={`p18-season-${season}`}>
      {available ? <>
        <div className="p18-season-heading"><h3>Temporada {season}</h3><span role="status">{filtered.length} {filtered.length===1 ? "episódio" : "episódios"}</span></div>
        <div className="p18-filters">
          <div className="p18-chips" role="group" aria-label="Categorias">{["",...episodeCategories].map(c => <button key={c} type="button" aria-pressed={category===c} onClick={() => setCategory(c)}>{c||"Todos"}</button>)}</div>
          <label className="p18-search"><span>Buscar episódios</span><input ref={search} type="search" value={query} maxLength={160} placeholder="Ex.: orçamento ou Renata" onChange={event=>setQuery(event.target.value)}/></label>
        </div>
        {!filtered.length && <div className="p18-empty"><h3>Nenhum episódio encontrado.</h3><p>Experimente outro assunto ou limpe os filtros.</p><button className="p18-button p18-primary" type="button" onClick={clearFilters}>Limpar filtros</button></div>}
        <div className="p18-grid">{filtered.map(e => <article className={`p18-card${e.special?" p18-special":""}`} key={e.slug}>
          <button className="p18-thumb" type="button" onClick={event => openEpisode(e,event.currentTarget)} aria-label={`Abrir episódio ${e.number}: ${e.title}`}>
            <img src={e.coverUrl} alt="" loading="lazy" width={1400} height={788}/>
            <span className="p18-num">EPISÓDIO {String(e.number).padStart(2,"0")}</span>
            <span className="p18-media-tag">{e.partial?"Prévia em áudio":e.special?"Especial":"Em áudio"}</span>
            <span className="p18-thumb-play"><PlayIcon/></span>
          </button>
          <div className="p18-card-body"><div className="p18-meta">{e.category} · {formatEpisodeDuration(e.durationSeconds)}{e.special?" · Encerramento":""}</div><h3>{e.title}</h3><p className="p18-guest"><strong>{e.guest}</strong> · {e.role}</p><p>{e.description}</p><button type="button" className="p18-open" onClick={event => openEpisode(e,event.currentTarget)}>Abrir episódio <span aria-hidden="true">→</span></button></div>
        </article>)}</div>
      </> : <div className="p18-upcoming"><img src={episodes.find(e=>e.slug==="rdo")?.coverUrl} alt="" loading="lazy"/><div><span>Temporada {season}</span><h3>Em breve.</h3><p>Novas conversas estão em preparação. Enquanto isso, explore a primeira temporada.</p><button type="button" className="p18-button p18-primary" onClick={()=>selectSeason(1,true)}>Ver temporada 1 →</button></div></div>}
    </div>
    <dialog ref={dialog} className="p18-dialog" aria-labelledby="p18-episode-title" onClose={finishClose} onClick={event=>{if(event.target===event.currentTarget) event.currentTarget.close();}}>
      {active && <div className="p18-dialog-content">
        <div className="p18-dialog-top"><span>Temporada {active.season} · Episódio {String(active.number).padStart(2,"0")}</span><button ref={closeButton} type="button" className="p18-close" onClick={()=>dialog.current?.close()} aria-label="Fechar episódio">×</button></div>
        <EpisodePlayer key={active.slug} episode={active}/>
        <div className="p18-detail"><p className="p18-kicker">{active.category}{active.special?" · Especial de encerramento":""}</p><h2 id="p18-episode-title">{active.title}</h2><p>{active.description}</p><p className="p18-detail-guest"><strong>{active.guest}</strong> · {active.role} · Personagem de IA</p>
          <h3>O que vamos discutir</h3><ol className="p18-topics">{active.topics.map(topic=><li key={topic}>{topic}</li>)}</ol>
          <h3>Pergunta de abertura</h3><blockquote>{active.openingQuestion}</blockquote>
          <div className="p18-detail-actions">{active.relatedUrl&&<Link className="p18-button p18-primary" href={active.relatedUrl} onClick={()=>dialog.current?.close()}>Conheça o módulo relacionado ↗</Link>}<a className="p18-button p18-secondary" href={podcastChannels[0].href} target="_blank" rel="noopener noreferrer">Canal no YouTube ↗</a><button type="button" className="p18-button p18-secondary" onClick={()=>void copyEpisode(active)}>Copiar referência da pauta</button></div>
          {copyStatus&&<p role="status" className="p18-copy-status">{copyStatus}</p>}
          <p className="p18-note">Personagens e cenários fictícios criados com IA.</p>
        </div>
      </div>}
    </dialog>
  </section>;
}
