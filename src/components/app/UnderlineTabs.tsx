import { cn } from "@/lib/utils";

export interface UnderlineTabItem<T extends string> {
  value: T;
  label: string;
}

interface UnderlineTabsProps<T extends string> {
  tabs: readonly UnderlineTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

/**
 * 앱 UnderlineTabBar 와 같은 밑줄 탭.
 * 탭은 균등 분할, 선택 탭은 #1A1A1A SemiBold + 2px 밑줄, 나머지는 #9B9B9B Medium.
 */
const UnderlineTabs = <T extends string>({
  tabs,
  value,
  onChange,
  className,
}: UnderlineTabsProps<T>) => (
  <div
    role="tablist"
    className={cn("flex border-b border-app-gray-200 bg-white", className)}
  >
    {tabs.map((tab) => {
      const selected = tab.value === value;
      return (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={selected}
          onClick={() => onChange(tab.value)}
          className={cn(
            "-mb-px h-12 flex-1 border-b-2 text-title-md",
            selected
              ? "border-app-gray-900 font-semibold text-app-gray-900"
              : "border-transparent font-medium text-app-gray-500",
          )}
        >
          {tab.label}
        </button>
      );
    })}
  </div>
);

export default UnderlineTabs;
