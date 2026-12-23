import { useId, type ReactNode } from "react";

/** Options where any number can be on, but never none. */
export function Checks<T extends string>({
  label,
  options,
  on,
  onChange,
  children,
  className = "flex flex-wrap gap-x-8",
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  on: readonly T[];
  onChange: (on: T[]) => void;
  children?: ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{label}</legend>
      {children}
      <div className={className}>
        {options.map(({ value, label: name }) => {
          const checked = on.includes(value);
          return (
            <label key={value} htmlFor={`${id}${value}`} className="flex min-h-11 cursor-pointer items-center gap-3">
              <input
                id={`${id}${value}`}
                type="checkbox"
                className="size-5 shrink-0 accent-ink"
                checked={checked}
                disabled={checked && on.length === 1}
                onChange={() =>
                  onChange(options.map((o) => o.value).filter((v) => (v === value ? !checked : on.includes(v))))
                }
              />
              {name}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
