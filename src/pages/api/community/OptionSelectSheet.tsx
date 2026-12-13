import { Check } from "lucide-react";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { cn } from "@/lib/utils";

interface OptionSelectSheetProps<T> {
  open: boolean;
  title: string;
  options: readonly T[];
  labelOf: (option: T) => string;
  keyOf: (option: T) => string | number;
  selectedKey?: string | number | null;
  emptyMessage?: string;
  onSelect: (option: T) => void;
  onClose: () => void;
}

/** 제목과 선택지 목록으로 된 단일 선택 바텀시트. options 가 비어 있으면 emptyMessage 를 보여준다. */
const OptionSelectSheet = <T,>({
  open,
  title,
  options,
  labelOf,
  keyOf,
  selectedKey = null,
  emptyMessage = "선택할 수 있는 항목이 없어요.",
  onSelect,
  onClose,
}: OptionSelectSheetProps<T>) => (
  <Drawer open={open} onOpenChange={(next) => !next && onClose()} shouldScaleBackground={false}>
    <DrawerContent className="mx-auto max-h-[70dvh] max-w-lg">
      <div className="flex min-h-0 flex-col px-5 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-2">
        <DrawerTitle className="text-title-lg font-semibold text-app-gray-900">{title}</DrawerTitle>
        <DrawerDescription className="sr-only">{title}</DrawerDescription>
        {options.length === 0 ? (
          <p className="mt-2 whitespace-pre-line py-6 text-body-md text-app-gray-500">{emptyMessage}</p>
        ) : (
          <ul className="mt-2 min-h-0 overflow-y-auto">
            {options.map((option) => {
              const selected = keyOf(option) === selectedKey;
              return (
                <li key={keyOf(option)}>
                  <button
                    type="button"
                    onClick={() => onSelect(option)}
                    className={cn(
                      "flex w-full items-center py-3.5 text-left text-title-md font-medium",
                      selected ? "text-app-primary-deep" : "text-app-gray-800",
                    )}
                  >
                    <span className="flex-1">{labelOf(option)}</span>
                    {selected && <Check className="h-5 w-5" />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </DrawerContent>
  </Drawer>
);

export default OptionSelectSheet;
