import type { PointerEvent, ReactNode } from "react";
import { Key } from "@/components/Key";
import { keyLabel } from "@/lib/keys";

/** A large touch zone for one response. Reacts on contact, not on release. */
export function ResponseButton({
  children,
  keyCode,
  active = false,
  className = "",
  onRespond,
  pointer,
}: {
  children: ReactNode;
  keyCode?: string;
  active?: boolean;
  className?: string;
  /** For assistive technology, which sends clicks without a pointer. */
  onRespond: () => void;
  pointer: { onPointerDown: (event: PointerEvent) => void };
}) {
  return (
    <button
      type="button"
      data-active={active || undefined}
      className={`flex min-h-20 flex-1 touch-none flex-col items-center justify-center gap-1 border border-edge px-3 font-semibold select-none data-active:border-ink data-active:bg-ink data-active:text-surface ${className}`}
      onClick={(event) => event.detail === 0 && onRespond()}
      {...pointer}
    >
      {children}
      {keyCode && (
        <span className="hidden text-small font-normal [@media(hover:hover)]:block">
          <Key>{keyLabel(keyCode)}</Key>
        </span>
      )}
    </button>
  );
}
