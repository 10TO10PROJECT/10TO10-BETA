// 정보 수정하기 화면 (앱 academy_profile_edit_page.dart).
// 저장 시 바뀐 묶음만 기본 정보 → 소개 → 문의 버튼 순서로 저장한다. 대표 과목은 수정 API 가 없어 편집하지 않는다.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  updateAcademyProfileBasic,
  updateAcademyProfileCta,
  updateAcademyProfileDescription,
  type AcademyProfileOrganization,
} from "@/lib/api/academyProfile";
import { apiErrorMessage } from "@/lib/api/client";
import {
  AcademyAsync,
  AcademyErrorRetryView,
  AcademyLoadingView,
  AcademyPageFrame,
  AcademyPageHeader,
  AcademySaveBar,
  useAcademyOverlays,
  withAcademyDayTimeRowTime,
} from "@/pages/api/academy/shared";
import AddressSearchLayer from "./AddressSearchLayer";
import {
  MAX_FEATURES,
  basicChanges,
  currentBasicFields,
  hasInvalidBusinessHours,
  initialProfileEditState,
  unknownSchedulesOf,
  type BasicFields,
  type ProfileEditState,
} from "./profileEditModel";
import {
  AddressSection,
  BusinessHourSection,
  ContactSections,
  CtaSection,
  FeatureSection,
  IntroSection,
  TargetSection,
} from "./ProfileEditSections";
import { academyProfileKeys, useAcademyProfileQuery } from "./profileQueries";

const PAGE_TITLE = "정보 수정하기";
/** 앱바 56 + 공용 헤더가 그리는 하단 선 1 */
const HEADER_HEIGHT_PX = 57;
const SAVE_ERROR_MESSAGE = "저장하지 못했어요. 잠시 후 다시 시도해 주세요.";
const MAX_FEATURE_NOTICE = "학원 특징은 최대 3개까지 선택할 수 있어요";

/** 서버에 저장된 값. 일부 묶음만 저장에 성공하면 그 묶음만 갱신해 다시 보내지 않는다. */
interface SavedValues {
  basic: BasicFields;
  description: string;
  isChatEnabled: boolean;
  isConsultationEnabled: boolean;
}

const Divider = () => <div className="my-5 h-px w-full bg-app-gray-100" />;

const EditForm = ({ organization: organizationProp }: { organization: AcademyProfileOrganization }) => {
  // 프로필이 다시 불러와져도 처음 받은 값을 기준으로 편집한다.
  const [organization] = useState(organizationProp);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const overlays = useAcademyOverlays();
  const [state, setState] = useState<ProfileEditState>(() => initialProfileEditState(organization));
  const [unknownSchedules] = useState(() => unknownSchedulesOf(organization));
  const [isSaving, setIsSaving] = useState(false);
  const [isSearchingAddress, setIsSearchingAddress] = useState(false);
  const mountedRef = useRef(true);
  const savedRef = useRef<SavedValues>({
    basic: currentBasicFields(state, unknownSchedules, organization.targetGrades),
    description: state.intro.trim(),
    isChatEnabled: state.isChatEnabled,
    isConsultationEnabled: state.isConsultationEnabled,
  });

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const patch = (changes: Partial<ProfileEditState>) => setState((current) => ({ ...current, ...changes }));
  const invalidateProfile = () => void queryClient.invalidateQueries({ queryKey: academyProfileKeys.detail });

  const toggleFeature = (feature: string) => {
    const next = new Set(state.selectedFeatures);
    if (!next.delete(feature)) {
      if (next.size >= MAX_FEATURES) {
        toast(MAX_FEATURE_NOTICE);
        return;
      }
      next.add(feature);
    }
    patch({ selectedFeatures: next });
  };

  const addCustomFeature = async () => {
    const value = await overlays.showAcademyTextInputDialog({ title: "학원 특징 직접 입력", hint: "예) 원어민 수업" });
    if (value === null || value === "" || state.featureOptions.includes(value)) return;
    const canSelect = state.selectedFeatures.size < MAX_FEATURES;
    if (!canSelect) toast(MAX_FEATURE_NOTICE);
    patch({
      featureOptions: [...state.featureOptions, value],
      ...(canSelect ? { selectedFeatures: new Set([...state.selectedFeatures, value]) } : {}),
    });
  };

  const pickTime = async (index: number, isStart: boolean) => {
    const hour = state.businessHours[index];
    const picked = await overlays.showAcademyTimePicker(isStart ? hour.startTime : hour.endTime);
    if (picked === null) return;
    setState((current) => ({
      ...current,
      businessHours: current.businessHours.map((row, rowIndex) =>
        rowIndex === index ? withAcademyDayTimeRowTime(row, picked, { isStart }) : row,
      ),
    }));
  };

  /** 바뀐 묶음만 저장한다. 실패하면 안내를 띄우고 화면을 유지한다. */
  const save = async () => {
    if (isSaving) return;
    const saved = savedRef.current;
    if (hasInvalidBusinessHours(state, saved.basic)) {
      toast("운영시간을 확인해 주세요.");
      return;
    }
    const basic = currentBasicFields(state, unknownSchedules, saved.basic.targetGrades);
    const basicRequest = basicChanges(basic, saved.basic);
    const description = state.intro.trim();
    const isDescriptionChanged = description !== saved.description;
    const { isChatEnabled, isConsultationEnabled } = state;
    const isChatChanged = isChatEnabled !== saved.isChatEnabled;
    const isConsultationChanged = isConsultationEnabled !== saved.isConsultationEnabled;

    if (basicRequest === null && !isDescriptionChanged && !isChatChanged && !isConsultationChanged) {
      navigate(-1);
      return;
    }

    let isAnySaved = false;
    setIsSaving(true);
    try {
      if (basicRequest !== null) {
        await updateAcademyProfileBasic(basicRequest);
        savedRef.current = { ...savedRef.current, basic };
        isAnySaved = true;
      }
      if (isDescriptionChanged) {
        await updateAcademyProfileDescription(description);
        savedRef.current = { ...savedRef.current, description };
        isAnySaved = true;
      }
      if (isChatChanged || isConsultationChanged) {
        await updateAcademyProfileCta({
          ...(isChatChanged ? { ctaChatEnabled: isChatEnabled } : {}),
          ...(isConsultationChanged ? { ctaConsultationEnabled: isConsultationEnabled } : {}),
        });
        savedRef.current = { ...savedRef.current, isChatEnabled, isConsultationEnabled };
      }
      invalidateProfile();
      if (mountedRef.current) navigate(-1);
    } catch (error) {
      // 앞서 저장된 묶음이 프로필 화면에 반영되도록 무효화한다.
      if (isAnySaved) invalidateProfile();
      if (!mountedRef.current) return;
      setIsSaving(false);
      toast(apiErrorMessage(error, SAVE_ERROR_MESSAGE));
    }
  };

  return (
    <AcademyPageFrame>
      <AcademyPageHeader title={PAGE_TITLE} height={HEADER_HEIGHT_PX} backEnabled={!isSaving} />
      <div className="px-5 pb-6 pt-2">
        <FeatureSection
          state={state}
          onChange={patch}
          onToggleFeature={toggleFeature}
          onAddCustomFeature={() => void addCustomFeature()}
        />
        <Divider />
        <TargetSection state={state} onChange={patch} />
        <Divider />
        <BusinessHourSection
          state={state}
          onChange={patch}
          onPickTime={(index, isStart) => void pickTime(index, isStart)}
        />
        <Divider />
        <AddressSection state={state} onChange={patch} onSearchAddress={() => setIsSearchingAddress(true)} />
        <Divider />
        <ContactSections state={state} onChange={patch} divider={<Divider />} />
        <Divider />
        <IntroSection state={state} onChange={patch} />
        <Divider />
        <CtaSection state={state} onChange={patch} />
      </div>
      <AcademySaveBar label="저장" enabled={!isSaving} onTap={() => void save()} />
      {isSearchingAddress && (
        <AddressSearchLayer
          title="학원 주소"
          onSelect={(address) => {
            patch({ address });
            setIsSearchingAddress(false);
          }}
          onClose={() => setIsSearchingAddress(false)}
        />
      )}
      {overlays.overlays}
    </AcademyPageFrame>
  );
};

const EditPageShell = ({ children }: { children: ReactNode }) => (
  <AcademyPageFrame>
    <AcademyPageHeader title={PAGE_TITLE} height={HEADER_HEIGHT_PX} />
    {children}
  </AcademyPageFrame>
);

/** 앱은 프로필 화면이 조직 정보를 넘기지만, 웹은 주소로 바로 열어도 되도록 프로필을 다시 조회한다. */
const ApiAcademyProfileEditPage = () => {
  const profileQuery = useAcademyProfileQuery();

  return (
    <AcademyAsync
      query={profileQuery}
      loading={() => (
        <EditPageShell>
          <AcademyLoadingView />
        </EditPageShell>
      )}
      error={(error) => (
        <EditPageShell>
          <AcademyErrorRetryView
            message={apiErrorMessage(error, "학원 정보를 불러오지 못했어요.")}
            onRetry={() => void profileQuery.refetch()}
          />
        </EditPageShell>
      )}
    >
      {(profile) => <EditForm organization={profile.organization} />}
    </AcademyAsync>
  );
};

export default ApiAcademyProfileEditPage;
