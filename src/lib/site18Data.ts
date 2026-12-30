import source from "./site12/editorial.json";
import details from "./site18/episode-details.json";
import clips from "./site18/clips.json";
import { site12ExistingRoute, site12MediaUrl } from "./site12Catalog";
import type { Episode } from "./site18Podcast";

export const podcastEpisodes: Episode[] = source.episodes.map(e => {
  const info = details[e.slug as keyof typeof details];
  const clip = clips[e.slug as keyof typeof clips];
  const coverUrl = site12MediaUrl(e.cover);
  if (!info || !clip || !coverUrl) throw new Error("SITE18: episódio incompleto: " + e.slug);
  return {
    slug: e.slug, number: e.number, season: e.season, guest: e.guest, role: e.role,
    category: e.category, title: e.title, description: e.description, coverUrl,
    audioUrl: "/site18/podcast/" + e.slug + ".mp3", durationSeconds: clip.durationSeconds,
    partial: e.partial, ...info,
    relatedUrl: e.relatedReference ? site12ExistingRoute(e.relatedReference) ?? null : null,
  };
});
