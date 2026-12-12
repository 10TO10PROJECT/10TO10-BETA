// 앱의 명령형 다이얼로그·시트 호출(showAcademyDeleteConfirm · showAcademyDiscardConfirm ·
// showAcademyTextInputDialog · showAcademyTimePicker · showAcademyActionSheet)을 한 훅으로 묶는다.
// 화면은 `const { overlays, ...show } = useAcademyOverlays()` 로 받아 `{overlays}` 를 한 번 그려 둔다.
import { useCallback, useRef, useState, type ReactNode } from "react";
import TimePickerSheet from "@/pages/api/timetable/TimePickerSheet";
import { AcademyActionSheet, type AcademyActionItem } from "./AcademyActionSheet";
import { formatHourMinute, parseHourMinute, type HourMinute } from "./AcademyDayTimeRow";
import { AcademyConfirmDialog, AcademyTextInputDialog } from "./academyDialogs";

export interface AcademyDeleteConfirmOptions {
  title: string;
  message: string;
  /** 기본 `삭제` */
  confirmLabel?: string;
}

export interface AcademyTextInputOptions {
  title: string;
  hint: string;
  /** 기본 `추가` */
  confirmLabel?: string;
}

export interface AcademyActionSheetOptions {
  title: string;
  items: readonly AcademyActionItem[];
}

type ActiveOverlay =
  | { kind: "confirm"; options: Required<AcademyDeleteConfirmOptions>; resolve: (confirmed: boolean) => void }
  | { kind: "textInput"; options: Required<AcademyTextInputOptions>; resolve: (value: string | null) => void }
  | { kind: "timePicker"; initialTime: HourMinute; resolve: (time: string | null) => void }
  | { kind: "actionSheet"; options: AcademyActionSheetOptions };

export interface AcademyOverlays {
  /** 삭제·거절처럼 되돌릴 수 없는 동작의 확인. 확인 버튼을 누르면 true. */
  showAcademyDeleteConfirm: (options: AcademyDeleteConfirmOptions) => Promise<boolean>;
  /** 저장하지 않은 변경을 버리고 나갈지 묻는다. `나가기`를 누르면 true. */
  showAcademyDiscardConfirm: () => Promise<boolean>;
  /** 한 줄 텍스트 입력. 확인이면 앞뒤 공백을 뗀 값, 취소하면 null. */
  showAcademyTextInputDialog: (options: AcademyTextInputOptions) => Promise<string | null>;
  /** current(`HH:mm`)에서 시작하는 시간 선택기. 고른 시간을 `HH:mm` 으로, 취소하면 null. */
  showAcademyTimePicker: (current: string, options?: { fallbackHour?: number }) => Promise<string | null>;
  /** 카드 더보기 액션시트를 띄운다. */
  showAcademyActionSheet: (options: AcademyActionSheetOptions) => void;
  /** 화면 어딘가에 한 번 그려 둘 노드 */
  overlays: ReactNode;
}

const DISCARD_CONFIRM: AcademyDeleteConfirmOptions = {
  title: "변경 사항을 버릴까요?",
  message: "저장하지 않은 내용은 사라져요.",
  confirmLabel: "나가기",
};

export function useAcademyOverlays(): AcademyOverlays {
  const [active, setActive] = useState<ActiveOverlay | null>(null);

  const showAcademyDeleteConfirm = useCallback(
    ({ title, message, confirmLabel = "삭제" }: AcademyDeleteConfirmOptions) =>
      new Promise<boolean>((resolve) =>
        setActive({ kind: "confirm", options: { title, message, confirmLabel }, resolve }),
      ),
    [],
  );

  const showAcademyDiscardConfirm = useCallback(
    () => showAcademyDeleteConfirm(DISCARD_CONFIRM),
    [showAcademyDeleteConfirm],
  );

  const showAcademyTextInputDialog = useCallback(
    ({ title, hint, confirmLabel = "추가" }: AcademyTextInputOptions) =>
      new Promise<string | null>((resolve) =>
        setActive({ kind: "textInput", options: { title, hint, confirmLabel }, resolve }),
      ),
    [],
  );

  const showAcademyTimePicker = useCallback(
    (current: string, options: { fallbackHour?: number } = {}) =>
      new Promise<string | null>((resolve) =>
        setActive({ kind: "timePicker", initialTime: parseHourMinute(current, options), resolve }),
      ),
    [],
  );

  const showAcademyActionSheet = useCallback(
    (options: AcademyActionSheetOptions) => setActive({ kind: "actionSheet", options }),
    [],
  );

  const confirm = active?.kind === "confirm" ? active : null;
  const textInput = active?.kind === "textInput" ? active : null;
  const timePicker = active?.kind === "timePicker" ? active : null;
  const actionSheet = active?.kind === "actionSheet" ? active : null;
  // 닫히는 동안에도 내용이 비지 않도록 마지막으로 띄운 액션시트를 기억해 둔다.
  const lastActionSheetRef = useRef<AcademyActionSheetOptions | null>(null);
  if (actionSheet) lastActionSheetRef.current = actionSheet.options;
  const shownActionSheet = actionSheet?.options ?? lastActionSheetRef.current;

  const overlays = (
    <>
      <AcademyConfirmDialog
        open={confirm !== null}
        title={confirm?.options.title ?? ""}
        message={confirm?.options.message ?? ""}
        confirmLabel={confirm?.options.confirmLabel ?? ""}
        onClose={(confirmed) => {
          confirm?.resolve(confirmed);
          setActive(null);
        }}
      />
      <AcademyTextInputDialog
        open={textInput !== null}
        title={textInput?.options.title ?? ""}
        hint={textInput?.options.hint ?? ""}
        confirmLabel={textInput?.options.confirmLabel ?? ""}
        onClose={(value) => {
          textInput?.resolve(value);
          setActive(null);
        }}
      />
      <TimePickerSheet
        initialTime={timePicker?.initialTime ?? null}
        onConfirm={(time) => {
          timePicker?.resolve(formatHourMinute(time));
          setActive(null);
        }}
        onClose={() => {
          timePicker?.resolve(null);
          setActive(null);
        }}
      />
      <AcademyActionSheet
        open={actionSheet !== null}
        onOpenChange={(open) => !open && setActive((current) => (current?.kind === "actionSheet" ? null : current))}
        title={shownActionSheet?.title ?? ""}
        items={shownActionSheet?.items ?? []}
      />
    </>
  );

  return {
    showAcademyDeleteConfirm,
    showAcademyDiscardConfirm,
    showAcademyTextInputDialog,
    showAcademyTimePicker,
    showAcademyActionSheet,
    overlays,
  };
}
