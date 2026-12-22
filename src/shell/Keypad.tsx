import type { PointerEvent } from "react";

/** Number row and number pad. Pass to useStageInput with the actions below. */
export const KEYPAD_KEYS: Record<string, readonly string[]> = {
  ...Object.fromEntries(Array.from({ length: 10 }, (_, d) => [d, [`Digit${d}`, `Numpad${d}`]])),
  erase: ["Backspace"],
  submit: ["Enter", "NumpadEnter"],
};

/** Digits, "erase" and, if it has a label, "submit". */
export function Keypad({
  disabled,
  pointerProps,
  act,
  erase,
  submit,
}: {
  disabled: boolean;
  pointerProps: (action: string) => { onPointerDown: (event: PointerEvent) => void };
  act: (action: string) => void;
  erase: string;
  submit?: string;
}) {
  const key = (action: string, label: string, extra = "") => (
    <button
      key={action}
      type="button"
      disabled={disabled}
      onClick={(event) => event.detail === 0 && act(action)}
      {...pointerProps(action)}
      className={`min-h-14 touch-none border border-edge text-lead font-semibold active:bg-empty disabled:border-line disabled:text-soft sm:min-h-16 ${extra}`}
    >
      {label}
    </button>
  );
  return (
    <div className="mt-6 grid w-full grid-cols-3 gap-2">
      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => key(`${d}`, `${d}`))}
      {submit ? key("erase", erase, "!text-body") : <span />}
      {key("0", "0")}
      {submit ? key("submit", submit, "!text-body") : key("erase", erase, "!text-body")}
    </div>
  );
}
