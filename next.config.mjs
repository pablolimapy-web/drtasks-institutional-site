import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

/** @type {(phase: string) => import('next').NextConfig} */
export default function nextConfig(phase) {
  return {
    // `next dev` usa .next-dev e `next build` usa .next,
    // assim rodar o build com o dev aberto não quebra o CSS do dev.
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
    reactStrictMode: true,
    poweredByHeader: false,
    compress: true,
    async redirects() {
      return [
        { source: "/teste-gratis", destination: "/demo", permanent: false },
        { source: "/cadastro", destination: "/demo", permanent: false },
        { source: "/planos", destination: "/demo", permanent: false },
      ];
    },
  };
}
