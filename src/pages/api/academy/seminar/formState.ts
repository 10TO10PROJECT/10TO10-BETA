// 앱 _AcademySeminarFormPageState 의 상태: 입력값, 수정 기준(단건 조회), 저장.
import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  academySeminarKeys,
  createAcademySeminar,
  fetchAcademySeminar,
  isUpdateSeminarRequestEmpty,
  updateAcademySeminar,
  type AcademySeminar,
  type AcademySeminarDetail,
} from "@/lib/api/academySeminar";
import { apiErrorMessage } from "@/lib/api/client";
import { logError } from "@/lib/errorLogger";
import type { SeminarFormDraft } from "./formDraft";
import {
  EMPTY_SEMINAR_BASELINE,
  applySeminarDetail,
  areSeminarValuesComplete,
  baselineOfDetail,
  buildCreateSeminarRequest,
  buildUpdateSeminarRequest,
  initialSeminarFormValues,
  isTargetRequired,
  type SeminarFormBaseline,
  type SeminarFormValues,
} from "./formModel";

const SAVE_ERROR_MESSAGE = "설명회를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.";

export interface SeminarFormOptions {
  /** 수정할 설명회(목록 값). null 이면 신규 등록 */
  initial: AcademySeminar | null;
  /** 이미 받아 둔 단건 조회 값(새로고침으로 목록 값 없이 연 경우). 있으면 다시 조회하지 않는다. */
  detail: AcademySeminarDetail | null;
  /** 신청자 설문 화면에 다녀오기 전에 입력하던 값. 있으면 이 값으로 연다. */
  draft: SeminarFormDraft | null;
  /** 등록할 지점 id (등록 때만 쓴다) */
  branchId: number | null;
  /** 등록할 지점이 정해졌는지 */
  branchSettled: boolean;
  /** 저장을 마쳤거나 바뀐 것이 없어 화면을 닫을 때 */
  onDone: () => void;
}

export interface SeminarFormState {
  values: SeminarFormValues;
  setValue: <K extends keyof SeminarFormValues>(key: K, value: SeminarFormValues[K]) => void;
  base: SeminarFormBaseline;
  isEditing: boolean;
  isSaving: boolean;
  canSubmit: boolean;
  save: () => Promise<void>;
}

function initialState(
  initial: AcademySeminar | null,
  detail: AcademySeminarDetail | null,
  draft: SeminarFormDraft | null,
): SeminarFormDraft {
  if (draft !== null) return draft;
  const listedValues = initialSeminarFormValues(initial);
  if (initial === null || detail === null) return { values: listedValues, base: EMPTY_SEMINAR_BASELINE };
  return { values: applySeminarDetail(listedValues, initial, detail), base: baselineOfDetail(detail) };
}

export function useSeminarForm(options: SeminarFormOptions): SeminarFormState {
  const { initial, detail, draft, branchId, branchSettled, onDone } = options;
  const queryClient = useQueryClient();
  const [values, setValues] = useState<SeminarFormValues>(() => initialState(initial, detail, draft).values);
  const [base, setBase] = useState<SeminarFormBaseline>(() => initialState(initial, detail, draft).base);
  const [isSaving, setIsSaving] = useState(false);
  const mountedRef = useRef(true);
  const isEditing = initial !== null;
  /** 남겨 둔 입력값이 단건 조회 기준까지 갖고 있으면 다시 조회하지 않는다(지운 칸이 도로 채워지지 않게). */
  const hasDraftBaseline = draft !== null && draft.base.baseline !== null;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // 단건 조회 값을 수정 기준으로 삼고, 아직 고치지 않은 칸을 그 값으로 바꾼다.
  // 실패하면 목록 값을 기준으로 두고 대상·설명은 입력한 값만 보낸다.
  useEffect(() => {
    if (initial === null || detail !== null || hasDraftBaseline) return;
    let cancelled = false;
    fetchAcademySeminar(initial.id)
      .then((loaded) => {
        if (cancelled) return;
        setValues((current) => applySeminarDetail(current, initial, loaded));
        setBase(baselineOfDetail(loaded));
      })
      .catch((error: unknown) => logError("academySeminarForm.loadDetail", error));
    return () => {
      cancelled = true;
    };
  }, [initial, detail, hasDraftBaseline]);

  const setValue = <K extends keyof SeminarFormValues>(key: K, value: SeminarFormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  const targetRequired = isTargetRequired(isEditing, base.initialTarget);
  const canSubmit = (isEditing || branchSettled) && areSeminarValuesComplete(values, targetRequired);

  /** 보낼 요청. 수정인데 바뀐 것이 없으면 "unchanged", 값이 모자라면 null */
  const writeRequest = (): (() => Promise<void>) | "unchanged" | null => {
    if (initial === null) {
      const request = buildCreateSeminarRequest(values, branchId);
      return request === null ? null : () => createAcademySeminar(request);
    }
    const request = buildUpdateSeminarRequest(values, initial, base);
    if (request === null) return null;
    return isUpdateSeminarRequestEmpty(request) ? "unchanged" : () => updateAcademySeminar(initial.id, request);
  };

  const save = async () => {
    if (isSaving || !canSubmit) return;
    const write = writeRequest();
    if (write === null) return;
    if (write === "unchanged") {
      onDone();
      return;
    }
    setIsSaving(true);
    try {
      await write();
      // 모든 지점의 목록을 무효화한다. 저장 중 화면을 떠났어도 무효화는 한다.
      void queryClient.invalidateQueries({ queryKey: academySeminarKeys.lists });
      if (!mountedRef.current) return;
      setIsSaving(false);
      onDone();
    } catch (error: unknown) {
      if (!mountedRef.current) return;
      toast(apiErrorMessage(error, SAVE_ERROR_MESSAGE));
      setIsSaving(false);
    }
  };

  return { values, setValue, base, isEditing, isSaving, canSubmit, save };
}
