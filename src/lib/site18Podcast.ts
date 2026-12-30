export type Episode = {
  slug: string; number: number; season: number; guest: string; role: string;
  category: string; title: string; description: string; coverUrl: string;
  audioUrl: string; durationSeconds: number; partial: boolean; special: boolean;
  coverHeadline: string; topics: string[]; openingQuestion: string; relatedUrl: string | null;
};

export const podcastChannels = [
  { label: "YouTube", href: "https://www.youtube.com/@DrTasksBr" },
  { label: "Instagram", href: "https://www.instagram.com/drtasksbr/" },
  { label: "TikTok", href: "https://www.tiktok.com/@DrTasksBr" },
] as const;
export const seasons = [1, 2, 3] as const;
export const episodeCategories = ["IA e tecnologia", "Gestão de obras", "Finanças", "Compras", "Licitações"] as const;

export function normalizePodcastText(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}
export function filterEpisodes(episodes: readonly Episode[], season: number, category: string, query: string): Episode[] {
  const terms = normalizePodcastText(query).split(/\s+/).filter(Boolean);
  return episodes.filter(e => {
    if (e.season !== season || (category && category !== e.category)) return false;
    const searchable = normalizePodcastText([e.title, e.category, e.description, e.guest, e.role, e.coverHeadline,
      e.partial ? "prévia" : "", e.special ? "especial de encerramento" : "", ...e.topics].join(" "));
    return terms.every(term => searchable.includes(term));
  });
}
export function episodeFromHash(episodes: readonly Episode[], hash: string): Episode | null {
  if (!hash.startsWith("#episodio=")) return null;
  const slug = hash.slice("#episodio=".length);
  return episodes.find(e => e.slug === slug) ?? null;
}
export function episodeHash(slug: string): string {
  return "#episodio=" + encodeURIComponent(slug);
}
export function formatEpisodeDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return Math.floor(total / 60) + ":" + String(total % 60).padStart(2, "0");
}
export function episodeReference(episode: Episode, url: string): string {
  return `Dr. Tasks Entrevista | Temporada ${episode.season} · EP. ${String(episode.number).padStart(2, "0")} — ${episode.title} | ${episode.guest} (${episode.role}, personagem fictício de IA) | ${episode.partial ? "Prévia em áudio" : "Episódio em áudio"} | ${url}`;
}
