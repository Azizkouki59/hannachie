/** Calm, CSS-only animated backdrop (transform/opacity only, honours reduced motion). */
export default function AmbientBackground({ dark = false }: { dark?: boolean }) {
  return (
    <div aria-hidden="true" className={`ambient-bg${dark ? " ambient-bg--dark" : ""}`}>
      <div className="ambient-bg__grid" />
      <div className="ambient-bg__ring" />
      <div className="ambient-bg__orb ambient-bg__orb--1" />
      <div className="ambient-bg__orb ambient-bg__orb--2" />
      <div className="ambient-bg__orb ambient-bg__orb--3" />
    </div>
  );
}
