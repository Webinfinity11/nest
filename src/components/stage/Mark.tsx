/** The flat mark as its three pieces, in the order the building uses them. */
const PATHS = {
  arch: "M109.605 0L0 0L0 78.961L48.074 112.609L48.074 48.398L109.605 48.098L109.605 91.586L157.68 57.934L157.68 48.074C157.68 21.523 136.156 0 109.605 0Z",
  base: "M98.07 157.68L0 157.68L0 115.68L98.07 115.68Z",
  pillar: "M157.68 71.516L109.605 105.168L109.605 157.68L157.68 157.68Z",
};

export function Mark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 157.68 157.68" aria-hidden focusable="false">
      <path data-piece="arch" d={PATHS.arch} />
      <path data-piece="base" d={PATHS.base} />
      <path data-piece="pillar" d={PATHS.pillar} />
    </svg>
  );
}
