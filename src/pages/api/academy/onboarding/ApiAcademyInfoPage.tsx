// 앱 signup/presentation/academy_info_page.dart: 학원 정보 입력. 입력값은 서류 첨부 화면에서 함께 등록한다.
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { academyInfoDraftSchema, type AcademyInfoDraft } from "@/lib/api/academyOnboarding";
import { StepFrame } from "@/pages/apiAuth/parts";
import { AddressSearchOverlay } from "./AddressSearchOverlay";
import {
  ONBOARDING_INPUT_CLASS,
  ONBOARDING_PATHS,
  ONBOARDING_PROGRESS,
  ONBOARDING_SIDE_BUTTON_CLASS,
  OnboardingFieldLabel,
  OnboardingNextButton,
  useOnboardingMode,
} from "./parts";

const PHONE_MAX_DIGITS = 11;
const PHONE_FIRST_GROUP_END = 3;
const PHONE_SECOND_GROUP_END = 7;

/** 앱 formatPhoneInput: 입력 중인 번호를 `010-1234-5678` 형태로 끊는다. 11자리를 넘으면 버린다. */
function formatPhoneInput(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, PHONE_MAX_DIGITS);
  if (digits.length <= PHONE_FIRST_GROUP_END) return digits;
  const head = digits.slice(0, PHONE_FIRST_GROUP_END);
  if (digits.length <= PHONE_SECOND_GROUP_END) return `${head}-${digits.slice(PHONE_FIRST_GROUP_END)}`;
  return `${head}-${digits.slice(PHONE_FIRST_GROUP_END, PHONE_SECOND_GROUP_END)}-${digits.slice(PHONE_SECOND_GROUP_END)}`;
}

const EMPTY_DRAFT: AcademyInfoDraft = { name: "", representativeName: "", phone: "", address: "" };

/** 서류 첨부 화면에서 뒤로 왔을 때 history 에 남겨 둔 입력값을 되살린다. */
function readSavedDraft(state: unknown): AcademyInfoDraft {
  const parsed = academyInfoDraftSchema.safeParse((state as { draft?: unknown } | null)?.draft);
  return parsed.success ? { ...EMPTY_DRAFT, ...parsed.data } : EMPTY_DRAFT;
}

const ApiAcademyInfoPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { inSignup, withMode } = useOnboardingMode();
  const [draft, setDraft] = useState<AcademyInfoDraft>(() => readSavedDraft(location.state));
  const [isSearchingAddress, setIsSearchingAddress] = useState(false);

  const canNext = draft.name.trim().length > 0 && draft.representativeName.trim().length > 0;
  const setField = (field: keyof AcademyInfoDraft, value: string) => setDraft((current) => ({ ...current, [field]: value }));

  const goNext = () => {
    if (!canNext) return;
    const trimmed: AcademyInfoDraft = {
      name: draft.name.trim(),
      representativeName: draft.representativeName.trim(),
      phone: (draft.phone ?? "").trim(),
      address: (draft.address ?? "").trim(),
    };
    // 뒤로 왔을 때 입력값이 남도록 이 화면의 history 항목에도 적어 둔다.
    navigate(`${location.pathname}${location.search}`, { replace: true, state: { draft: trimmed } });
    navigate(withMode(ONBOARDING_PATHS.documents), { state: { draft: trimmed } });
  };

  return (
    <StepFrame
      progressStep={inSignup ? ONBOARDING_PROGRESS.info : undefined}
      title={"학원 정보를\n입력해주세요"}
      description="원활한 관리를 위해 필요한 정보들이에요 :)"
      onBack={() => navigate(-1)}
      footer={<OnboardingNextButton onPressed={canNext ? goNext : undefined} rounded="lg" />}
    >
      <div className="mt-[52px] flex flex-col gap-5 pb-6">
        <div>
          <OnboardingFieldLabel htmlFor="academy-name">학원명</OnboardingFieldLabel>
          <input
            id="academy-name"
            type="text"
            value={draft.name}
            enterKeyHint="next"
            placeholder="학원명을 입력해주세요."
            onChange={(event) => setField("name", event.target.value)}
            className={`${ONBOARDING_INPUT_CLASS} mt-2`}
          />
        </div>
        <div>
          <OnboardingFieldLabel htmlFor="academy-representative">대표자명</OnboardingFieldLabel>
          <input
            id="academy-representative"
            type="text"
            value={draft.representativeName}
            enterKeyHint="next"
            placeholder="대표자명을 입력해주세요."
            onChange={(event) => setField("representativeName", event.target.value)}
            className={`${ONBOARDING_INPUT_CLASS} mt-2`}
          />
        </div>
        <div>
          <OnboardingFieldLabel htmlFor="academy-phone" required={false}>
            학원 전화번호
          </OnboardingFieldLabel>
          <input
            id="academy-phone"
            type="tel"
            inputMode="tel"
            value={draft.phone ?? ""}
            enterKeyHint="next"
            placeholder="학원 전화번호를 입력해주세요"
            onChange={(event) => setField("phone", formatPhoneInput(event.target.value))}
            className={`${ONBOARDING_INPUT_CLASS} mt-2 text-app-gray-900`}
          />
        </div>
        <div>
          <OnboardingFieldLabel htmlFor="academy-address" required={false}>
            학원 위치
          </OnboardingFieldLabel>
          <div className="mt-2 flex gap-2">
            <input
              id="academy-address"
              type="text"
              readOnly
              value={draft.address ?? ""}
              placeholder="주소를 검색해주세요"
              onClick={() => setIsSearchingAddress(true)}
              className={`${ONBOARDING_INPUT_CLASS} min-w-0 flex-1 cursor-pointer`}
            />
            <button type="button" onClick={() => setIsSearchingAddress(true)} className={ONBOARDING_SIDE_BUTTON_CLASS}>
              찾기
            </button>
          </div>
        </div>
      </div>
      {isSearchingAddress && (
        <AddressSearchOverlay
          title="학원 주소"
          onSelect={(address) => {
            setField("address", address);
            setIsSearchingAddress(false);
          }}
          onClose={() => setIsSearchingAddress(false)}
        />
      )}
    </StepFrame>
  );
};

export default ApiAcademyInfoPage;
