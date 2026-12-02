import { cn } from "@/lib/utils";

interface TabsProps {
  tabs: { id: string; label: string }[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
}

export function Tabs({ tabs, activeId, onChange, className }: TabsProps) {
  return (
    <div
      className={cn(
        "flex gap-1 bg-bg rounded-xl p-1 w-fit max-w-full overflow-x-auto",
        className
      )}
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={cn(
            "px-4 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap transition-all",
            activeId === tab.id
              ? "bg-white text-text shadow-[0_1px_2px_rgba(19,26,51,0.04),0_10px_28px_-12px_rgba(19,26,51,0.12)]"
              : "text-muted hover:text-text"
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
