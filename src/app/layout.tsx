import type { Metadata } from "next";
import "./globals.css";
import "./site-shell.css";
import "./home.css";
import "./home-motion.css";
import "./site-pages.css";
import "./site-v82.css";
import "./site20.css";
import { site } from "@/lib/site";
import { EvaCallWidget } from "@/components/eva/EvaCallWidget";
import { Site13MediaCoordinator } from "@/components/Site13MediaCoordinator";
import { CookieNotice } from "@/components/site19/CookieNotice";
import { SiteReveal } from "@/components/SiteReveal";
import { SiteV82Motion } from "@/components/motion/SiteV82Motion";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "Dr. Tasks — Gestão operacional por estágios",
    template: "%s | Dr. Tasks",
  },
  description: site.description,
  applicationName: "Dr. Tasks",
  icons: { icon: "/v82/img/favicon.svg", apple: "/v82/img/apple-touch-icon.png" },
  keywords: ["gestão de ordens de serviço","gestão operacional por estágios","FluxOS","gestão de projetos","construção civil","manutenção","serviços técnicos","Dr. Tasks"],
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: site.url,
    siteName: "Dr. Tasks",
    title: "Dr. Tasks — Saiba o que está acontecendo em cada OS",
    description: site.description,
  },
  twitter: { card: "summary_large_image", title: "Dr. Tasks", description: site.description },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Dr. Tasks",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    description: site.description,
    url: site.url,
  };
  return (
    <html lang="pt-BR">
      <body>
        <a className="site20-skip" data-site20-skip href="#v82-main">Ir para o conteúdo</a>
        {children}
        <Site13MediaCoordinator />
        <SiteReveal />
        <SiteV82Motion />
        <EvaCallWidget />
        <CookieNotice />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </body>
    </html>
  );
}
