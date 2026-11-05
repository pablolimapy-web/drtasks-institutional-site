/**
 * Animated vector highlights traced from public/hero/drtasks-background-fiel.svg.
 * These are the SAME paths as the editable source, not new illustrative curves.
 * The faithful still image stays underneath; this layer carries only highlights.
 * Animations run in CSS, not in a second JavaScript render loop.
 */

const fanLines = [
  "M 230.0 854.0 C 440.0 644.0 1030.0 260.0 1697 100.0",
  "M 239.6 846.3 C 441.4 627.2 1035.0 279.8 1697 138.4",
  "M 249.2 838.6 C 442.9 610.4 1040.1 299.6 1697 176.8",
  "M 262.0 828.4 C 444.8 588.0 1046.8 326.0 1697 228.0",
  "M 274.8 818.2 C 446.7 565.6 1053.5 352.4 1697 279.2",
  "M 287.6 807.9 C 448.6 543.2 1060.2 378.8 1697 330.4",
  "M 300.4 797.7 C 450.6 520.8 1067.0 405.2 1697 381.6",
] as const;

const mainWave = "M -35 876 C 283 881 414 709 700 615 C 977 524 1364 403 1712 409";
const lowerWave = "M -30 849 C 268 835 474 724 782 678 C 1169 620 1406 667 1714 754";
const upperWave = "M -45 618 C 140 430 330 384 554 389 C 772 394 913 440 1073 431";
const reflection = "M 48 468 C 220 413 412 383 595 383";

export function HeroSvgHighlights({ className }: { className: string }) {
  return (
    <svg
      className={className}
      data-hero-vector-motion="true"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1672 941"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      {/* A low-contrast animated fan follows the original editable beam paths. */}
      <g data-hero-ribbon-field="true" fill="none" strokeLinecap="round">
        {fanLines.map((d, index) => (
          <path
            key={d}
            d={d}
            stroke={index % 2 ? "#5cc9ff" : "#b0eeff"}
            strokeWidth={index % 3 === 0 ? 1.65 : 1.05}
            opacity={index % 2 ? 0.34 : 0.48}
            data-hero-beam-line="true"
            style={{ animationDelay: `${index * -1.2}s`, animationDuration: `${9 + (index % 4) * 1.6}s` }}
          />
        ))}
      </g>

      {/* A few luminous strokes, exactly coincident with paths in the SVG. */}
      <g fill="none" strokeLinecap="round" data-hero-wave-layer="true">
        <path d={mainWave} stroke="#00a6ff" strokeWidth="14" opacity=".11" data-hero-breathe="true" />
        <path d={mainWave} stroke="#61d8ff" strokeWidth="3.1" opacity=".28" data-hero-breathe="true" />
        <path d={lowerWave} stroke="#168aff" strokeWidth="7" opacity=".12" data-hero-breathe="true" />
        <path d={lowerWave} stroke="#73d5ff" strokeWidth="1.7" opacity=".22" data-hero-breathe="true" />
        <path d={upperWave} stroke="#75ccff" strokeWidth="2.1" opacity=".17" data-hero-breathe="true" />
      </g>

      {/* Narrow white-blue sparks TRAVEL along the curves, including when scroll is idle. */}
      <g fill="none" strokeLinecap="round">
        <path d={mainWave} pathLength={1000} stroke="#e5ffff" strokeWidth="4.5" strokeDasharray="52 948" data-hero-light-sweep="primary" />
        <path d={mainWave} pathLength={1000} stroke="#7eeaff" strokeWidth="12" strokeDasharray="60 940" opacity=".28" data-hero-light-sweep="halo" />
        <path d={lowerWave} pathLength={1000} stroke="#d1faff" strokeWidth="3.2" strokeDasharray="48 952" data-hero-light-sweep="secondary" />
        <path d={upperWave} pathLength={1000} stroke="#b4ecff" strokeWidth="2.4" strokeDasharray="55 945" data-hero-light-sweep="tertiary" />
        <path d={reflection} pathLength={1000} stroke="#e5ffff" strokeWidth="2.6" strokeDasharray="85 915" data-hero-light-sweep="reflection" />
      </g>

      {/* Small local gleams use simple opacity/scale: no blur on the whole hero. */}
      <g data-hero-gleam="one" transform="translate(595 383)">
        <circle r="9" fill="#49c7ff" opacity=".16" />
        <circle r="2.5" fill="#c5f5ff" opacity=".72" />
      </g>
      <g data-hero-gleam="two" transform="translate(1073 431)">
        <circle r="8" fill="#49c7ff" opacity=".13" />
        <circle r="2.2" fill="#c5f5ff" opacity=".7" />
      </g>
    </svg>
  );
}
