// Kept apart from site17Data so the transcripts never enter a client bundle.
import transcripts from "./site17/transcripts.json";
import type { PageSummary } from "./site13Narration";
import { site12MediaUrl, site12Reference } from "./site12Catalog";

export function editorialNarration(reference: string): PageSummary | undefined {
  const audio = site12Reference.pages.find(p => p.reference === reference)?.summaryAudio;
  const src = audio ? site12MediaUrl(audio) : undefined;
  if (!src) return undefined;
  const transcript = Object.hasOwn(transcripts, reference) ? transcripts[reference as keyof typeof transcripts] : "";
  return { src, label: "Ouvir resumo desta página", transcript };
}
