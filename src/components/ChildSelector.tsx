import { useChildren, Child } from "@/hooks/useChildren";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Users } from "lucide-react";

interface ChildSelectorProps {
  onChildChange?: (childId: string | null) => void;
  showAllOption?: boolean;
  className?: string;
}

const ChildSelector = ({ onChildChange, showAllOption = false, className = "" }: ChildSelectorProps) => {
  const { children, selectedChildId, selectChild, loading, hasChildren } = useChildren();

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-body-md text-app-gray-500">
        <Users className="w-4 h-4" />
        <span>로딩 중...</span>
      </div>
    );
  }

  if (!hasChildren) {
    return null;
  }

  const handleChange = (value: string) => {
    const newChildId = value === "all" ? null : value;
    selectChild(newChildId);
    onChildChange?.(newChildId);
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <Select value={selectedChildId || "all"} onValueChange={handleChange}>
        <SelectTrigger className="h-9 w-auto min-w-[120px] gap-1 border-0 bg-transparent px-0 text-title-lg font-semibold text-app-gray-900 focus:ring-0 [&>svg]:h-5 [&>svg]:w-5 [&>svg]:text-app-gray-900 [&>svg]:opacity-100">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {showAllOption && (
            <SelectItem value="all" className="text-title-md font-medium text-app-gray-900">전체</SelectItem>
          )}
          {children.map((child) => (
            <SelectItem key={child.id} value={child.id} className="text-title-md font-medium text-app-gray-900">
              {child.name}
              {child.grade && <span className="ml-1.5 text-body-md font-normal text-app-gray-500">({child.grade})</span>}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};

export default ChildSelector;