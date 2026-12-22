/** The number a results screen exists for. */
export function Figure({ value, unit, label }: { value: string; unit: string; label: string }) {
  return (
    <p>
      <span className="block text-body text-soft">{label}</span>
      <span className="mt-2 block text-figure font-medium tracking-[-0.03em]">
        {value}
        <span className="ml-[0.12em] text-[0.3em] tracking-normal text-soft">{unit}</span>
      </span>
    </p>
  );
}

export function Facts({ items }: { items: { label: string; value: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-8 gap-y-6 sm:flex sm:gap-x-14">
      {items.map((item) => (
        <div key={item.label}>
          <dt className="text-small text-soft">{item.label}</dt>
          <dd className="mt-1 text-lead font-semibold">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
