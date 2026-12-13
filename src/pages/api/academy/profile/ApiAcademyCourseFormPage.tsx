// 강좌 추가·수정 화면 (앱 academy_course_form_page.dart).
import { useState } from "react";
import { useParams } from "react-router-dom";
import { toast } from "sonner";
import {
  createAcademyCourse,
  deleteAcademyCourse,
  updateAcademyCourse,
  type AcademyCourse,
} from "@/lib/api/academyProfile";
import { academyCourseTargets } from "@/lib/api/academyValueLabels";
import {
  AcademyActionChip,
  AcademyCompactInput,
  AcademyDashedButton,
  AcademyFieldBoxCompact,
  AcademyFormChip,
  AcademyFormSection,
  AcademyMintDayRow,
  AcademyPalette,
  AcademyTimeRangeRow,
  AppColors,
  acaText,
  toggleAcademyDay,
  withAcademyDayTimeRowTime,
  type AcademyDayTimeRow,
} from "@/pages/api/academy/shared";
import {
  COURSE_FALLBACK_HOUR,
  COURSE_STATUS_OPTIONS,
  courseCreateRequest,
  courseUpdateRequest,
  emptyCourseSchedule,
  hasInvalidCourseSchedule,
  initialCourseFormState,
  type CourseFormState,
} from "./courseFormModel";
import { AcademyItemFormPage, AcademyItemLoader, useAcademyItemForm } from "./itemForm";
import { academyProfileKeys, parseProfileRouteId, useAcademyCoursesQuery } from "./profileQueries";

const MAX_FEE_DIGITS = 10;
const FEE_UNIT_FONT_SIZE = 13.5;

function toggled(values: ReadonlySet<string>, value: string): ReadonlySet<string> {
  const next = new Set(values);
  if (!next.delete(value)) next.add(value);
  return next;
}

interface ChipGroupProps {
  options: readonly string[];
  isSelected: (option: string) => boolean;
  onTap: (option: string) => void;
  /** 칩 뒤에 붙는 `+ 직접 입력` */
  onAddCustom?: () => void;
}

const ChipGroup = ({ options, isSelected, onTap, onAddCustom }: ChipGroupProps) => (
  <div className="flex flex-wrap gap-2">
    {options.map((option) => (
      <AcademyFormChip key={option} label={option} isSelected={isSelected(option)} onTap={() => onTap(option)} />
    ))}
    {onAddCustom && <AcademyActionChip label="+ 직접 입력" onTap={onAddCustom} />}
  </div>
);

interface ScheduleSectionProps {
  schedules: readonly AcademyDayTimeRow[];
  onChange: (schedules: readonly AcademyDayTimeRow[]) => void;
  onPickTime: (index: number, isStart: boolean) => void;
}

const ScheduleSection = ({ schedules, onChange, onPickTime }: ScheduleSectionProps) => (
  <AcademyFormSection title="시간표">
    <div className="flex flex-col gap-4">
      {schedules.map((schedule, index) => (
        // 줄에는 고유 id 가 없어 위치를 키로 쓴다.
        <div key={index} className="flex flex-col gap-3">
          {/* 다른 줄에서 이미 고른 요일은 흐리게 두고 고를 수 없게 한다. */}
          <AcademyMintDayRow
            isSelected={(day) => schedule.days.has(day)}
            isDisabled={(day) =>
              !schedule.days.has(day) && schedules.some((row, rowIndex) => rowIndex !== index && row.days.has(day))
            }
            onToggle={(day) =>
              onChange(
                schedules.map((row, rowIndex) =>
                  rowIndex === index ? { ...row, days: toggleAcademyDay(row.days, day) } : row,
                ),
              )
            }
          />
          <AcademyTimeRangeRow
            startTime={schedule.startTime}
            endTime={schedule.endTime}
            onPickStart={() => onPickTime(index, true)}
            onPickEnd={() => onPickTime(index, false)}
            onDelete={
              schedules.length > 1 ? () => onChange(schedules.filter((_, rowIndex) => rowIndex !== index)) : undefined
            }
          />
        </div>
      ))}
    </div>
    <div className="mt-3">
      <AcademyDashedButton
        label="시간표 추가"
        borderColor={AppColors.gray200}
        dashLength={2}
        gapLength={2}
        onTap={() => onChange([...schedules, emptyCourseSchedule()])}
      />
    </div>
  </AcademyFormSection>
);

/** initial 이 null 이면 새 강좌를 추가한다. */
const CourseForm = ({ initial: initialProp }: { initial: AcademyCourse | null }) => {
  // 목록이 다시 불러와져도 처음 받은 값을 기준으로 비교한다.
  const [initial] = useState(initialProp);
  const form = useAcademyItemForm(academyProfileKeys.courses);
  const [state, setState] = useState<CourseFormState>(() => initialCourseFormState(initial));
  const patch = (changes: Partial<CourseFormState>) => setState((current) => ({ ...current, ...changes }));

  const isEdit = initial !== null;
  const canSave = !form.isSaving && state.title.trim() !== "";

  /** 새 강좌면 추가(POST), 수정이면 바뀐 필드만 보낸다(PATCH). */
  const save = async () => {
    if (!canSave) return;
    if (hasInvalidCourseSchedule(state, initial)) {
      toast("시간표를 확인해 주세요.");
      return;
    }
    if (initial === null) {
      await form.submitAndPop(() => createAcademyCourse(courseCreateRequest(state)));
      return;
    }
    const update = courseUpdateRequest(state, initial);
    if (update === null) {
      form.close();
      return;
    }
    await form.submitAndPop(() => updateAcademyCourse(initial.id, update));
  };

  const remove = async () => {
    if (initial === null) return;
    await form.confirmDeleteAndPop({
      title: "강좌 삭제",
      message: "삭제한 강좌 정보는 되돌릴 수 없어요.",
      request: () => deleteAcademyCourse(initial.id),
    });
  };

  const showFeatureInputDialog = async () => {
    const value = await form.overlays.showAcademyTextInputDialog({ title: "강좌 특징 직접 입력", hint: "예) 특강" });
    if (value === null || value === "") return;
    setState((current) => ({
      ...current,
      featureOptions: current.featureOptions.includes(value) ? current.featureOptions : [...current.featureOptions, value],
      selectedFeatures: new Set([...current.selectedFeatures, value]),
    }));
  };

  const pickTime = async (index: number, isStart: boolean) => {
    const row = state.schedules[index];
    const picked = await form.overlays.showAcademyTimePicker(isStart ? row.startTime : row.endTime, {
      fallbackHour: COURSE_FALLBACK_HOUR,
    });
    if (picked === null) return;
    setState((current) => ({
      ...current,
      schedules: current.schedules.map((schedule, rowIndex) =>
        rowIndex === index ? withAcademyDayTimeRowTime(schedule, picked, { isStart }) : schedule,
      ),
    }));
  };

  return (
    <AcademyItemFormPage
      title={isEdit ? "강좌 수정" : "강좌 추가"}
      isEdit={isEdit}
      isSaving={form.isSaving}
      canSave={canSave}
      onSave={() => void save()}
      onDelete={() => void remove()}
      overlays={form.overlays.overlays}
    >
      <AcademyFormSection title="모집 상태">
        <ChipGroup
          options={COURSE_STATUS_OPTIONS}
          isSelected={(status) => state.status === status}
          onTap={(status) => patch({ status })}
        />
      </AcademyFormSection>
      <AcademyFormSection title="강좌 특징">
        <ChipGroup
          options={state.featureOptions}
          isSelected={(feature) => state.selectedFeatures.has(feature)}
          onTap={(feature) => patch({ selectedFeatures: toggled(state.selectedFeatures, feature) })}
          onAddCustom={() => void showFeatureInputDialog()}
        />
      </AcademyFormSection>
      <AcademyFormSection title="수강 대상">
        <ChipGroup
          options={academyCourseTargets}
          isSelected={(target) => state.selectedTargets.has(target)}
          onTap={(target) => patch({ selectedTargets: toggled(state.selectedTargets, target) })}
        />
      </AcademyFormSection>
      <AcademyFormSection title="강좌명">
        <AcademyFieldBoxCompact borderColor={AppColors.gray100}>
          <AcademyCompactInput value={state.title} onChange={(title) => patch({ title })} hintText="강좌명을 입력해주세요" />
        </AcademyFieldBoxCompact>
      </AcademyFormSection>
      <AcademyFormSection title="가격">
        <div className="flex items-center">
          <div className="min-w-0 flex-1">
            <AcademyFieldBoxCompact borderColor={AppColors.gray100}>
              <AcademyCompactInput
                value={state.price}
                // 숫자만, 최대 10자리
                onChange={(value) => patch({ price: value.replace(/\D/g, "").slice(0, MAX_FEE_DIGITS) })}
                inputMode="numeric"
                hintText="0"
              />
            </AcademyFieldBoxCompact>
          </div>
          <span className="ml-2.5 shrink-0" style={acaText(FEE_UNIT_FONT_SIZE, 500, AcademyPalette.textSub)}>
            원 / 월
          </span>
        </div>
      </AcademyFormSection>
      <ScheduleSection
        schedules={state.schedules}
        onChange={(schedules) => patch({ schedules })}
        onPickTime={(index, isStart) => void pickTime(index, isStart)}
      />
    </AcademyItemFormPage>
  );
};

const CourseEditLoader = ({ courseId }: { courseId: number | null }) => {
  const query = useAcademyCoursesQuery();
  return (
    <AcademyItemLoader query={query} itemId={courseId} title="강좌 수정" errorMessage="강좌 정보를 불러오지 못했어요.">
      {(course) => <CourseForm key={course.id} initial={course} />}
    </AcademyItemLoader>
  );
};

const ApiAcademyCourseFormPage = () => {
  const { courseId } = useParams();
  if (courseId === undefined) return <CourseForm initial={null} />;
  return <CourseEditLoader courseId={parseProfileRouteId(courseId)} />;
};

export default ApiAcademyCourseFormPage;
