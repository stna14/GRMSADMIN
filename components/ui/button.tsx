import { cn } from "@/lib/utils";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "orange" | "teal" | "ghost" | "danger" | "dangerGhost";
  size?: "sm" | "md";
  block?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  block,
  className,
  children,
  ...props
}: ButtonProps) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-[10px] border-none cursor-pointer font-semibold transition-all duration-150 disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

  const variants = {
    primary:
      "bg-primary text-white shadow-[0_6px_16px_-6px_rgba(34,52,143,0.55)] hover:bg-primary-2",
    orange:
      "bg-orange text-white shadow-[0_6px_16px_-6px_rgba(242,121,15,0.5)] hover:brightness-105",
    teal: "bg-teal text-white",
    ghost:
      "bg-white text-text border border-border hover:border-primary hover:text-primary",
    danger: "bg-danger text-white",
    dangerGhost:
      "bg-white text-danger border border-danger-bg hover:border-danger",
  };

  const sizes = {
    sm: "px-3.5 py-2 text-xs",
    md: "px-5 py-3 text-sm",
  };

  return (
    <button
      className={cn(
        base,
        variants[variant],
        sizes[size],
        block && "w-full",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
