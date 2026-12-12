// 앱 AppConfirmDialog(학원 규격) · showAcademyTextInputDialog 의 화면 부분. 띄우기는 academyOverlays.tsx 가 한다.
import { useState, type ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { cn } from "@/lib/utils";
import { ACADEMY_OVERLAY_Z_CLASS } from "./AcademySheetFrame";

interface DialogShellProps {
  open: boolean;
  onDismiss: () => void;
  title: string;
  description?: string;
  titleClassName: string;
  children: ReactNode;
}

/** 가운데 다이얼로그 틀: 좌우 32px 여백 · radius 20 · 안쪽 20px · 어두운 배경 45% */
const DialogShell = ({ open, onDismiss, title, description, titleClassName, children }: DialogShellProps) => (
  <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onDismiss()}>
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className={cn("fixed inset-0 bg-black/45", ACADEMY_OVERLAY_Z_CLASS)} />
      <DialogPrimitive.Content
        {...(description === undefined ? { "aria-describedby": undefined } : {})}
        className={cn(
          "fixed left-1/2 top-1/2 w-[calc(100%-4rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-[20px] bg-white p-5 focus:outline-none",
          ACADEMY_OVERLAY_Z_CLASS,
        )}
      >
        <DialogPrimitive.Title className={titleClassName}>{title}</DialogPrimitive.Title>
        {description !== undefined && (
          <DialogPrimitive.Description className="mt-2 text-body-md text-app-gray-700">
            {description}
          </DialogPrimitive.Description>
        )}
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  </DialogPrimitive.Root>
);

const DIALOG_BUTTON_CLASS = "flex h-12 flex-1 items-center justify-center rounded-[10px] text-title-md font-medium";

export interface AcademyConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  /** 확인이면 true, 취소·바깥 탭이면 false */
  onClose: (confirmed: boolean) => void;
}

/** 삭제·거절처럼 되돌릴 수 없는 동작의 확인 다이얼로그 (취소 회색 / 확인 빨간색, 버튼 사이 10px) */
export const AcademyConfirmDialog = ({ open, title, message, confirmLabel, onClose }: AcademyConfirmDialogProps) => (
  <DialogShell
    open={open}
    onDismiss={() => onClose(false)}
    title={title}
    description={message}
    titleClassName="text-title-lg font-semibold text-app-text"
  >
    <div className="mt-6 flex gap-2.5">
      <button type="button" onClick={() => onClose(false)} className={cn(DIALOG_BUTTON_CLASS, "bg-app-gray-50 text-app-gray-900")}>
        취소
      </button>
      <button type="button" onClick={() => onClose(true)} className={cn(DIALOG_BUTTON_CLASS, "bg-app-error-bg text-app-error")}>
        {confirmLabel}
      </button>
    </div>
  </DialogShell>
);

export interface AcademyTextInputDialogProps {
  open: boolean;
  title: string;
  hint: string;
  confirmLabel: string;
  /** 확인이면 앞뒤 공백을 뗀 입력값, 취소·바깥 탭이면 null */
  onClose: (value: string | null) => void;
}

const TEXT_BUTTON_CLASS = "h-9 rounded px-3 text-body-md font-medium text-app-green2";

const TextInputBody = ({ hint, confirmLabel, onClose }: Omit<AcademyTextInputDialogProps, "open" | "title">) => {
  const [text, setText] = useState("");
  return (
    <>
      <input
        type="text"
        autoFocus
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={hint}
        className="mt-4 h-11 w-full border-b border-app-gray-200 bg-transparent text-title-md text-app-text outline-none placeholder:text-app-gray-500 focus:border-app-green2"
      />
      <div className="mt-4 flex justify-end gap-1">
        <button type="button" onClick={() => onClose(null)} className={TEXT_BUTTON_CLASS}>
          취소
        </button>
        <button type="button" onClick={() => onClose(text.trim())} className={TEXT_BUTTON_CLASS}>
          {confirmLabel}
        </button>
      </div>
    </>
  );
};

/** 한 줄 텍스트를 직접 입력받는 다이얼로그 (제목 16px Bold · 취소 / 확인 글자 버튼) */
export const AcademyTextInputDialog = ({ open, title, hint, confirmLabel, onClose }: AcademyTextInputDialogProps) => (
  <DialogShell
    open={open}
    onDismiss={() => onClose(null)}
    title={title}
    titleClassName="text-[16px] font-bold leading-[22px] text-app-text"
  >
    {/* 열 때마다 입력값이 비어 있도록 열린 동안에만 본문을 그린다. */}
    {open && <TextInputBody hint={hint} confirmLabel={confirmLabel} onClose={onClose} />}
  </DialogShell>
);
