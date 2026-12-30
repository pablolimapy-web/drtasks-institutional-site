export function V82Brand({ pill = false }: { pill?: boolean }) {
  return <span className={`v82-logo${pill ? " v82-logo-pill" : ""}`} aria-label="Dr. Tasks"><b>Dr.</b><span>Tasks</span></span>;
}
