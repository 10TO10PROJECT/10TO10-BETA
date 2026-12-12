// 정보 수정하기 화면의 입력 항목들 (앱 academy_profile_edit_page.dart 의 _build…Section).
import type { HTMLAttributes, ReactNode } from "react";
import { Switch } from "@/components/ui/switch";
import { academyGradeGroups, weekdayLabels } from "@/lib/api/academyValueLabels";
import {
  AcademyCompactInput,
  AcademyDashedButton,
  AcademyFieldBoxCompact,
  AcademyMintDayCircle,
  AcademyPalette,
  AcademySmallChip,
  AcademyTimeRangeRow,
  AcademyTintedIcon,
  AppColors,
  acaText,
  toggleAcademyDay,
  type AcademyDayTimeRow,
} from "@/pages/api/academy/shared";
import { emptyBusinessHour, type ProfileEditState } from "./profileEditModel";
import searchIcon from "@/assets/app/signup/search.png";

const CHIP_FONT_SIZE = 11;
const DAY_CIRCLE_SIZE_PX = 43;
const SEARCH_ICON_SIZE_PX = 18;

type InputMode = HTMLAttributes<HTMLInputElement>["inputMode"];

export interface EditSectionProps {
  state: ProfileEditState;
  /** 바뀐 값만 넘겨 상태를 갱신한다. */
  onChange: (changes: Partial<ProfileEditState>) => void;
}

interface SectionProps {
  title: string;
  hint?: string;
  children: ReactNode;
}

/** 굵은 제목 + (있으면) 회색 안내 + 12px 아래 내용 */
const Section = ({ title, hint, children }: SectionProps) => (
  <section>
    <div className="flex items-baseline">
      <h2 className="shrink-0 text-title-md font-bold text-app-text">{title}</h2>
      {hint && <span className="ml-2 min-w-0 flex-1 truncate text-body-sm text-app-gray-500">{hint}</span>}
    </div>
    <div className="mt-3">{children}</div>
  </section>
);

interface SelectChipProps {
  label: string;
  isSelected: boolean;
  onTap: () => void;
}

/** 학원 특징 · 수강 대상 칩 — 선택 시 민트 테두리 + 연민트 배경 */
const SelectChip = ({ label, isSelected, onTap }: SelectChipProps) => (
  <AcademySmallChip
    label={label}
    onTap={onTap}
    color={isSelected ? AppColors.mint : AppColors.gray50}
    borderColor={isSelected ? AppColors.green2 : "transparent"}
    labelStyle={acaText(CHIP_FONT_SIZE, 500, AppColors.gray800, { height: 1 })}
  />
);

interface FieldProps {
  value: string;
  onChange: (value: string) => void;
  hintText: string;
  inputMode?: InputMode;
}

/** 회색 테두리 상자 안의 한 줄 입력 */
const Field = ({ value, onChange, hintText, inputMode }: FieldProps) => (
  <AcademyFieldBoxCompact borderColor={AppColors.gray100}>
    <AcademyCompactInput value={value} onChange={onChange} hintText={hintText} inputMode={inputMode} />
  </AcademyFieldBoxCompact>
);

interface FeatureSectionProps extends EditSectionProps {
  onToggleFeature: (feature: string) => void;
  onAddCustomFeature: () => void;
}

export const FeatureSection = ({ state, onToggleFeature, onAddCustomFeature }: FeatureSectionProps) => (
  <Section title="학원 특징" hint="학원의 주요 수업과 특징을 선택해주세요 | 최대 3개">
    <div className="flex flex-wrap gap-2">
      {state.featureOptions.map((feature) => (
        <SelectChip
          key={feature}
          label={feature}
          isSelected={state.selectedFeatures.has(feature)}
          onTap={() => onToggleFeature(feature)}
        />
      ))}
      <AcademySmallChip
        label="+ 직접 입력"
        onTap={onAddCustomFeature}
        color={AppColors.white}
        borderColor={AppColors.gray200}
        labelStyle={acaText(CHIP_FONT_SIZE, 500, AppColors.gray700, { height: 1 })}
      />
    </div>
  </Section>
);

export const TargetSection = ({ state, onChange }: EditSectionProps) => (
  <Section title="수강 대상" hint="수강 대상을 모두 선택해주세요">
    <div className="flex flex-wrap gap-2">
      {academyGradeGroups.map((target) => (
        <SelectChip
          key={target}
          label={target}
          isSelected={state.selectedTargets.has(target)}
          onTap={() => onChange({ selectedTargets: toggleAcademyDay(state.selectedTargets, target) })}
        />
      ))}
    </div>
  </Section>
);

interface BusinessHourSectionProps extends EditSectionProps {
  onPickTime: (index: number, isStart: boolean) => void;
}

export const BusinessHourSection = ({ state, onChange, onPickTime }: BusinessHourSectionProps) => {
  const updateRow = (index: number, update: (row: AcademyDayTimeRow) => AcademyDayTimeRow) =>
    onChange({ businessHours: state.businessHours.map((row, rowIndex) => (rowIndex === index ? update(row) : row)) });

  return (
    <Section title="운영시간">
      <div className="flex flex-col gap-5">
        {state.businessHours.map((hour, index) => (
          // 줄에는 고유 id 가 없어 위치를 키로 쓴다.
          <div key={index}>
            <p className="text-body-sm font-medium text-app-gray-600">요일</p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {weekdayLabels.map((day) => (
                <AcademyMintDayCircle
                  key={day}
                  size={DAY_CIRCLE_SIZE_PX}
                  label={day}
                  isSelected={hour.days.has(day)}
                  onTap={() => updateRow(index, (row) => ({ ...row, days: toggleAcademyDay(row.days, day) }))}
                />
              ))}
            </div>
            <div className="mt-3">
              <AcademyTimeRangeRow
                startTime={hour.startTime}
                endTime={hour.endTime}
                onPickStart={() => onPickTime(index, true)}
                onPickEnd={() => onPickTime(index, false)}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3">
        <AcademyDashedButton
          label="운영시간 추가"
          onTap={() => onChange({ businessHours: [...state.businessHours, emptyBusinessHour()] })}
        />
      </div>
    </Section>
  );
};

interface AddressSectionProps extends EditSectionProps {
  onSearchAddress: () => void;
}

export const AddressSection = ({ state, onChange, onSearchAddress }: AddressSectionProps) => (
  <Section title="주소">
    {/* 주소 칸은 직접 입력하지 않고 어디를 눌러도 주소 검색을 연다. */}
    <AcademyFieldBoxCompact borderColor={AppColors.gray100} onTap={onSearchAddress}>
      <div className="pointer-events-none min-w-0 flex-1">
        <AcademyCompactInput value={state.address} onChange={() => undefined} hintText="주소를 검색해주세요" />
      </div>
      <AcademyTintedIcon asset={searchIcon} size={SEARCH_ICON_SIZE_PX} color={AcademyPalette.textMuted} className="ml-2" />
    </AcademyFieldBoxCompact>
    <div className="mt-2">
      <Field
        value={state.addressDetail}
        onChange={(addressDetail) => onChange({ addressDetail })}
        hintText="상세 주소를 입력해주세요"
      />
    </div>
  </Section>
);

/** 전화번호 · 웹사이트 · SNS(인스타그램·블로그 두 칸 고정) */
export const ContactSections = ({ state, onChange, divider }: EditSectionProps & { divider: ReactNode }) => (
  <>
    <Section title="전화번호">
      <Field value={state.phone} onChange={(phone) => onChange({ phone })} hintText="전화번호를 입력해주세요" inputMode="tel" />
    </Section>
    {divider}
    <Section title="웹사이트 링크" hint="선택">
      <Field value={state.website} onChange={(website) => onChange({ website })} hintText="https://" inputMode="url" />
    </Section>
    {divider}
    <Section title="SNS 링크" hint="선택">
      <Field value={state.instagram} onChange={(instagram) => onChange({ instagram })} hintText="인스타그램" inputMode="url" />
      <div className="mt-2">
        <Field value={state.blog} onChange={(blog) => onChange({ blog })} hintText="블로그" inputMode="url" />
      </div>
    </Section>
  </>
);

const INTRO_MIN_LINES = 5;

export const IntroSection = ({ state, onChange }: EditSectionProps) => (
  <Section title="학원 소개">
    <div className="min-h-[120px] w-full rounded border border-app-gray-100 p-3">
      <AcademyCompactInput
        value={state.intro}
        onChange={(intro) => onChange({ intro })}
        maxLines={null}
        minLines={INTRO_MIN_LINES}
        hintText="소개글을 적어주세요"
      />
    </div>
  </Section>
);

interface CtaRowProps {
  label: string;
  value: boolean;
  onChanged: (value: boolean) => void;
}

const CtaRow = ({ label, value, onChanged }: CtaRowProps) => (
  <div className="flex items-center">
    <span className="min-w-0 flex-1 text-body-md text-app-gray-800">{label}</span>
    <Switch
      aria-label={label}
      checked={value}
      onCheckedChange={onChanged}
      className="data-[state=checked]:bg-app-green2"
    />
  </div>
);

export const CtaSection = ({ state, onChange }: EditSectionProps) => (
  <Section title="문의 버튼" hint="학부모에게 보여 줄 버튼을 선택해주세요">
    <div className="flex flex-col gap-3">
      <CtaRow
        label="채팅 문의 버튼"
        value={state.isChatEnabled}
        onChanged={(isChatEnabled) => onChange({ isChatEnabled })}
      />
      <CtaRow
        label="방문 상담 신청 버튼"
        value={state.isConsultationEnabled}
        onChanged={(isConsultationEnabled) => onChange({ isConsultationEnabled })}
      />
    </div>
  </Section>
);
