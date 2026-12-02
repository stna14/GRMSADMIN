import { cn } from "@/lib/utils";

interface ToggleProps {
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  className?: string;
}

export function Toggle({ checked = false, onChange, className }: ToggleProps) {
  return (
    <button
      type="button"
      onClick={() => onChange?.(!checked)}
      className={cn(
        "w-11 h-6 rounded-full relative shrink-0 transition-colors duration-150",
        checked ? "bg-primary" : "bg-border",
        className
      )}
    >
      <span
        className={cn(
          "w-[19px] h-[19px] rounded-full bg-white absolute top-[3px] transition-all duration-150 shadow-[0_1px_3px_rgba(0,0,0,0.3)]",
          checked ? "left-[22px]" : "left-[3px]"
        )}
      />
    </button>
  );
}
