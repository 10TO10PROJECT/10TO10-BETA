// 앱 features/academy/presentation/reservation/academy_reservation_time_edit_page.dart: 예약 시간 변경 화면.
// 앱은 설정 화면이 받은 설정을 그대로 넘겨받지만, 웹은 새로고침해도 열리도록 지점 id(쿼리)로 설정을 다시 조회한다.
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  academyConsultationTimeRanges,
  fetchAcademyConsultationSettings,
  updateAcademyConsultationSettings,
  type AcademyConsultationSettings,
} from "@/lib/api/academyConsultation";
import { academyDayCode, academyDayLabel, academyDayLabels } from "@/lib/api/academyValueLabels";
import { apiErrorMessage } from "@/lib/api/client";
import { logError } from "@/lib/errorLogger";
import { cn } from "@/lib/utils";
import {
  ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  AcademyAsync,
  AcademyDashedButton,
  AcademyErrorRetryView,
  AcademyFormChip,
  AcademyFormSection,
  AcademyMintDayRow,
  AcademyPageFrame,
  AcademyPageHeader,
  AcademySaveBar,
  AcademyTimeRangeRow,
  AppColors,
  toggleAcademyDay,
  useAcademyOverlays,
  withAcademyDayTimeRowTime,
  type AcademyDayTimeRow,
} from "../shared";
import { branchIdFromParams, consultationSettingsKey } from "./reservationShared";

/** 앱 SubPageAppBar: 툴바 56 + 구분선 1 */
const HEADER_HEIGHT_PX = 57;
const SLOT_UNIT_30 = "30분";
const SLOT_UNIT_60 = "60분";
const SLOT_UNITS: readonly string[] = [SLOT_UNIT_30, SLOT_UNIT_60];
const SLOT_DURATION_30 = 30;
const SLOT_DURATION_60 = 60;
/** 시간대 최대 개수 */
const MAX_SLOTS = 3;
const NEW_SLOT_START_TIME = "10:00";
const NEW_SLOT_END_TIME = "22:00";
const ADD_BUTTON_DASH_PX = 2;
const SAVE_ERROR_MESSAGE = "설정을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.";
const LOAD_ERROR_MESSAGE = "예약 설정을 불러오지 못했어요.";

const newSlot = (): AcademyDayTimeRow => ({
  days: new Set<string>(),
  startTime: NEW_SLOT_START_TIME,
  endTime: NEW_SLOT_END_TIME,
});

/** 현재 설정으로 시간대 줄을 만든다. 미설정이거나 시간대가 없으면 기본 한 줄. */
function initialSlots(settings: AcademyConsultationSettings): AcademyDayTimeRow[] {
  const ranges = settings.hasSettings ? academyConsultationTimeRanges(settings) : [];
  const slots = ranges.map((range) => ({
    days: new Set(range.days.map(academyDayLabel)),
    startTime: range.startTime,
    endTime: range.endTime,
  }));
  return slots.length === 0 ? [newSlot()] : slots;
}

/** 요일 라벨을 월→일 순서의 API 코드로 바꾼다. */
function codesInOrder(labels: ReadonlySet<string>): string[] {
  return academyDayLabels.flatMap((label) => {
    const code = labels.has(label) ? academyDayCode(label) : null;
    return code === null ? [] : [code];
  });
}

/** 저장 전 검증. 첫 오류 문구를 돌려주고, 문제가 없으면 null. */
function validateSlots(slots: readonly AcademyDayTimeRow[], holidays: ReadonlySet<string>): string | null {
  if (slots.length === 0) return "예약 가능 시간을 하나 이상 추가해 주세요";
  if (slots.some((slot) => slot.days.size === 0)) return "시간대마다 요일을 하나 이상 선택해 주세요";
  // 둘 다 0을 채운 HH:mm 이므로 문자열로 비교할 수 있다.
  if (slots.some((slot) => slot.startTime >= slot.endTime)) return "종료 시간은 시작 시간보다 늦어야 해요";
  const allDays = slots.flatMap((slot) => [...slot.days]);
  const uniqueDays = new Set(allDays);
  if (uniqueDays.size !== allDays.length) return "같은 요일이 여러 시간대에 들어 있어요";
  if ([...uniqueDays].some((day) => holidays.has(day))) return "정기 휴무 요일은 예약 시간에 넣을 수 없어요";
  return null;
}

interface TimeEditFormProps {
  /** 저장할 지점 id. null 이면 branchId 없이 저장한다. */
  branchId: number | null;
  initial: AcademyConsultationSettings;
  isSaving: boolean;
  onSavingChange: (isSaving: boolean) => void;
}

const TimeEditForm = ({ branchId, initial, isSaving, onSavingChange }: TimeEditFormProps) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { overlays, showAcademyTimePicker } = useAcademyOverlays();
  const [slotUnit, setSlotUnit] = useState(initial.slotDuration === SLOT_DURATION_60 ? SLOT_UNIT_60 : SLOT_UNIT_30);
  const [holidays, setHolidays] = useState<ReadonlySet<string>>(
    () => new Set(initial.regularClosedDays.map(academyDayLabel)),
  );
  const [slots, setSlots] = useState<readonly AcademyDayTimeRow[]>(() => initialSlots(initial));

  const updateSlot = (index: number, update: (slot: AcademyDayTimeRow) => AcademyDayTimeRow) =>
    setSlots((current) => current.map((slot, i) => (i === index ? update(slot) : slot)));

  const pickTime = async (index: number, isStart: boolean) => {
    if (isSaving) return;
    const slot = slots[index];
    const picked = await showAcademyTimePicker(isStart ? slot.startTime : slot.endTime);
    if (picked === null) return;
    updateSlot(index, (current) => withAcademyDayTimeRowTime(current, picked, { isStart }));
  };

  const save = async () => {
    if (isSaving) return;
    const error = validateSlots(slots, holidays);
    if (error !== null) {
      toast(error);
      return;
    }
    onSavingChange(true);
    try {
      await updateAcademyConsultationSettings({
        branchId,
        timeRanges: slots.map((slot) => ({
          days: codesInOrder(slot.days),
          startTime: slot.startTime,
          endTime: slot.endTime,
        })),
        slotDuration: slotUnit === SLOT_UNIT_60 ? SLOT_DURATION_60 : SLOT_DURATION_30,
        regularClosedDays: codesInOrder(holidays),
      });
      void queryClient.invalidateQueries({ queryKey: consultationSettingsKey(branchId) });
      onSavingChange(false);
      navigate(-1);
    } catch (saveError: unknown) {
      logError("ApiAcademyReservationTimeEditPage.save", saveError);
      toast(apiErrorMessage(saveError, SAVE_ERROR_MESSAGE));
      onSavingChange(false);
    }
  };

  return (
    <>
      {/* 저장 중에는 입력을 막는다. */}
      <div className={cn("flex flex-col gap-7 px-5 pb-6 pt-5", isSaving && "pointer-events-none")}>
        <AcademyFormSection title="예약 단위">
          <div className="flex flex-wrap gap-2">
            {SLOT_UNITS.map((unit) => (
              <AcademyFormChip key={unit} label={unit} isSelected={slotUnit === unit} onTap={() => setSlotUnit(unit)} />
            ))}
          </div>
        </AcademyFormSection>
        <AcademyFormSection title="정기 휴무">
          <AcademyMintDayRow
            isSelected={(day) => holidays.has(day)}
            onToggle={(day) => setHolidays((current) => toggleAcademyDay(current, day))}
          />
        </AcademyFormSection>
        <AcademyFormSection title="예약 가능 시간">
          <div className="flex flex-col gap-4">
            {slots.map((slot, index) => (
              // 줄에는 고유 id 가 없어 앱(ValueKey('time-range-$index'))처럼 순번을 키로 쓴다.
              <div key={index} className="flex flex-col gap-3">
                <AcademyMintDayRow
                  isSelected={(day) => slot.days.has(day)}
                  onToggle={(day) => updateSlot(index, (current) => ({ ...current, days: toggleAcademyDay(current.days, day) }))}
                />
                <AcademyTimeRangeRow
                  startTime={slot.startTime}
                  endTime={slot.endTime}
                  onPickStart={() => void pickTime(index, true)}
                  onPickEnd={() => void pickTime(index, false)}
                  onDelete={
                    slots.length > 1 ? () => setSlots((current) => current.filter((_, i) => i !== index)) : undefined
                  }
                />
              </div>
            ))}
          </div>
          {slots.length < MAX_SLOTS && (
            <div className="mt-3">
              <AcademyDashedButton
                label="예약 시간 추가"
                borderColor={AppColors.gray100}
                dashLength={ADD_BUTTON_DASH_PX}
                gapLength={ADD_BUTTON_DASH_PX}
                onTap={() => setSlots((current) => [...current, newSlot()])}
              />
            </div>
          )}
        </AcademyFormSection>
      </div>
      <AcademySaveBar label="변경하기" onTap={() => void save()} enabled={!isSaving} />
      {overlays}
    </>
  );
};

const ApiAcademyReservationTimeEditPage = () => {
  const [searchParams] = useSearchParams();
  const branchId = branchIdFromParams(searchParams);
  const [isSaving, setIsSaving] = useState(false);

  const settingsQuery = useQuery({
    queryKey: consultationSettingsKey(branchId),
    queryFn: () => fetchAcademyConsultationSettings(branchId),
    ...ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  });
  // 폼은 처음 받은 설정으로 한 번만 채운다(다시 불러와도 입력을 덮어쓰지 않는다).
  const [initial, setInitial] = useState<AcademyConsultationSettings | null>(null);
  if (initial === null && settingsQuery.data !== undefined) setInitial(settingsQuery.data);

  return (
    <AcademyPageFrame>
      <AcademyPageHeader title="예약 시간 변경" height={HEADER_HEIGHT_PX} backEnabled={!isSaving} />
      {initial !== null ? (
        <TimeEditForm branchId={branchId} initial={initial} isSaving={isSaving} onSavingChange={setIsSaving} />
      ) : (
        <AcademyAsync
          query={settingsQuery}
          error={(error) => (
            <AcademyErrorRetryView
              message={apiErrorMessage(error, LOAD_ERROR_MESSAGE)}
              onRetry={() => void settingsQuery.refetch()}
            />
          )}
        >
          {() => null}
        </AcademyAsync>
      )}
    </AcademyPageFrame>
  );
};

export default ApiAcademyReservationTimeEditPage;
