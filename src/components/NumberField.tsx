import { useId, useState } from "react";

/** A number within limits, rounded to `step`. Commits when the field is left or Enter is pressed. */
export function NumberField({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  const id = useId();
  const [text, setText] = useState<string | null>(null);
  const commit = () => {
    const n = Math.round(Number(text?.replace(",", ".")) / step) * step;
    if (text !== null && text.trim() !== "" && Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n)));
    setText(null);
  };
  return (
    <p className="flex items-center justify-between gap-3">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        inputMode={step === 1 ? "numeric" : "decimal"}
        className="min-h-11 w-20 border border-edge bg-surface px-3"
        value={text ?? value}
        onChange={(event) => setText(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => event.key === "Enter" && commit()}
      />
    </p>
  );
}
