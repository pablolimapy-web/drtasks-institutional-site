import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { v82Pages } from "@/lib/v82Pages";
import { site17Routes } from "@/lib/site17Data";
import { publishedRoutes } from "@/lib/productArchitecture";

// Legacy public content remains reachable, but authentication is not indexed.
// Every URL is built from site.url, the same base as the canonical links (metadataBase), so both always match.
export default function sitemap(): MetadataRoute.Sitemap {
  const excluded = new Set(["/login"]);
  const paths = new Set([...publishedRoutes.filter(path => !excluded.has(path)), "/ia", "/planos", "/privacidade", "/termos", ...v82Pages.map(page => page.path), ...site17Routes, "/podcast"]);
  return [...paths].map(path => ({
    url: new URL(path, site.url).href,
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : path === "/demo" ? 0.9 : 0.6,
  }));
}
