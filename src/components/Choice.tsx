import { useId, type ReactNode } from "react";

/** A row of options where exactly one is on. Native radios, so arrow keys work. */
export function Choice<T extends string | number | boolean>({
  label,
  value,
  options,
  onChange,
  children,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  children?: ReactNode;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{label}</legend>
      <div className="flex flex-wrap pt-px pl-px">
        {options.map((option) => (
          <label
            key={String(option.value)}
            className="-mt-px -ml-px flex min-h-11 min-w-14 cursor-pointer items-center justify-center border border-edge px-4 has-checked:bg-ink has-checked:text-surface has-focus-visible:z-1 has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink"
          >
            <input
              type="radio"
              name={name}
              className="sr-only"
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
      {children}
    </fieldset>
  );
}
