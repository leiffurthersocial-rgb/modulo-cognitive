/** Columns of unit squares, one per round. */
export function ColumnPlot({
  columns,
  title,
  summary,
}: {
  columns: { height: number; filled: number }[];
  title: string;
  summary: string;
}) {
  return (
    <figure className="max-w-xl">
      <div role="img" aria-label={summary} className="flex items-end gap-2 border-b border-line pb-1">
        {columns.map(({ height, filled }, i) => (
          <div key={i} className="flex flex-1 flex-col-reverse items-center gap-1">
            <span className="text-small text-soft">{height}</span>
            {Array.from({ length: height }, (_, k) => (
              <span
                key={k}
                className={`h-2.5 w-full max-w-8 border ${k < filled ? "border-accent bg-accent" : "border-edge"}`}
              />
            ))}
          </div>
        ))}
      </div>
      <figcaption className="mt-3 text-small text-soft">{title}</figcaption>
    </figure>
  );
}
