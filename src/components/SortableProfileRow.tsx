import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Equal } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface SortableProfileRowProps {
  id: string;
  /** 드래그 핸들은 앱처럼 행 오른쪽 끝에 넣는다 */
  children: (dragHandle: ReactNode) => ReactNode;
  className?: string;
}

/**
 * 학원 프로필 강사/강좌 목록용 — 드래그로 순서 변경
 */
export function SortableProfileRow({ id, children, className }: SortableProfileRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const dragHandle = (
    <button
      type="button"
      className={cn(
        "flex h-10 w-10 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-app-gray-500 hover:bg-app-gray-50",
        "active:cursor-grabbing"
      )}
      {...attributes}
      {...listeners}
      aria-label="드래그하여 순서 변경"
    >
      <Equal className="h-6 w-6" />
    </button>
  );

  return (
    <div ref={setNodeRef} style={style} className={cn(isDragging && "z-50 opacity-60", className)}>
      {children(dragHandle)}
    </div>
  );
}
