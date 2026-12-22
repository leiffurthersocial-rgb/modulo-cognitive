"use client";

import { useEffect, useRef, useState } from "react";

export interface Destination {
  name: string;
  group: string;
  href: string;
}

/** Cmd or Ctrl + K. On every page, so it takes its text as props. */
export function CommandMenu({
  destinations,
  text,
}: {
  destinations: Destination[];
  text: { open: string; label: string; none: string };
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  // Names that start with the text come first, then words that do, then the rest.
  const rank = ({ name }: Destination) => {
    const at = ` ${name.toLowerCase()}`.indexOf(` ${words.join(" ")}`);
    return at === 0 ? 0 : at > 0 ? 1 : 2;
  };
  const found = destinations
    .filter((d) => words.every((w) => `${d.name} ${d.group}`.toLowerCase().includes(w)))
    .sort((a, b) => rank(a) - rank(b));

  const open = () => {
    setQuery("");
    setAt(0);
    dialog.current?.showModal();
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey) return;
      // Leaving a run by accident would lose it.
      if ("running" in document.documentElement.dataset) return;
      event.preventDefault();
      if (dialog.current?.open) dialog.current.close();
      else if (!document.querySelector("dialog[open]")) open();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const go = (destination?: Destination) => {
    if (!destination) return;
    dialog.current?.close();
    window.location.assign(destination.href);
  };

  return (
    <>
      <button type="button" onClick={open} className="hidden min-h-14 items-center hover:underline md:flex">
        {text.open}
      </button>
      <dialog
        ref={dialog}
        aria-label={text.label}
        className="mx-auto mt-[12dvh] mb-auto w-[min(34rem,calc(100vw-2rem))] border border-edge bg-raised text-body whitespace-normal text-ink backdrop:bg-[#0009]"
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
      >
        <input
          type="text"
          role="combobox"
          aria-label={text.label}
          aria-expanded="true"
          aria-controls="command-list"
          aria-activedescendant={found[at] ? `command-${at}` : undefined}
          placeholder={text.label}
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setAt(0);
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
            if (step && found.length > 0) {
              event.preventDefault();
              const to = (at + step + found.length) % found.length;
              setAt(to);
              document.getElementById(`command-${to}`)?.scrollIntoView({ block: "nearest" });
            } else if (event.key === "Enter") {
              event.preventDefault();
              go(found[at]);
            }
          }}
          className="block min-h-14 w-full border-b border-line bg-transparent px-5 text-lead outline-none placeholder:text-soft"
        />
        <ul id="command-list" role="listbox" aria-label={text.label} className="max-h-[50dvh] overflow-y-auto py-2">
          {found.map((d, i) => (
            <li
              key={d.href}
              id={`command-${i}`}
              role="option"
              aria-selected={i === at}
              onPointerMove={() => setAt(i)}
              onClick={() => go(d)}
              className="flex min-h-11 cursor-pointer items-center justify-between gap-4 px-5 aria-selected:bg-ink aria-selected:text-surface"
            >
              <span className="font-medium">{d.name}</span>
              <span className={`text-small max-sm:hidden ${i === at ? "" : "text-soft"}`}>{d.group}</span>
            </li>
          ))}
        </ul>
        {found.length === 0 && <p className="px-5 pt-1 pb-5 text-soft">{text.none}</p>}
      </dialog>
    </>
  );
}
