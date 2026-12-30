import { readFileSync } from "node:fs";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

// Só ativar redirecionamentos de páginas já implementadas.
const site12 = JSON.parse(readFileSync(new URL("./src/lib/site12/reference.json", import.meta.url), "utf8"));
const referenceRedirects = site12.pages
  .filter(page => page.state === "existing")
  .map(page => ({ source: "/" + page.reference, destination: page.route, permanent: false }));

/** @type {(phase: string) => import('next').NextConfig} */
export default function nextConfig(phase) {
  return {
    // `next dev` usa .next-dev e `next build` usa .next,
    // assim rodar o build com o dev aberto não quebra o CSS do dev.
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
    reactStrictMode: true,
    poweredByHeader: false,
    compress: true,
    async headers() {
      return [{ source: "/:path*", headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ] }, { source: "/site17/downloads/:file", headers: [
        { key: "Content-Disposition", value: "attachment" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
        { key: "Content-Security-Policy", value: "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; sandbox" },
      ] }];
    },
    async redirects() {
      return [
        { source: "/teste-gratis", destination: "/demo", permanent: false },
        { source: "/cadastro", destination: "/demo", permanent: false },
        ...referenceRedirects,
      ];
    },
  };
}
