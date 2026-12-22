import { sources, type SourceId } from "@/copy/sources";

export function SourceList({ ids }: { ids: readonly SourceId[] }) {
  return (
    <ul className="space-y-3 text-small">
      {ids.map((id) => {
        const s = sources[id];
        return (
          <li key={id} className="max-w-[70ch]">
            {s.authors} ({s.year}).{" "}
            <a href={`https://doi.org/${s.doi}`} className="prose-link" rel="noreferrer">
              {s.title}
            </a>
            {/\?$/.test(s.title) ? " " : ". "}
            {s.journal}.
          </li>
        );
      })}
    </ul>
  );
}
