import type { ButtonHTMLAttributes } from "react";

const shared =
  "inline-flex min-h-12 items-center justify-center gap-2 px-6 font-semibold transition-colors duration-(--quick) disabled:opacity-60";

export const buttonStyles = {
  primary: `${shared} bg-accent text-on-accent hover:bg-accent-strong`,
  secondary: `${shared} border border-edge hover:border-ink`,
  quiet:
    "inline-flex min-h-11 items-center font-medium prose-link transition-colors duration-(--quick)",
};

export function Button({
  variant = "secondary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof buttonStyles }) {
  return <button type="button" className={`${buttonStyles[variant]} ${className}`} {...props} />;
}
