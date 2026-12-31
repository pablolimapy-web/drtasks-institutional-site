import type { Metadata } from "next";

// Cover image for shared links (WhatsApp, LinkedIn, Facebook, X). 1200×630, from the v82 prototype.
export const shareImage = { url: "/v82/img/og-drtasks.jpg", width: 1200, height: 630, alt: "Dr. Tasks — gestão de obras e manutenção" };

export function createPageMetadata(
  title: string,
  description: string,
  path: string,
): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "pt_BR",
      siteName: "Dr. Tasks",
      title,
      description,
      url: path,
      images: [shareImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [shareImage.url],
    },
  };
}
