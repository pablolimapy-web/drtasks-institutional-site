// Server-owned catalog from the SITE12 reference. Pass only the current summary to the header.
import data from "./site13/narrations.json";

export type PageSummary = { src: string; label: string; transcript: string };

export function pageSummary(key: string): PageSummary | undefined {
  if (!Object.hasOwn(data, key)) return undefined;
  return data[key as keyof typeof data];
}
