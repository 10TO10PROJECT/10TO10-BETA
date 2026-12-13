// 학원 프로필 관리 > 강사진 탭 (앱 _FacultyTabContent).
// 편집 권한이 있으면 카드를 눌러 수정 화면을 열고, 강사가 2명 이상이면 순서 편집 모드에서 끌어 순서를 바꾼다.
import { useEffect, useRef, useState } from "react";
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
import { useQueryClient } from "@tanstack/react-query";
import { Equal } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { reorderAcademyTeachers, type AcademyTeacher } from "@/lib/api/academyProfile";
import { apiErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { AcademyTeacherListItem, ProfileTabList } from "./profileParts";
import { academyProfileKeys, academyProfilePaths, useAcademyTeachersQuery } from "./profileQueries";

const MIN_TEACHERS_TO_REORDER = 2;
const REORDER_ERROR_MESSAGE = "순서를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.";

const idsOf = (teachers: readonly AcademyTeacher[]): number[] => teachers.map((teacher) => teacher.id);

function hasSameIdSet(a: readonly AcademyTeacher[], b: readonly AcademyTeacher[]): boolean {
  const ids = new Set(idsOf(a));
  return a.length === b.length && b.every((teacher) => ids.has(teacher.id));
}

/** 강사 카드: 사진(없으면 기본 아이콘)·이름·직책(`tags[0]`)·이력 줄 */
const TeacherItem = ({ teacher, onTap }: { teacher: AcademyTeacher; onTap?: () => void }) => (
  <AcademyTeacherListItem
    imageUrl={teacher.profileImageUrl ?? null}
    name={teacher.name}
    role={teacher.tags.length === 0 ? null : teacher.tags[0]}
    bullets={(teacher.bio ?? "")
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line !== "")}
    onTap={onTap}
  />
);

/** 순서 편집 줄. 오른쪽 핸들을 끌어 순서를 바꾸고, 카드를 눌러도 수정 화면을 열지 않는다. */
const SortableTeacherRow = ({ teacher, disabled }: { teacher: AcademyTeacher; disabled: boolean }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: teacher.id,
    disabled,
  });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("relative flex items-center border-b border-app-gray-100 bg-white", isDragging && "z-10 shadow-md")}
    >
      <div className="min-w-0 flex-1">
        <TeacherItem teacher={teacher} />
      </div>
      <button
        type="button"
        aria-label="끌어서 순서 변경"
        className="shrink-0 cursor-grab touch-none py-4 pl-2 pr-5 text-app-gray-500 active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <Equal size={24} />
      </button>
    </li>
  );
};

const ToolbarButton = ({ label, onTap, disabled }: { label: string; onTap: () => void; disabled?: boolean }) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onTap}
    className="h-9 px-2 text-body-sm font-medium text-app-gray-700 disabled:opacity-40"
  >
    {label}
  </button>
);

interface ProfileTeachersTabProps {
  canEdit: boolean;
  /** 순서 편집 모드에 들어가거나 나올 때 알린다. */
  onReorderingChanged: (isReordering: boolean) => void;
}

const ProfileTeachersTab = ({ canEdit, onReorderingChanged }: ProfileTeachersTabProps) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const query = useAcademyTeachersQuery();
  /** 순서 편집 중인 강사 순서. null 이면 편집 모드가 아니다. */
  const [order, setOrder] = useState<AcademyTeacher[] | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const mountedRef = useRef(true);
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const startReorder = (teachers: AcademyTeacher[]) => {
    setOrder([...teachers]);
    onReorderingChanged(true);
  };

  /** 편집 모드를 끝내고 서버 목록(원래 순서)을 다시 보여 준다. */
  const endReorder = () => {
    if (!mountedRef.current) return;
    setOrder(null);
    setIsSaving(false);
    onReorderingChanged(false);
  };

  // 편집 중 강사가 추가·삭제되어 목록이 바뀌면 편집 순서가 맞지 않으므로 취소한다.
  const teachers = query.data;
  useEffect(() => {
    if (order === null || isSaving || teachers === undefined) return;
    if (!hasSameIdSet(order, teachers)) endReorder();
    // endReorder 는 매 렌더 새로 만들어지지만 하는 일이 같아 의존성에서 뺀다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, isSaving, teachers]);

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    setOrder((current) => {
      if (current === null) return current;
      const oldIndex = current.findIndex((teacher) => teacher.id === active.id);
      const newIndex = current.findIndex((teacher) => teacher.id === over.id);
      return oldIndex < 0 || newIndex < 0 ? current : arrayMove(current, oldIndex, newIndex);
    });
  };

  /**
   * 순서가 바뀌었으면 저장하고 목록을 다시 불러온다. 실패하면 원래 순서로 돌아간다.
   * 저장에 성공하면 다시 불러오기가 끝날 때까지 편집 순서를 그대로 보여 줘 예전 순서가 잠깐 보이지 않게 한다.
   */
  const completeReorder = async (original: AcademyTeacher[]) => {
    if (isSaving || order === null) return;
    const ids = idsOf(order);
    if (ids.join(",") === idsOf(original).join(",")) {
      endReorder();
      return;
    }
    setIsSaving(true);
    try {
      await reorderAcademyTeachers(ids);
      // 다시 불러오기 실패는 목록 화면의 오류 처리에 맡긴다(invalidateQueries 는 조회 실패로 거절되지 않는다).
      await queryClient.invalidateQueries({ queryKey: academyProfileKeys.teachers });
    } catch (error) {
      if (mountedRef.current) toast(apiErrorMessage(error, REORDER_ERROR_MESSAGE));
    }
    endReorder();
  };

  return (
    <ProfileTabList query={query} errorMessage="강사 목록을 불러오지 못했어요." emptyMessage="등록된 강사가 없어요">
      {(list) => {
        const canReorder = canEdit && list.length >= MIN_TEACHERS_TO_REORDER;
        return (
          <div>
            {(canReorder || order !== null) && (
              <div className="flex justify-end px-3 pt-1">
                {order === null ? (
                  <ToolbarButton label="순서 편집" onTap={() => startReorder(list)} />
                ) : (
                  <>
                    <ToolbarButton label="취소" disabled={isSaving} onTap={endReorder} />
                    <ToolbarButton label="완료" disabled={isSaving} onTap={() => void completeReorder(list)} />
                  </>
                )}
              </div>
            )}
            {order === null ? (
              <ul className="divide-y divide-app-gray-100">
                {list.map((teacher) => (
                  <li key={teacher.id}>
                    <TeacherItem
                      teacher={teacher}
                      onTap={canEdit ? () => navigate(academyProfilePaths.teacherEdit(teacher.id)) : undefined}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={idsOf(order)} strategy={verticalListSortingStrategy}>
                  <ul>
                    {order.map((teacher) => (
                      <SortableTeacherRow key={teacher.id} teacher={teacher} disabled={isSaving} />
                    ))}
                  </ul>
                </SortableContext>
              </DndContext>
            )}
          </div>
        );
      }}
    </ProfileTabList>
  );
};

export default ProfileTeachersTab;
