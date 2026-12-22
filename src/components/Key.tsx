export function Key({ children }: { children: string }) {
  return (
    <kbd className="mx-0.5 inline-block border border-edge px-2 font-sans text-[0.9em] leading-normal font-medium">
      {children}
    </kbd>
  );
}
