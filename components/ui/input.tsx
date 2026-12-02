import { cn } from "@/lib/utils";

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
}

export function Input({ label, hint, className, ...props }: InputProps) {
  return (
    <div className="mt-5">
      {label && (
        <label className="block text-xs font-bold text-text mb-1.5">
          {label}
        </label>
      )}
      {hint && <p className="text-faint text-[11px] font-medium mb-1">{hint}</p>}
      <input
        className={cn(
          "w-full px-3.5 py-3 rounded-[10px] border border-border bg-white font-sans text-sm text-text outline-none transition-all duration-150",
          "focus:border-primary focus:shadow-[0_0_0_4px_rgba(34,52,143,0.10)]",
          className
        )}
        {...props}
      />
    </div>
  );
}
