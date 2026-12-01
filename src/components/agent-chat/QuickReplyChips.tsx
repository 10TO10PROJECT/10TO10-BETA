import type { QuickReplyItem } from "@/types/agentChat";
import { cn } from "@/lib/utils";

interface QuickReplyChipsProps {
  items: QuickReplyItem[];
  onSelect: (label: string, payload: string) => void;
  disabled?: boolean;
  className?: string;
}

export function QuickReplyChips({
  items,
  onSelect,
  disabled,
  className,
}: QuickReplyChipsProps) {
  if (items.length === 0) return null;

  return (
    <div
      className={cn(
        "ml-11 flex flex-wrap gap-1.5 transition-opacity duration-300",
        disabled && "opacity-0 pointer-events-none h-0 overflow-hidden",
        className,
      )}
    >
      {items.map((item) => (
        <button
          key={item.payload}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(item.label, item.payload)}
          className="rounded-full border border-app-green2 bg-white px-3 py-1.5 text-body-sm font-medium text-app-green2 transition-colors hover:bg-app-mint"
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
