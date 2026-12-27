import type { Ref } from "react";

/**
 * Weihnachtsmann im Schlitten mit vier Rentieren als leuchtender
 * Scherenschnitt in Warmweiß und Gold. Eigene Zeichnung, fliegt nach
 * rechts oben. Position und Sichtbarkeit steuert NewYearFireworks.tsx,
 * hier laufen nur Galopp und Schlittenschaukeln (CSS, pausiert am Boden).
 */

const FILL = "url(#ny-santa-fill)";
const CUT = "#0a1f4d"; // Schnittlinien in der Farbe des Himmels

const DEER = [
  { x: 146, y: 66, delay: 0 },
  { x: 204, y: 60, delay: -0.13 },
  { x: 262, y: 54, delay: -0.26 },
  { x: 320, y: 48, delay: -0.39 },
];

function Reindeer({ x, y, delay }: { x: number; y: number; delay: number }) {
  const style = { animationDelay: `${delay}s` };
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="ny-deer" style={style}>
        <path
          className="ny-legs-hind"
          style={style}
          d="M-15 2 L-23 6 L-32 3.5 M-11 3 L-19 9 L-29 10.5"
          fill="none"
          stroke={FILL}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          className="ny-legs-front"
          style={style}
          d="M16 0 L23 6.5 L30.5 5 M11.5 2.5 L17.5 9.5 L25.5 11.5"
          fill="none"
          stroke={FILL}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          fill={FILL}
          d="M-22 -4 C-22 -9 -14 -11 -4 -10.5 C4 -10 10 -10.5 14 -13 C17 -16 19 -21 22 -24 C24 -26 27 -26 29 -24 L35.5 -20.5 C37 -19.5 36.5 -17.5 34.5 -17.5 L29.5 -17.5 C26 -17 24 -15 22.5 -12 C21 -9 20 -5 18 -2 C14 3 4 4.5 -6 4 C-14 3.5 -20 2 -22 -1 Z M-21.5 -6 C-24.5 -8 -26.5 -10.5 -27.5 -12.5 C-24.5 -11.5 -22.5 -10 -20.5 -8 Z M24.5 -24 L20.5 -27.5 L26.5 -25 Z"
        />
        <path
          d="M25 -25 C23.5 -31 20.5 -35 16 -38 M22.6 -31.2 L24.6 -36 M19.6 -34.6 L20.4 -39.4 M27.2 -25.4 C27.4 -30.8 25.6 -35.2 21.8 -38.8 M26.6 -30.6 L29.4 -34.6"
          fill="none"
          stroke={FILL}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path d="M15.5 -12.5 C17.5 -10 19.5 -8.8 22 -9" fill="none" stroke={CUT} strokeWidth="1.3" />
      </g>
    </g>
  );
}

export default function SantaSleigh({ ref }: { ref: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} className="ny-santa" aria-hidden="true">
      <svg viewBox="0 0 360 110" focusable="false">
        <defs>
          <linearGradient id="ny-santa-fill" gradientUnits="userSpaceOnUse" x1="0" y1="-40" x2="0" y2="50">
            <stop offset="0" stopColor="#fff8e6" />
            <stop offset="1" stopColor="#f2bd4b" />
          </linearGradient>
        </defs>

        {/* Zügel */}
        <path
          d="M64 59.5 Q114 71 165 59 Q194 62 223 53 Q252 56 281 47 Q310 50 339 41"
          fill="none"
          stroke="#ffd978"
          strokeWidth="1"
          opacity="0.85"
        />
        {DEER.map((deer) => (
          <Reindeer key={deer.x} {...deer} />
        ))}

        <g transform="translate(48 78)">
          <g className="ny-sleigh">
            {/* Geschenkesack */}
            <path fill={FILL} d="M-29 -5 C-35 -12 -33 -25 -22 -26 L-24.5 -31 L-17 -29.5 L-19 -26 C-14 -24 -12.5 -15 -14 -5 Z" />
            <path d="M-23.5 -25.6 L-17.8 -25.6" stroke={CUT} strokeWidth="1.1" />
            {/* Mantel */}
            <path fill={FILL} d="M-13 -4 C-14 -13 -12 -21 -6 -23.5 C0 -25.5 5 -22 6.5 -16 C7.5 -12 8 -8 8 -4 Z" />
            <path d="M1 -17 C6 -14.5 11 -15 15 -18" fill="none" stroke={CUT} strokeWidth="5.4" strokeLinecap="round" />
            <path d="M1 -17 C6 -14.5 11 -15 15 -18" fill="none" stroke={FILL} strokeWidth="3.6" strokeLinecap="round" />
            <circle cx="16" cy="-18.5" r="2.3" fill={FILL} />
            {/* Kopf, Bart, Mütze */}
            <circle cx="-2" cy="-28" r="5.2" fill={FILL} />
            <path fill="#fff8e6" d="M-7.5 -27.5 C-8.5 -20 -2 -16.5 3.5 -20.5 C5 -22.5 4.8 -25 3.6 -27 C0 -25 -4 -25 -7.5 -27.5 Z" />
            <path d="M-7.6 -27.4 C-4 -25 0 -25 3.7 -27" fill="none" stroke={CUT} strokeWidth="0.9" />
            <path fill={FILL} d="M-7.6 -31 C-9.5 -36 -13 -37.5 -16.5 -34.5 C-14 -41 -2 -42 3 -32 Z" />
            <path d="M-8 -30.6 C-4.5 -32.2 0 -32.2 4 -30.8" fill="none" stroke={CUT} strokeWidth="4" strokeLinecap="round" />
            <path d="M-8 -30.6 C-4.5 -32.2 0 -32.2 4 -30.8" fill="none" stroke="#fff8e6" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="-17" cy="-33.4" r="2.4" fill="#fff8e6" />
            {/* Schlitten */}
            <path
              fill={FILL}
              d="M-33 -17 C-36.5 -17 -37 -14 -36 -11 L-31 4 L21 4 C29 4 34 -1 34.5 -7 C35 -12.5 30.5 -14.5 27.5 -12 C25.5 -10 26.5 -7 29 -7.6 C27.5 -4.6 24.5 -5 22.5 -6 L-22 -6 C-26 -7 -26.5 -17 -33 -17 Z"
            />
            <path d="M-31 -1.2 L25 -1.2" stroke={CUT} strokeWidth="1" />
            <path
              d="M-34 11 L28 11 C35 11 39 7 38.5 2.5 C38 -0.5 34.5 -1 34 1.5 M-24 4 L-24 11 M-2 4 L-2 11 M18 4 L18 11"
              fill="none"
              stroke={FILL}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>
        </g>
      </svg>
    </div>
  );
}
