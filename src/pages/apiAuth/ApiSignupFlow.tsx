import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import TermsAgreementScreen from "@/components/TermsAgreementScreen";
import OptionCard from "@/components/app/my/OptionCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  checkNicknameAvailable,
  sendOtp,
  setChildInfo,
  setNickname,
  verifyOtp,
  type IdentityCarrier,
  type School,
} from "@/lib/api/auth";
import { ApiError, apiErrorMessage } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import booksImage from "@/assets/app/signup/books.png";
import searchIcon from "@/assets/app/signup/search.png";
import parentCompleteImage from "@/assets/app/signup/parent-complete.png";
import wordmarkLogo from "@/assets/app/common/logo.png";
import studentIcon from "@/assets/app/signup/student.png";
import parentIcon from "@/assets/app/signup/parent.png";
import adminIcon from "@/assets/app/signup/admin.png";
import SchoolSearch from "./SchoolSearch";
import { childGradesForSchoolType, type ChildGrade } from "./grades";
import {
  CarrierGrid,
  IDENTITY_FIELD_CLASS,
  OTP_CODE_LENGTH,
  PHONE_MAX_LENGTH,
  StepFrame,
  digitsOnly,
  isValidPhoneDigits,
} from "./parts";

type SignupStep = "start" | "type" | "terms" | "identity" | "code" | "nickname" | "school" | "grade" | "complete";

// 앱 SignupProgress 와 같은 단계 번호 (전체 7단계)
const PROGRESS = { type: 1, terms: 2, identity: 3, code: 4, nickname: 5, school: 6, grade: 7 } as const;

const NICKNAME_PATTERN = /^[가-힣a-zA-Z0-9]{2,10}$/;
const NICKNAME_FORMAT_ERROR = "2~10자 한글, 영문, 숫자만 가능해요.";
const NICKNAME_DUPLICATE_ERROR = "이미 사용 중인 닉네임이에요.";
const NICKNAME_CHECK_DELAY_MS = 400;
const HTTP_CONFLICT = 409;
const BIRTH_DATE_LENGTH = 6;

interface TermsAgreement {
  service: boolean;
  privacy: boolean;
  marketing: boolean;
}

interface ApiSignupFlowProps {
  /** 시작 안내 화면에서 뒤로 갈 때 */
  onExit: () => void;
  /** 가입을 마치고 "10to10 시작하기"를 눌렀을 때 */
  onDone: () => void;
  /** 학원 관리자가 본인인증을 마쳤을 때. 앱처럼 학원 가입 방식 선택으로 이어진다. */
  onAcademyVerified: () => void;
}

type SignupUserType = "PARENT" | "ACADEMY_STAFF";

/**
 * 앱과 같은 학부모 가입 흐름:
 * 시작 안내 → 유형 → 약관 → 본인인증 → 인증번호 → 닉네임 → 학교 → 학년 → 완료.
 * 학원 관리자는 인증번호 확인 뒤 학원 가입 방식 선택(온보딩)으로 넘어간다.
 * 학생 가입은 앱처럼 열려 있지 않다.
 */
const ApiSignupFlow = ({ onExit, onDone, onAcademyVerified }: ApiSignupFlowProps) => {
  const [step, setStep] = useState<SignupStep>("start");
  const [userType, setUserType] = useState<SignupUserType | null>(null);
  const [terms, setTerms] = useState<TermsAgreement>({ service: false, privacy: false, marketing: false });
  const [name, setName] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [genderDigit, setGenderDigit] = useState("");
  const [carrier, setCarrier] = useState<IdentityCarrier | null>(null);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [nickname, setNicknameValue] = useState("");
  const [nicknameError, setNicknameError] = useState<string | null>(null);
  const [nicknameChecked, setNicknameChecked] = useState(false);
  const [school, setSchool] = useState<School | null>(null);
  const [schoolSearchOpen, setSchoolSearchOpen] = useState(false);
  const [grade, setGrade] = useState<ChildGrade | null>(null);
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);

  const trimmedNickname = nickname.trim();

  // 닉네임 형식을 확인하고, 형식이 맞으면 잠시 뒤 중복 여부를 서버에 묻는다.
  useEffect(() => {
    setNicknameChecked(false);
    if (!trimmedNickname) {
      setNicknameError(null);
      return;
    }
    if (!NICKNAME_PATTERN.test(trimmedNickname)) {
      setNicknameError(NICKNAME_FORMAT_ERROR);
      return;
    }
    setNicknameError(null);
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const available = await checkNicknameAvailable(trimmedNickname);
        if (cancelled) return;
        setNicknameError(available ? null : NICKNAME_DUPLICATE_ERROR);
        setNicknameChecked(available);
      } catch {
        if (!cancelled) setNicknameError("닉네임을 확인하지 못했습니다. 다시 시도해주세요.");
      }
    }, NICKNAME_CHECK_DELAY_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [trimmedNickname]);

  const identity = { name: name.trim(), birthDate, genderDigit };
  const identityComplete =
    identity.name.length > 0 &&
    birthDate.length === BIRTH_DATE_LENGTH &&
    genderDigit.length === 1 &&
    carrier !== null &&
    isValidPhoneDigits(phone);

  const requestCode = async (): Promise<boolean> => {
    try {
      await sendOtp({ phone, ...identity, carrier: carrier ?? undefined });
      return true;
    } catch (error) {
      toast.error(apiErrorMessage(error, "인증번호를 보내지 못했어요."));
      return false;
    }
  };

  const handleSendCode = async () => {
    if (!identityComplete || busy) return;
    setBusy(true);
    const sent = await requestCode();
    setBusy(false);
    if (sent) {
      setCode("");
      setStep("code");
    }
  };

  const handleResend = async () => {
    if (resending) return;
    setResending(true);
    const sent = await requestCode();
    setResending(false);
    if (sent) toast.success("인증번호를 다시 발송했습니다.");
  };

  const handleVerify = async () => {
    if (code.length !== OTP_CODE_LENGTH || busy) return;
    setBusy(true);
    try {
      await verifyOtp({
        phone,
        code,
        ...identity,
        userType: userType ?? "PARENT",
        termsOfService: terms.service,
        privacyPolicy: terms.privacy,
        marketingAgreed: terms.marketing,
      });
      if (userType === "ACADEMY_STAFF") {
        onAcademyVerified();
        return;
      }
      setStep("nickname");
    } catch (error) {
      toast.error(apiErrorMessage(error, "인증번호를 확인하지 못했어요."));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveNickname = async () => {
    if (!nicknameChecked || busy) return;
    setBusy(true);
    try {
      await setNickname(trimmedNickname);
      setStep("school");
    } catch (error) {
      const duplicated = error instanceof ApiError && error.status === HTTP_CONFLICT;
      toast.error(duplicated ? NICKNAME_DUPLICATE_ERROR : apiErrorMessage(error, "닉네임을 저장하지 못했습니다. 다시 시도해주세요."));
    } finally {
      setBusy(false);
    }
  };

  const handleSaveChild = async () => {
    if (!school || !grade || busy) return;
    setBusy(true);
    try {
      await setChildInfo(grade.apiValue, school.id);
      setStep("complete");
    } catch (error) {
      toast.error(apiErrorMessage(error, "자녀 정보를 저장하지 못했습니다. 다시 시도해주세요."));
    } finally {
      setBusy(false);
    }
  };

  if (step === "start") {
    return (
      <StepFrame
        title={"우리 동네 학원,\n헤매지 말고 한눈에"}
        description="10to10에서 학원 탐색부터 관리까지를 경험해보세요."
        onBack={onExit}
        footer={
          <Button className="w-full" size="lg" onClick={() => setStep("type")}>
            시작하기
          </Button>
        }
      >
        <div className="mt-10 flex flex-col items-center">
          <img src={booksImage} alt="" className="h-[312px] w-[267px] max-w-full object-contain" />
          <img src={wordmarkLogo} alt="10to10" className="mt-[30px] h-[51px] w-[270px] max-w-full object-contain" />
        </div>
      </StepFrame>
    );
  }

  if (step === "type") {
    return (
      <StepFrame
        progressStep={PROGRESS.type}
        title={"다음 중\n유형을 선택해주세요"}
        description="가장 본인에게 적합한 유형을 선택해주세요."
        onBack={() => setStep("start")}
        footer={
          <Button className="w-full" size="lg" disabled={userType === null} onClick={() => setStep("terms")}>
            다음
          </Button>
        }
      >
        <div className="mt-24 space-y-4 pb-8">
          <OptionCard
            disabled
            icon={studentIcon}
            title="학생으로 시작하기"
            description="내 시간표를 관리하고 학원을 찾아요"
            onClick={() => undefined}
          />
          <OptionCard
            selected={userType === "PARENT"}
            icon={parentIcon}
            title="학부모로 시작하기"
            description="자녀의 학원과 일정을 관리해요"
            onClick={() => setUserType("PARENT")}
          />
          <OptionCard
            selected={userType === "ACADEMY_STAFF"}
            icon={adminIcon}
            title="학원 관리자로 시작하기"
            description="학원 홍보와 원생 관리가 필요해요"
            onClick={() => setUserType("ACADEMY_STAFF")}
          />
        </div>
      </StepFrame>
    );
  }

  if (step === "terms") {
    return (
      <StepFrame progressStep={PROGRESS.terms} onBack={() => setStep("type")} footer={null}>
        <TermsAgreementScreen
          onNext={(agreed) => {
            setTerms({ service: agreed.service, privacy: agreed.privacy, marketing: agreed.marketing });
            setStep("identity");
          }}
        />
      </StepFrame>
    );
  }

  if (step === "identity") {
    return (
      <StepFrame
        progressStep={PROGRESS.identity}
        title={"본인인증을\n진행해주세요"}
        description="원활한 서비스 이용을 위해 필요한 정보들이에요."
        onBack={() => setStep("terms")}
        footer={
          <Button className="w-full" size="lg" disabled={!identityComplete || busy} onClick={handleSendCode}>
            {busy ? "발송 중..." : "다음"}
          </Button>
        }
      >
        <div className="mt-8 space-y-2.5 pb-4">
          <Input
            type="text"
            autoComplete="name"
            placeholder="이름"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={IDENTITY_FIELD_CLASS}
          />
          <div className="flex items-center gap-2">
            <Input
              type="text"
              inputMode="numeric"
              placeholder="생년월일 6자리"
              value={birthDate}
              maxLength={BIRTH_DATE_LENGTH}
              onChange={(event) => setBirthDate(digitsOnly(event.target.value))}
              className={cn(IDENTITY_FIELD_CLASS, "flex-1")}
            />
            <span className="text-app-gray-400">-</span>
            <div className="flex flex-1 items-center gap-2">
              <Input
                type="text"
                inputMode="numeric"
                aria-label="주민등록번호 뒷자리 첫 숫자"
                value={genderDigit}
                maxLength={1}
                onChange={(event) => setGenderDigit(digitsOnly(event.target.value))}
                className={cn(IDENTITY_FIELD_CLASS, "w-12 px-0 text-center")}
              />
              <span aria-hidden className="tracking-[0.3em] text-app-gray-400">
                ●●●●●●
              </span>
            </div>
          </div>
          <div className="pt-2">
            <CarrierGrid selected={carrier} onSelect={setCarrier} />
          </div>
          <div className="pt-2.5">
            <Input
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              placeholder="'-' 없이 휴대폰번호 입력"
              value={phone}
              maxLength={PHONE_MAX_LENGTH}
              onChange={(event) => setPhone(digitsOnly(event.target.value))}
              className={IDENTITY_FIELD_CLASS}
            />
          </div>
        </div>
      </StepFrame>
    );
  }

  if (step === "code") {
    return (
      <StepFrame
        progressStep={PROGRESS.code}
        title={"문자로 전송된\n인증번호를 입력해주세요"}
        description={
          <button type="button" onClick={handleResend} disabled={resending} className="text-left">
            문자가 도착하지 않으셨나요?{" "}
            <span className="underline underline-offset-2">{resending ? "재발송 중..." : "인증번호 재발송"}</span>
          </button>
        }
        onBack={() => setStep("identity")}
        footer={
          <Button className="w-full" size="lg" disabled={code.length !== OTP_CODE_LENGTH || busy} onClick={handleVerify}>
            {busy ? "확인 중..." : "다음"}
          </Button>
        }
      >
        <div className="mt-24">
          <Input
            autoFocus
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            aria-label="인증번호 6자리"
            placeholder="6자리 입력"
            value={code}
            maxLength={OTP_CODE_LENGTH}
            onChange={(event) => setCode(digitsOnly(event.target.value))}
            className="h-14 rounded border-app-main text-center text-[24px] font-bold tracking-[0.4em] text-app-text placeholder:text-[14px] placeholder:font-normal placeholder:tracking-normal"
          />
        </div>
      </StepFrame>
    );
  }

  if (step === "nickname") {
    return (
      <StepFrame
        progressStep={PROGRESS.nickname}
        title={"다른 사용자에게 보일\n닉네임을 설정해주세요"}
        description="특수문자는 입력할 수 없어요."
        footer={
          <Button className="w-full" size="lg" disabled={!nicknameChecked || busy} onClick={handleSaveNickname}>
            {busy ? "저장 중..." : "다음"}
          </Button>
        }
      >
        <div className="mt-24">
          <div className="relative">
            <Input
              type="text"
              placeholder="닉네임을 입력해주세요"
              value={nickname}
              maxLength={10}
              onChange={(event) => setNicknameValue(event.target.value)}
              className={cn("h-11 pr-10 text-[14px]", nicknameError && "border-app-error focus-visible:border-app-error")}
            />
            {nickname && (
              <button
                type="button"
                aria-label="지우기"
                onClick={() => setNicknameValue("")}
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center text-app-gray-400"
              >
                <X className="h-[18px] w-[18px]" />
              </button>
            )}
          </div>
          {nicknameError && <p className="mt-2 text-body-sm text-app-error">{nicknameError}</p>}
        </div>
      </StepFrame>
    );
  }

  if (step === "school") {
    return (
      <>
        <StepFrame
          progressStep={PROGRESS.school}
          title="자녀의 학교를 선택해주세요"
          description={<span className="text-body-md">자녀가 다니는 학교를 검색하여 선택해 주세요.</span>}
          footer={
            <Button className="w-full" size="lg" disabled={!school} onClick={() => setStep("grade")}>
              다음
            </Button>
          }
        >
          <button
            type="button"
            onClick={() => setSchoolSearchOpen(true)}
            className="mt-4 flex h-11 w-full items-center rounded border border-app-gray-100 bg-white px-3 text-left"
          >
            <img src={searchIcon} alt="" className="h-6 w-6" />
            <span className={cn("ml-2 truncate text-[14px]", school ? "text-app-gray-800" : "text-app-gray-300")}>
              {school?.name ?? "학교명"}
            </span>
          </button>
        </StepFrame>
        {schoolSearchOpen && (
          <SchoolSearch
            onClose={() => setSchoolSearchOpen(false)}
            onSelect={(selected) => {
              setSchool(selected);
              setGrade(null);
              setSchoolSearchOpen(false);
            }}
          />
        )}
      </>
    );
  }

  if (step === "grade") {
    return (
      <StepFrame
        progressStep={PROGRESS.grade}
        title={"자녀의 학년을\n선택해주세요"}
        description="더 나은 서비스를 제공하기 위해 수집하고 있어요."
        onBack={busy ? undefined : () => setStep("school")}
        footer={
          <Button className="w-full" size="lg" disabled={!grade || busy} onClick={handleSaveChild}>
            {busy ? "저장 중..." : "다음"}
          </Button>
        }
      >
        <div className="mt-24 grid grid-cols-2 gap-3 pb-8">
          {childGradesForSchoolType(school?.type ?? "").map((item) => {
            const selected = grade?.apiValue === item.apiValue;
            return (
              <button
                key={item.apiValue}
                type="button"
                aria-pressed={selected}
                disabled={busy}
                onClick={() => setGrade(item)}
                className={cn(
                  "h-12 rounded-lg border px-4 text-left text-[14px]",
                  selected
                    ? "border-app-green2 bg-app-green2/[0.12] text-app-green2"
                    : "border-app-gray-100 bg-white text-app-gray-300",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </StepFrame>
    );
  }

  return (
    <StepFrame
      title={`환영합니다,\n${trimmedNickname || "회원"}님! 🎉`}
      description="자녀 정보를 등록하면 딱 맞는 학원을 추천해드려요."
      footer={
        <Button className="w-full rounded-lg" size="lg" onClick={onDone}>
          10to10 시작하기
        </Button>
      }
    >
      <div className="flex flex-1 items-center justify-center px-3.5 py-6">
        <img src={parentCompleteImage} alt="" className="h-[222px] object-contain" />
      </div>
    </StepFrame>
  );
};

export default ApiSignupFlow;
