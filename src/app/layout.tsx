import type { Metadata } from "next";
import "./globals.css";
import "./site-shell.css";
import "./home.css";
import "./home-motion.css";
import "./site-pages.css";
import "./site-v82.css";
import "./site20.css";
import { site } from "@/lib/site";
import { shareImage } from "@/lib/seo";
import { EvaCallWidget } from "@/components/eva/EvaCallWidget";
import { Site13MediaCoordinator } from "@/components/Site13MediaCoordinator";
import { CookieNotice } from "@/components/site19/CookieNotice";
import { SiteReveal } from "@/components/SiteReveal";
import { SiteV82Motion } from "@/components/motion/SiteV82Motion";
import { SiteAnalytics } from "@/components/SiteAnalytics";
import { consentBootstrap, gaId, gtmId } from "@/lib/analytics";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "Dr. Tasks — Gestão operacional por estágios",
    template: "%s | Dr. Tasks",
  },
  description: site.description,
  applicationName: "Dr. Tasks",
  icons: { icon: [{ url: "/v82/img/icone-dr.png", type: "image/png", sizes: "256x256" }], shortcut: "/favicon.ico", apple: "/v82/img/icone-dr-apple.png" },
  keywords: ["gestão de ordens de serviço","gestão operacional por estágios","FluxOS","gestão de projetos","construção civil","manutenção","serviços técnicos","Dr. Tasks"],
  openGraph: {
    type: "website",
    locale: "pt_BR",
    url: site.url,
    siteName: "Dr. Tasks",
    title: "Dr. Tasks — Saiba o que está acontecendo em cada OS",
    description: site.description,
    images: [shareImage],
  },
  twitter: { card: "summary_large_image", title: "Dr. Tasks", description: site.description, images: [shareImage.url] },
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
  // Tags run in production only (a local `next dev` never sends visits to Google Analytics).
  const measure = process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_ANALYTICS_DEBUG === "true";
  const gtm = measure ? gtmId() : "", ga = measure ? gaId() : "";
  return (
    <html lang="pt-BR">
      <head>
        {(gtm || ga) && <script dangerouslySetInnerHTML={{ __html: consentBootstrap(ga) }} />}
        {ga && <script async src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} />}
        {gtm && <script dangerouslySetInnerHTML={{ __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(gtm)});` }} />}
      </head>
      <body>
        {gtm && <noscript><iframe src={`https://www.googletagmanager.com/ns.html?id=${gtm}`} height="0" width="0" style={{ display: "none", visibility: "hidden" }} title="Google Tag Manager" /></noscript>}
        <a className="site20-skip" data-site20-skip href="#v82-main">Ir para o conteúdo</a>
        {children}
        <Site13MediaCoordinator />
        <SiteReveal />
        <SiteV82Motion />
        <EvaCallWidget />
        <CookieNotice />
        {(gtm || ga) && <SiteAnalytics />}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </body>
    </html>
  );
}
