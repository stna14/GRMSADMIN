import { cn } from "@/lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  variant?:
    | "pending"
    | "active"
    | "recruit"
    | "rejected"
    | "teal"
    | "draft"
    | "success"
    | "danger";
  className?: string;
}

const variants = {
  pending: "bg-orange-bg text-[#B15C0C]",
  active: "bg-success-bg text-success",
  recruit: "bg-[#E7ECFB] text-primary",
  rejected: "bg-danger-bg text-danger",
  teal: "bg-teal-bg text-teal",
  draft: "bg-[#EEF0F5] text-muted",
  success: "bg-success-bg text-success",
  danger: "bg-danger-bg text-danger",
};

export function Badge({ children, variant = "draft", className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-block text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wide whitespace-nowrap",
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
