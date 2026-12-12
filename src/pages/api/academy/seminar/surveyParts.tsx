// 앱 academy_survey_form_page.dart 의 위젯: 기본 항목 줄 · 순서를 바꿀 수 있는 커스텀 항목 카드 목록
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import seminarDeleteIcon from "@/assets/app/academy/seminar_delete.png";
import seminarEditIcon from "@/assets/app/academy/seminar_edit.png";
import { isKnownSeminarFieldType, type AcademySeminarFixedField } from "@/lib/api/academySeminar";
import { cn } from "@/lib/utils";
import { AcademyPalette, AcademyTintedIcon, AppColors, acaText } from "@/pages/api/academy/shared";
import { surveyFieldTypeLabel, type SurveyDraft } from "./surveyModel";

const UNEDITABLE_LABEL = "앱에서 편집할 수 없는 항목";

/** 편집할 수 없는 기본 항목 한 줄 (높이 44 · 회색 배경) */
export const SurveyFixedItem = ({ field }: { field: AcademySeminarFixedField }) => (
  <div className="flex h-11 w-full items-center rounded-[10px] bg-app-gray-50 px-3.5">
    <span className="min-w-0 flex-1 truncate" style={acaText(14, 500, AcademyPalette.text)}>
      {field.question}
    </span>
    {field.hint.length > 0 && (
      <span className="ml-2 min-w-0 max-w-[50%] truncate" style={acaText(12, 400, AcademyPalette.textMuted)}>
        {field.hint}
      </span>
    )}
  </div>
);

const IconAction = ({ asset, label, onTap }: { asset: string; label: string; onTap: () => void }) => (
  <button type="button" aria-label={label} onClick={onTap} className="flex shrink-0 p-1.5">
    <AcademyTintedIcon asset={asset} size={18} color={AppColors.gray700} />
  </button>
);

interface SurveyCustomItemCardProps {
  draft: SurveyDraft;
  /** 없으면 편집할 수 없는 항목이다. */
  onEdit?: () => void;
  onDelete: () => void;
}

/** 커스텀 항목 카드 (높이 48). 왼쪽 손잡이를 끌어 순서를 바꾼다. */
const SurveyCustomItemCard = ({ draft, onEdit, onDelete }: SurveyCustomItemCardProps) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: draft.key });
  const { field } = draft;
  const meta = onEdit
    ? [surveyFieldTypeLabel(field.type), ...(field.isRequired ? ["필수"] : [])].join(" · ")
    : UNEDITABLE_LABEL;

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "flex h-12 w-full items-center rounded-[10px] border border-app-gray-100 bg-white px-3",
        isDragging && "relative z-10 shadow-[0_4px_14px_rgba(0,0,0,0.08)]",
      )}
    >
      <button
        type="button"
        aria-label="끌어서 순서 변경"
        className="flex shrink-0 cursor-grab touch-none items-center active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <GripVertical size={20} color={AppColors.gray800} />
      </button>
      <span className="ml-2 min-w-0 flex-1 truncate" style={acaText(14, 500, AcademyPalette.text)}>
        {field.question}
      </span>
      <span className="ml-1.5 shrink-0" style={acaText(12, 400, AcademyPalette.textMuted)}>
        {meta}
      </span>
      {onEdit && <IconAction asset={seminarEditIcon} label="수정" onTap={onEdit} />}
      <IconAction asset={seminarDeleteIcon} label="삭제" onTap={onDelete} />
    </div>
  );
};

interface SurveyQuestionListProps {
  drafts: readonly SurveyDraft[];
  onReorder: (drafts: SurveyDraft[]) => void;
  onEdit: (key: string) => void;
  onDelete: (key: string) => void;
}

/** 커스텀 항목 목록 (카드 사이 8px). 손잡이로만 끌 수 있다. */
export const SurveyQuestionList = ({ drafts, onReorder, onEdit, onDelete }: SurveyQuestionListProps) => {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const oldIndex = drafts.findIndex((draft) => draft.key === active.id);
    const newIndex = drafts.findIndex((draft) => draft.key === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    onReorder(arrayMove([...drafts], oldIndex, newIndex));
  };

  if (drafts.length === 0) return null;
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={drafts.map((draft) => draft.key)} strategy={verticalListSortingStrategy}>
        <div className="flex flex-col gap-2">
          {drafts.map((draft) => (
            <SurveyCustomItemCard
              key={draft.key}
              draft={draft}
              // 모르는 형식은 시트에서 다른 형식으로 바뀌지 않도록 편집하지 않는다.
              onEdit={isKnownSeminarFieldType(draft.field) ? () => onEdit(draft.key) : undefined}
              onDelete={() => onDelete(draft.key)}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
};
