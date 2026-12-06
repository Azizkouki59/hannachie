/**
 * Premium animated hero backdrop in brand blue.
 * Pure CSS/SVG (transform, opacity, stroke-dashoffset only) — no JS loop, no layout work.
 */
const PARTICLES = Array.from({ length: 26 }, (_, i) => {
  // deterministic pseudo-random so server and client markup match
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  return {
    left: `${(r(1) * 100).toFixed(2)}%`,
    size: 2 + Math.round(r(2) * 3),
    duration: `${14 + Math.round(r(3) * 16)}s`,
    delay: `-${Math.round(r(4) * 30)}s`,
    drift: `${Math.round((r(5) - 0.5) * 120)}px`,
  };
});

const WAVES = [
  { d: "M0,220 C240,140 480,300 720,220 C960,140 1200,300 1440,220 C1680,140 1920,300 2160,220 C2400,140 2640,300 2880,220", o: 0.55, w: 1.4, dur: "18s" },
  { d: "M0,260 C240,200 480,330 720,260 C960,190 1200,330 1440,260 C1680,190 1920,330 2160,260 C2400,190 2640,330 2880,260", o: 0.35, w: 1, dur: "26s" },
  { d: "M0,300 C240,250 480,360 720,300 C960,240 1200,360 1440,300 C1680,240 1920,360 2160,300 C2400,240 2640,360 2880,300", o: 0.22, w: 1, dur: "34s" },
];

export default function HeroBlueAnimation() {
  return (
    <div aria-hidden="true" className="hba">
      <div className="hba__base" />
      <div className="hba__beam" />
      <div className="hba__aurora hba__aurora--1" />
      <div className="hba__aurora hba__aurora--2" />
      <div className="hba__aurora hba__aurora--3" />
      <div className="hba__floor" />

      <svg className="hba__waves" viewBox="0 0 1440 400" preserveAspectRatio="none">
        <defs>
          <linearGradient id="hba-stroke" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#60a5fa" stopOpacity="0" />
            <stop offset="0.3" stopColor="#93c5fd" />
            <stop offset="0.7" stopColor="#3b82f6" />
            <stop offset="1" stopColor="#60a5fa" stopOpacity="0" />
          </linearGradient>
        </defs>
        {WAVES.map((w, i) => (
          <g key={i} className="hba__wave" style={{ animationDuration: w.dur }}>
            <path d={w.d} fill="none" stroke="url(#hba-stroke)" strokeWidth={w.w} opacity={w.o} />
          </g>
        ))}
        <path
          className="hba__pulse"
          d="M0,240 C240,160 480,320 720,240 C960,160 1200,320 1440,240"
          fill="none"
          stroke="#bfdbfe"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>

      <div className="hba__particles">
        {PARTICLES.map((p, i) => (
          <span
            key={i}
            style={
              {
                left: p.left,
                width: p.size,
                height: p.size,
                animationDuration: p.duration,
                animationDelay: p.delay,
                "--hba-drift": p.drift,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
      <div className="hba__vignette" />
    </div>
  );
}
