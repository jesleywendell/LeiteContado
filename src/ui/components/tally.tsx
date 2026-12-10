/** Four sides of a square, then the slash that closes five. */
const STROKES = ['M5 5v18', 'M4 6h19', 'M22 4v19', 'M4 22h19', 'M3 25 25 3'];

/** Counts the way it is done on paper at the tank. Always pair it with the number in words. */
export function Tally({ count }: { count: number }) {
  const groups = Array.from({ length: Math.ceil(count / STROKES.length) }, (_, group) =>
    STROKES.slice(0, count - group * STROKES.length),
  );

  return (
    <span aria-hidden className="flex flex-wrap gap-2">
      {groups.map((strokes, group) => (
        <svg key={group} viewBox="0 0 28 28" className="size-8" fill="none" stroke="currentColor" strokeWidth="3.5">
          {strokes.map((stroke) => (
            <path key={stroke} d={stroke} strokeLinecap="round" />
          ))}
        </svg>
      ))}
    </span>
  );
}
