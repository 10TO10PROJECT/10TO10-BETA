// 앱 features/academy/presentation/reservation/academy_reservation_setting_page.dart: 예약 설정 요약 화면.
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import AppBottomBar from "@/components/app/AppBottomBar";
import calendarIcon from "@/assets/app/common/calendar.png";
import clockIcon from "@/assets/app/common/clock.png";
import {
  academyConsultationTimeRanges,
  academyDayRangeLabel,
  fetchAcademyConsultationSettings,
  type AcademyConsultationSettings,
} from "@/lib/api/academyConsultation";
import {
  ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  AcademyBranchSelectorSection,
  AcademyInlineAsync,
  AcademyLoadingView,
  AcademyPageFrame,
  AcademyPageHeader,
  AcademyPalette,
  AcademyTintedIcon,
  acaText,
  useAcademyBranchSelection,
} from "../shared";
import {
  RESERVATION_TIME_EDIT_PATH,
  branchIdFromParams,
  consultationSettingsKey,
  pathWithBranch,
} from "./reservationShared";

/** 앱 SubPageAppBar: 툴바 56 + 구분선 1 */
const HEADER_HEIGHT_PX = 57;
const DEFAULT_INFO_ICON_SIZE = 18;
const CALENDAR_ICON_SIZE = 20;

interface InfoRowProps {
  asset: string;
  text: string;
  iconSize?: number;
}

const InfoRow = ({ asset, text, iconSize = DEFAULT_INFO_ICON_SIZE }: InfoRowProps) => (
  <div className="flex items-center gap-2.5">
    <AcademyTintedIcon asset={asset} size={iconSize} color={AcademyPalette.textMuted} />
    <span className="min-w-0 flex-1" style={acaText(14, 400, AcademyPalette.text)}>
      {text}
    </span>
  </div>
);

/** 예약 단위 · 요일별 시간대 · 정기 휴무 요약 */
const SettingsSummary = ({ settings }: { settings: AcademyConsultationSettings }) => {
  if (!settings.hasSettings) return <InfoRow asset={clockIcon} text="아직 예약 시간을 설정하지 않았어요" />;
  const closedDays = settings.regularClosedDays;
  return (
    <div className="flex flex-col gap-3">
      <InfoRow asset={clockIcon} text={`${settings.slotDuration}분 단위`} />
      {academyConsultationTimeRanges(settings).map((range) => (
        <InfoRow
          key={`${range.startTime}-${range.endTime}`}
          asset={clockIcon}
          text={`${academyDayRangeLabel(range.days)} ${range.startTime} ~ ${range.endTime}`}
        />
      ))}
      <InfoRow
        asset={calendarIcon}
        text={closedDays.length === 0 ? "정기 휴무 없음" : `${academyDayRangeLabel(closedDays)} 정기 휴무`}
        iconSize={CALENDAR_ICON_SIZE}
      />
    </div>
  );
};

const ApiAcademyReservationSettingPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // 처음 보여 줄 지점. 없으면 홈의 현재 지점.
  const branch = useAcademyBranchSelection({ initialBranchId: branchIdFromParams(searchParams) });
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const settingsQuery = useQuery({
    queryKey: consultationSettingsKey(branch.branchId),
    queryFn: () => fetchAcademyConsultationSettings(branch.branchId),
    enabled: branch.branchReady,
    ...ACADEMY_AUTO_DISPOSE_QUERY_OPTIONS,
  });
  /** 설정을 받았을 때만 시간 변경 화면을 열 수 있다. */
  const canEditTime = settingsQuery.data !== undefined;

  const openTimeEdit = () => {
    setIsDropdownOpen(false);
    navigate(pathWithBranch(RESERVATION_TIME_EDIT_PATH, branch.branchId));
  };

  return (
    <AcademyPageFrame className="pb-24" onClick={() => setIsDropdownOpen(false)}>
      <AcademyPageHeader title="예약 설정" height={HEADER_HEIGHT_PX} />
      {!branch.branchReady ? (
        <AcademyLoadingView />
      ) : (
        <div className="px-5 pb-6 pt-5">
          <AcademyBranchSelectorSection
            selected={branch.selectedBranchLabel}
            branches={branch.branchLabels}
            canSwitch={branch.canSwitchBranch}
            isOpen={isDropdownOpen}
            onToggle={() => setIsDropdownOpen(branch.canSwitchBranch && !isDropdownOpen)}
            onSelect={(label) => {
              branch.selectBranchLabel(label);
              setIsDropdownOpen(false);
            }}
          >
            <div className="mt-7 flex flex-col pl-2">
              <span className="mb-3.5" style={acaText(15, 700, AcademyPalette.text)}>
                예약 가능 시간
              </span>
              <AcademyInlineAsync query={settingsQuery} errorMessage="예약 설정을 불러오지 못했어요.">
                {(settings) => <SettingsSummary settings={settings} />}
              </AcademyInlineAsync>
            </div>
          </AcademyBranchSelectorSection>
        </div>
      )}
      <AppBottomBar>
        <button
          type="button"
          disabled={!canEditTime}
          onClick={openTimeEdit}
          className="flex h-12 w-full items-center justify-center rounded-lg border border-app-green2 bg-app-mint text-title-md font-medium text-app-gray-800"
        >
          예약 시간 변경하기
        </button>
      </AppBottomBar>
    </AcademyPageFrame>
  );
};

export default ApiAcademyReservationSettingPage;
