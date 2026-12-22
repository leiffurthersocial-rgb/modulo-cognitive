/** Nine squares, read left to right, top to bottom. "#" is filled, "." is empty. */
export type Glyph = string;

const CELL = 8;
const GAP = 1;

export function GlyphMark({ glyph, className }: { glyph: Glyph; className?: string }) {
  const size = CELL * 3 + GAP * 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className={className} aria-hidden="true" shapeRendering="crispEdges">
      {Array.from(glyph, (cell, i) => (
        <rect
          key={i}
          x={(i % 3) * (CELL + GAP)}
          y={Math.floor(i / 3) * (CELL + GAP)}
          width={CELL}
          height={CELL}
          className={cell === "#" ? "fill-current" : "fill-empty"}
        />
      ))}
    </svg>
  );
}

/**
 * The logo is a percent sign, which is the modulo operator: a diagonal stroke
 * with a small ring on either side of it.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" className={className} aria-hidden="true" shapeRendering="crispEdges">
      <path d="M18 0h8v8h-8zM9 9h8v8H9zM0 18h8v8H0zM1 1h6v6H1zM19 19h6v6h-6z" className="fill-current" />
      <path d="M3 3h2v2H3zM21 21h2v2h-2z" className="fill-surface" />
    </svg>
  );
}
