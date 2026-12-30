import { notFound } from "next/navigation";
import { createPageMetadata } from "@/lib/seo";
import { findV82Page, v82Slugs } from "@/lib/v82Pages";
import { V82DetailPage } from "@/components/v82-details/V82DetailPage";

export const dynamicParams = false;
export function generateStaticParams() { return v82Slugs("funcionalidades"); }
type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const page = findV82Page(`/funcionalidades/${slug}`);
  if (!page) notFound();
  return createPageMetadata(page.title, page.description, page.path);
}
export default async function Page({ params }: Props) {
  const { slug } = await params;
  const page = findV82Page(`/funcionalidades/${slug}`);
  if (!page) notFound();
  return <V82DetailPage page={page}/>;
}
