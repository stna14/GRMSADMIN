import { cn } from "@/lib/utils";

interface AvatarProps {
  children: React.ReactNode;
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function Avatar({ children, className, size = "md" }: AvatarProps) {
  const sizes = {
    sm: "w-8 h-8 rounded-lg text-[11px]",
    md: "w-9 h-9 rounded-lg text-sm",
    lg: "w-14 h-14 rounded-xl text-lg",
  };
  return (
    <div
      className={cn(
        "bg-gradient-to-br from-primary to-primary-2 text-white flex items-center justify-center font-extrabold font-display shrink-0",
        sizes[size],
        className
      )}
    >
      {children}
    </div>
  );
}
