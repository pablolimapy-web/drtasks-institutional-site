// Repository-owned metadata extracted from the reference. Use on the server
// for future editorial routes; do not import the entire catalog into a client island.
import reference from "./site12/reference.json";
import editorial from "./site12/editorial.json";
import manifest from "../../scripts/site12-assets.json";

type AssetEntry = { target: string; sha256: string; bytes: number };
const assets: Readonly<Record<string, AssetEntry>> = manifest.assets;

export const site12Reference = reference;
export const site12Editorial = editorial;

export function site12MediaUrl(name: string): string | undefined {
  if (!Object.hasOwn(assets, name)) return undefined;
  return "/" + assets[name].target;
}

// Availability is deliberately distinct from desired editorial URLs.
export function site12ExistingRoute(referenceName: string): string | undefined {
  const page = reference.pages.find(item => item.reference === referenceName && item.state === "existing");
  return page?.route ?? undefined;
}

export function site12Article(slug: string) {
  return editorial.articles.find(article => article.slug === slug);
}
export function site12Material(slug: string) {
  return editorial.materials.find(material => material.slug === slug);
}
export function site12Episode(slug: string) {
  return editorial.episodes.find(episode => episode.slug === slug);
}
