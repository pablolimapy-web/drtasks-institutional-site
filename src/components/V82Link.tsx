import Link from "next/link";
import type { ReactNode } from "react";
import { resolveV82 } from "@/lib/siteV82";

// No broken links or pretend destinations while individual pages are being ported.
export function V82Link({ reference, children, className, onNavigate }: {
  reference: string; children: ReactNode; className?: string; onNavigate?: () => void;
}) {
  const href = resolveV82(reference);
  return href ? <Link href={href} className={className} onClick={onNavigate}>{children}</Link>
    : <span className={className} aria-disabled="true" title="Página ainda não publicada">{children}<small className="v82-pending">Em breve</small></span>;
}
