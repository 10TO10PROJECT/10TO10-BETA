import { useState, useRef, useEffect } from "react";
import Logo from "@/components/Logo";
import { useNavigate, useSearchParams } from "react-router-dom";
import { firebaseAuth } from "@/integrations/firebase/client";
import { signInWithPhoneNumber, RecaptchaVerifier, type ConfirmationResult } from "firebase/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChevronLeft, X } from "lucide-react";
import { toast } from "sonner";
import { logError } from "@/lib/errorLogger";
import { sendIdTokenToBackend, type AuthRole } from "@/lib/sendIdTokenToBackend";
import { formatPhoneWithDash, getDigitsOnly } from "@/lib/formatPhone";
import { supabase } from "@/integrations/supabase/client";
import EmailSignupDialog from "@/components/EmailSignupDialog";
import TermsAgreementScreen from "@/components/TermsAgreementScreen";
import booksImage from "@/assets/app/signup/books.png";
import searchIcon from "@/assets/app/signup/search.png";
import parentCompleteImage from "@/assets/app/signup/parent-complete.png";
import studentCompleteImage from "@/assets/app/signup/student-complete.png";
import wordmarkLogo from "@/assets/app/common/logo.png";
import { cn } from "@/lib/utils";
import OptionCard from "@/components/app/my/OptionCard";
import studentIcon from "@/assets/app/signup/student.png";
import parentIcon from "@/assets/app/signup/parent.png";
import adminIcon from "@/assets/app/signup/admin.png";

// 가입 단계는 앱(10TO10-FE)의 회원가입 순서를 그대로 따른다.
type AuthStep =
  | "login"
  | "signup_start"
  | "signup_role"
  | "signup_terms"
  | "signup_phone"
  | "signup_nickname"
  | "signup_school"
  | "signup_grade"
  | "signup_complete";

// 앱 SignupProgress 와 같은 진행률 단계 (전체 7단계)
const SIGNUP_TOTAL_STEPS = 7;
const SIGNUP_PROGRESS_STEP = {
  role: 1,
  terms: 2,
  phone: 3,
  verification: 4,
  nickname: 5,
  school: 6,
  grade: 7,
} as const;

// 앱 닉네임 규칙: 한글·영문·숫자 2~10자
const NICKNAME_PATTERN = /^[가-힣a-zA-Z0-9]{2,10}$/;
const ADMIN_NAME_MAX_LENGTH = 20;

const ELEMENTARY_GRADES = ["초1", "초2", "초3", "초4", "초5", "초6"];
const MIDDLE_GRADES = ["중1", "중2", "중3"];
const HIGH_GRADES = ["고1", "고2", "고3"];

/** 학교 이름으로 학교급을 추정해 고를 수 있는 학년을 정한다. 알 수 없으면 전체를 보여 준다. */
function gradesForSchool(schoolName: string): string[] {
  if (schoolName.includes("초등")) return ELEMENTARY_GRADES;
  if (schoolName.includes("중학")) return MIDDLE_GRADES;
  if (schoolName.includes("고등")) return HIGH_GRADES;
  return [...ELEMENTARY_GRADES, ...MIDDLE_GRADES, ...HIGH_GRADES];
}

const DEFAULT_CHILD_NAME = "자녀";
type AuthMode = "phone" | "email";

/** Firebase 전화 인증이 이 호스트에서 허용되는지. localhost/127.0.0.1은 Firebase에서 불가. */
function isPhoneAuthAllowedHost(): boolean {
  if (typeof window === "undefined") return true;
  const h = window.location.hostname.toLowerCase();
  return h !== "localhost" && h !== "127.0.0.1";
}

/** redirect 쿼리에서 안전한 경로만 반환 (오픈 리다이렉트 방지) */
function getSafeRedirect(searchParams: URLSearchParams): string | null {
  const redirect = searchParams.get("redirect");
  if (!redirect || typeof redirect !== "string") return null;
  const path = redirect.trim();
  if (path === "" || !path.startsWith("/") || path.includes("//")) return null;
  return path;
}

// 앱 SignupStepScaffold 의 제목·설명·입력창 형태
const STEP_TITLE_CLASS = "whitespace-pre-line text-headline-main font-semibold text-app-text";
const STEP_DESCRIPTION_CLASS = "mt-2 text-body-sm text-app-gray-600";
const STEP_INPUT_CLASS = "h-12 px-3.5 text-app-gray-900 placeholder:text-app-gray-400";
const BACK_BUTTON_CLASS = "flex h-11 w-11 items-center justify-center text-app-gray-800";

const AuthPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectAfterAuth = getSafeRedirect(searchParams);
  const roleParam = searchParams.get("role");
  const initialMode: AuthMode =
    searchParams.get("mode") === "email" ? "email" : "phone";
  const initialRole: AuthRole =
    roleParam === "student" || roleParam === "admin" ? roleParam : "parent";

  const [authMode, setAuthMode] = useState<AuthMode>(initialMode);
  const [step, setStep] = useState<AuthStep>(
    searchParams.get("mode") === "signup" ? "signup_start" : "login",
  );
  const [loading, setLoading] = useState(false);
  const [selectedRole, setSelectedRole] = useState<AuthRole>(initialRole);
  // 가입 유형 선택 화면에서 카드를 직접 골랐는지 (앱처럼 고르기 전에는 "다음"이 비활성)
  const [signupRoleChosen, setSignupRoleChosen] = useState(false);
  const [signedUpUserId, setSignedUpUserId] = useState<string | null>(null);
  const [schoolName, setSchoolName] = useState("");
  const [selectedGrade, setSelectedGrade] = useState<string | null>(null);
  
  // Phone auth states
  const [loginPhone, setLoginPhone] = useState("");
  const [loginShowVerification, setLoginShowVerification] = useState(false);
  const [loginVerificationCode, setLoginVerificationCode] = useState("");
  const [verificationSecondsLeft, setVerificationSecondsLeft] = useState(0); // 5분 = 300초
  const confirmationResultRef = useRef<ConfirmationResult | null>(null);
  const recaptchaContainerRef = useRef<HTMLDivElement>(null);
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);
  const [recaptchaKey, setRecaptchaKey] = useState(0);
  const pendingPhoneRef = useRef<string | null>(null);
  const [nickname, setNickname] = useState(""); // 신규 휴대폰 회원가입 플로우 닉네임

  // Email auth states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showSignupDialog, setShowSignupDialog] = useState(false);
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [pendingPasswordChangeUserId, setPendingPasswordChangeUserId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  const resetVerificationState = () => {
    setLoginShowVerification(false);
    setLoginVerificationCode("");
    setVerificationSecondsLeft(0);
    confirmationResultRef.current = null;
    if (recaptchaVerifierRef.current) {
      try {
        recaptchaVerifierRef.current.clear();
      } catch {
        // ignore
      }
      recaptchaVerifierRef.current = null;
    }
  };

  const resetEmailState = () => {
    setEmail("");
    setPassword("");
    setMustChangePassword(false);
    setPendingPasswordChangeUserId(null);
    setNewPassword("");
    setConfirmNewPassword("");
  };

  // Email login handler
  const handleEmailLogin = async () => {
    if (!email.trim() || !password.trim()) {
      toast.error("이메일과 비밀번호를 입력해주세요");
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password.trim(),
      });
      if (error) {
        toast.error(error.message || "로그인에 실패했습니다");
        return;
      }
      if (data?.session?.user?.id) {
        const userId = data.session.user.id;
        const { data: roleData } = await supabase
          .from("user_roles")
          .select("require_password_change")
          .eq("user_id", userId)
          .maybeSingle();

        if (roleData?.require_password_change) {
          setMustChangePassword(true);
          setPendingPasswordChangeUserId(userId);
          setPassword("");
          toast.info("임시 비밀번호로 로그인되었습니다. 새 비밀번호를 설정해주세요.");
          return;
        }

        await navigateByDatabaseRole(userId);
        toast.success("로그인되었습니다");
      }
    } catch (error) {
      logError("email-login", error);
      toast.error("로그인에 실패했습니다");
    } finally {
      setLoading(false);
    }
  };

  // Email signup handler
  const handleEmailSignup = async () => {
    if (!email.trim() || !password.trim()) {
      toast.error("이메일과 비밀번호를 입력해주세요");
      return;
    }
    if (password.length < 6) {
      toast.error("비밀번호는 6자 이상이어야 합니다");
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: password.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: { role: selectedRole },
        },
      });
      if (error) {
        const msg = error.message?.toLowerCase() ?? "";
        if (msg.includes("invalid email") || msg.includes("unable to validate email")) {
          toast.error("유효하지 않은 이메일 형식입니다");
        } else if (msg.includes("already registered") || msg.includes("already in use") || msg.includes("user already exists")) {
          toast.error("이미 가입된 이메일입니다");
        } else if (msg.includes("password")) {
          toast.error("비밀번호는 6자 이상이어야 합니다");
        } else {
          toast.error(error.message || "회원가입에 실패했습니다");
        }
        return;
      }
      if (data?.user?.id) {
        // 트리거가 role을 넣지만, 선택한 역할이 확실히 반영되도록 upsert
        const { error: roleError } = await supabase.from("user_roles").upsert(
          { user_id: data.user.id, role: selectedRole },
          { onConflict: "user_id" }
        );
        if (roleError) {
          logError("email-signup-role", roleError);
        }
        toast.success("회원가입이 완료되었습니다. 이메일을 확인해주세요.");
        setStep("login");
        resetEmailState();
      }
    } catch (error) {
      logError("email-signup", error);
      toast.error("회원가입에 실패했습니다");
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteForcedPasswordChange = async () => {
    if (!pendingPasswordChangeUserId) {
      toast.error("사용자 정보를 확인할 수 없습니다. 다시 로그인해주세요.");
      return;
    }
    if (!newPassword.trim()) {
      toast.error("새 비밀번호를 입력해주세요");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("새 비밀번호는 6자 이상이어야 합니다");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast.error("새 비밀번호 확인이 일치하지 않습니다");
      return;
    }

    setLoading(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (updateError) {
        toast.error(updateError.message || "비밀번호 변경에 실패했습니다");
        return;
      }

      const { error: clearFlagError } = await supabase.functions.invoke("clear-password-change-required");
      if (clearFlagError) {
        toast.error("비밀번호는 변경되었지만 변경 상태 해제에 실패했습니다. 관리자에게 문의해주세요.");
        return;
      }

      setMustChangePassword(false);
      setPendingPasswordChangeUserId(null);
      setNewPassword("");
      setConfirmNewPassword("");
      await navigateByDatabaseRole(pendingPasswordChangeUserId);
      toast.success("비밀번호가 변경되었습니다.");
    } catch (error) {
      logError("email-force-password-change", error);
      toast.error("비밀번호 변경에 실패했습니다");
    } finally {
      setLoading(false);
    }
  };

  // 로그인 후 이동: redirect 쿼리가 있으면 해당 경로, 없으면 역할별 메인. roleOverride(이메일 로그인 시 선택 역할)가 있으면 그 역할 홈으로 이동.
  const navigateByDatabaseRole = async (userId: string) => {
    // 1순위: redirect 쿼리로 돌아가기 (예: 세미나 상세 등)
    if (redirectAfterAuth) {
      navigate(redirectAfterAuth, { replace: true });
      return;
    }

    // 2순위: DB에 저장된 역할 기반 기본 홈으로 이동
    const fallback = "/p/home";
    try {
      const { data: roleData, error } = await supabase
        .from('user_roles')
        .select('role, is_super_admin')
        .eq('user_id', userId)
        .maybeSingle();
      
      if (error) {
        logError('role-fetch', error);
        navigate(fallback);
        return;
      }
      
      // 역할이 없으면 기본 학부모 홈
      if (!roleData) {
        navigate(fallback);
        return;
      }
      
      if (roleData.is_super_admin) {
        navigate("/super/home");
      } else if (roleData.role === "admin") {
        navigate("/admin/home");
      } else if (roleData.role === "student") {
        navigate("/s/home");
      } else {
        navigate("/p/home");
      }
    } catch (error) {
      logError('navigate-by-role', error);
      navigate(fallback);
    }
  };


  const handleLoginRequestCode = () => {
    if (!loginPhone.trim()) {
      toast.error("휴대폰 번호를 입력해주세요");
      return;
    }
    if (!isPhoneAuthAllowedHost()) {
      toast.error("휴대폰 인증은 배포된 주소에서만 가능합니다. localhost에서는 이메일 로그인을 이용해 주세요.");
      return;
    }
    setLoading(true);
    pendingPhoneRef.current = loginPhone.trim();
    setRecaptchaKey((k) => k + 1);
  };

  useEffect(() => {
    if (recaptchaKey === 0) return;
    const phone = pendingPhoneRef.current;
    const container = recaptchaContainerRef.current;
    if (!phone || !container) {
      setLoading(false);
      return;
    }
    pendingPhoneRef.current = null;
    const digits = getDigitsOnly(phone);
    const phoneNum = digits.startsWith("82") ? `+${digits}` : `+82${digits.replace(/^0/, "")}`;
    // key={recaptchaKey}로 매 요청마다 새 div가 마운트되므로, 항상 컨테이너에만 그리면 "already rendered" 방지
    let cancelled = false;
    (async () => {
      try {
        const verifier = new RecaptchaVerifier(firebaseAuth, container, {
          size: "invisible",
        });
        recaptchaVerifierRef.current = verifier;
        if (cancelled) return;
        const result = await signInWithPhoneNumber(firebaseAuth, phoneNum, verifier);
        if (cancelled) return;
        confirmationResultRef.current = result;
        setLoginShowVerification(true);
        setVerificationSecondsLeft(300); // 5분
        toast.success("인증번호가 발송되었습니다. SMS를 확인해주세요.");
      } catch (error: unknown) {
        if (cancelled) return;
        logError("firebase-phone-request", error);
        const code = error && typeof error === "object" && "code" in error ? String((error as { code: string }).code) : "";
        const msg = error && typeof error === "object" && "message" in error ? String((error as { message: string }).message) : "인증번호 발송에 실패했습니다";
        if (code === "auth/invalid-app-credential") {
          toast.error("앱 인증에 실패했습니다. 잠시 후 다시 시도해주세요.");
        } else if (code === "auth/captcha-check-failed") {
          toast.error("이 주소는 휴대폰 인증에 등록되어 있지 않습니다. Firebase 콘솔 → Authentication → 허용된 도메인에 현재 주소를 추가해 주세요.");
        } else if (code === "auth/too-many-requests") {
          toast.error("요청이 너무 많습니다. 잠시 후(몇 분~몇 시간) 다시 시도해 주세요.");
        } else {
          toast.error(msg);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [recaptchaKey]);

  // 5분 입력 제한 타이머
  useEffect(() => {
    if (!loginShowVerification || verificationSecondsLeft <= 0) return;
    const interval = setInterval(() => {
      setVerificationSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [loginShowVerification, verificationSecondsLeft]);

  const handleResendCode = () => {
    if (loading) return;
    if (!loginPhone.trim()) {
      toast.error("휴대폰 번호를 확인해주세요");
      return;
    }
    setLoading(true);
    pendingPhoneRef.current = loginPhone.trim();
    setRecaptchaKey((k) => k + 1);
  };

  /** 가입 6~7단계: 학교·학년 저장. 학부모는 대표 자녀 프로필로, 학생은 본인 프로필로 저장한다. */
  const handleSaveSchoolAndGrade = async () => {
    const school = schoolName.trim();
    if (!signedUpUserId || !school || !selectedGrade) return;
    setLoading(true);
    try {
      if (selectedRole === "student") {
        const { data: existing, error: fetchError } = await supabase
          .from("student_profiles")
          .select("id")
          .eq("user_id", signedUpUserId)
          .maybeSingle();
        if (fetchError) throw fetchError;
        const { error: saveError } = existing
          ? await supabase
              .from("student_profiles")
              .update({ school_name: school, grade: selectedGrade })
              .eq("id", existing.id)
          : await supabase.from("student_profiles").insert({
              user_id: signedUpUserId,
              name: nickname.trim() || "학생",
              school_name: school,
              grade: selectedGrade,
            });
        if (saveError) throw saveError;
      } else {
        const { data: childProfile, error: profileError } = await supabase
          .from("student_profiles")
          .insert({
            name: DEFAULT_CHILD_NAME,
            school_name: school,
            grade: selectedGrade,
            user_id: null,
          })
          .select("id")
          .single();
        if (profileError) throw profileError;
        const { error: relationError } = await supabase.from("parent_child_relations").insert({
          parent_user_id: signedUpUserId,
          student_profile_id: childProfile.id,
          is_primary: true,
        });
        if (relationError) throw relationError;
      }
      setStep("signup_complete");
    } catch (error: unknown) {
      logError("signup-school-grade", error);
      toast.error(
        selectedRole === "student"
          ? "학교 정보를 저장하지 못했습니다. 다시 시도해주세요."
          : "자녀 정보를 저장하지 못했습니다. 다시 시도해주세요.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSignupStart = async () => {
    if (signedUpUserId) {
      await navigateByDatabaseRole(signedUpUserId);
      return;
    }
    navigate(redirectAfterAuth ?? "/p/home", { replace: Boolean(redirectAfterAuth) });
  };

  const formatTimeLeft = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  const handleLoginConfirm = async () => {
    const confirmation = confirmationResultRef.current;
    if (!confirmation || !loginVerificationCode.trim()) {
      toast.error("인증번호를 입력해주세요");
      return;
    }
    setLoading(true);
    try {
      const userCredential = await confirmation.confirm(loginVerificationCode.trim());
      const user = userCredential.user;
      const idToken = await user.getIdToken();
      const { ok, error: backendError, token_hash } = await sendIdTokenToBackend(
        idToken,
        selectedRole,
        false
      );
      if (!ok) {
        toast.error(backendError ?? "서버 인증 처리에 실패했습니다");
        if (backendError?.includes("가입된")) {
          toast.info("회원가입을 진행해 주세요.");
          setStep("signup_terms");
          resetVerificationState();
        }
        return;
      }
      if (token_hash) {
        const { data, error: otpError } = await supabase.auth.verifyOtp({
          token_hash,
          type: "magiclink",
        });
        if (otpError) {
          logError("supabase-verify-otp", otpError);
          toast.error("세션 설정에 실패했습니다. 다시 로그인해주세요.");
          return;
        }
        if (data?.session?.user?.id) {
          await navigateByDatabaseRole(data.session.user.id);
        } else {
          navigate(redirectAfterAuth ?? "/p/home", { replace: Boolean(redirectAfterAuth) });
        }
      } else {
        navigate(redirectAfterAuth ?? "/p/home", { replace: Boolean(redirectAfterAuth) });
      }
      toast.success("로그인되었습니다");
    } catch (error: unknown) {
      logError("firebase-phone-confirm", error);
      const msg = error && typeof error === "object" && "message" in error ? String((error as { message: string }).message) : "인증에 실패했습니다";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  /** 회원가입 플로우: 휴대폰 인증 완료 후 기존/신규 분기 */
  const handleSignupFlowConfirm = async () => {
    const confirmation = confirmationResultRef.current;
    if (!confirmation || !loginVerificationCode.trim()) {
      toast.error("인증번호를 입력해주세요");
      return;
    }
    setLoading(true);
    try {
      const userCredential = await confirmation.confirm(loginVerificationCode.trim());
      const user = userCredential.user;
      const idToken = await user.getIdToken();
      const { ok, error: backendError, token_hash } = await sendIdTokenToBackend(idToken, selectedRole, false);
      if (ok && token_hash) {
        const { data, error: otpError } = await supabase.auth.verifyOtp({
          token_hash,
          type: "magiclink",
        });
        if (otpError) {
          logError("supabase-verify-otp", otpError);
          toast.error("세션 설정에 실패했습니다. 로그인해주세요.");
          return;
        }
        if (data?.session?.user?.id) {
          await navigateByDatabaseRole(data.session.user.id);
        } else {
          navigate(redirectAfterAuth ?? "/p/home", { replace: Boolean(redirectAfterAuth) });
        }
        toast.success("로그인되었습니다");
        return;
      }
      if (!ok && backendError?.includes("가입된")) {
        setStep("signup_nickname");
        resetVerificationState();
        toast.success("인증이 완료되었습니다.");
        return;
      }
      toast.error(backendError ?? "서버 인증 처리에 실패했습니다");
    } catch (error: unknown) {
      logError("firebase-signup-flow-confirm", error);
      const msg = error && typeof error === "object" && "message" in error ? String((error as { message: string }).message) : "인증에 실패했습니다";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  /** 신규 회원: 닉네임 입력 후 회원가입 완료 */
  const handleSignupComplete = async () => {
    const trimmed = nickname.trim();
    if (!trimmed) {
      toast.error(selectedRole === "admin" ? "이름을 입력해주세요" : "닉네임을 입력해주세요");
      return;
    }
    if (selectedRole !== "admin" && !NICKNAME_PATTERN.test(trimmed)) {
      toast.error("닉네임은 한글, 영문, 숫자 2~10자로 입력해주세요");
      return;
    }
    const user = firebaseAuth.currentUser;
    if (!user) {
      toast.error("인증 세션이 만료되었습니다. 휴대폰 인증부터 다시 진행해 주세요.");
      setStep("signup_phone");
      return;
    }
    setLoading(true);
    try {
      const idToken = await user.getIdToken();
      const { ok, error: backendError, token_hash } = await sendIdTokenToBackend(idToken, selectedRole, true, trimmed);
      if (!ok) {
        toast.error(backendError ?? "회원가입에 실패했습니다");
        return;
      }
      let userId: string | null = null;
      if (token_hash) {
        const { data, error: otpError } = await supabase.auth.verifyOtp({
          token_hash,
          type: "magiclink",
        });
        if (otpError) {
          logError("supabase-verify-otp", otpError);
          toast.error("세션 설정에 실패했습니다. 로그인해주세요.");
          return;
        }
        userId = data?.session?.user?.id ?? null;
      }
      if (!userId) {
        // 세션을 만들 수 없는 환경: 예전처럼 홈으로 보낸다.
        navigate(redirectAfterAuth ?? "/p/home", { replace: Boolean(redirectAfterAuth) });
        toast.success("회원가입이 완료되었습니다");
        return;
      }
      setSignedUpUserId(userId);
      if (selectedRole === "admin") {
        // 앱의 학원 관리자 가입: 본인인증 뒤 학원 가입 방식 선택으로 이어진다.
        navigate("/academy/onboarding", { replace: true });
        toast.success("회원가입이 완료되었습니다");
        return;
      }
      setStep("signup_school");
    } catch (error: unknown) {
      logError("firebase-signup-complete", error);
      toast.error("회원가입에 실패했습니다");
    } finally {
      setLoading(false);
    }
  };

  const nicknameTrimmed = nickname.trim();
  const nicknameError =
    selectedRole !== "admin" && nicknameTrimmed && !NICKNAME_PATTERN.test(nicknameTrimmed)
      ? "한글, 영문, 숫자 2~10자로 입력해주세요."
      : null;

  // 가입 단계별 진행률 (앱 SignupProgress). 시작 안내·완료 화면에는 없다.
  const signupProgress: number | null =
    step === "signup_role"
      ? SIGNUP_PROGRESS_STEP.role
      : step === "signup_terms"
        ? SIGNUP_PROGRESS_STEP.terms
        : step === "signup_phone"
          ? loginShowVerification
            ? SIGNUP_PROGRESS_STEP.verification
            : SIGNUP_PROGRESS_STEP.phone
          : step === "signup_nickname"
            ? SIGNUP_PROGRESS_STEP.nickname
            : step === "signup_school"
              ? SIGNUP_PROGRESS_STEP.school
              : step === "signup_grade"
                ? SIGNUP_PROGRESS_STEP.grade
                : null;

  // 단계별 뒤로가기. 계정이 만들어진 뒤(학교 단계)와 완료 화면에서는 되돌아갈 수 없다.
  const signupBack: (() => void) | null =
    step === "login" || step === "signup_start"
      ? () => navigate("/")
      : step === "signup_role"
        ? () => setStep("signup_start")
        : step === "signup_terms"
          ? () => setStep("signup_role")
          : step === "signup_phone"
            ? () => {
                if (loginShowVerification) {
                  resetVerificationState();
                  return;
                }
                setStep("signup_terms");
              }
            : step === "signup_nickname"
              ? () => {
                  resetVerificationState();
                  setStep("signup_phone");
                }
              : step === "signup_grade"
                ? () => setStep("signup_school")
                : null;

  return (
    <div className="flex min-h-screen min-h-dvh flex-col bg-app-shell">
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col bg-white">
        {/* 뒤로가기만 있는 상단 바 (앱 SignupBackAppBar) */}
        <div className="relative flex h-14 shrink-0 items-center px-1">
          <div className="pointer-events-none absolute inset-x-0 flex justify-center">
            <Logo size="sm" showText={false} />
          </div>
          {/* 역할 선택으로 (학원 관리자 로그인은 이메일만 사용) */}
          {authMode === "email" && (
            <button
              type="button"
              onClick={() => {
                resetEmailState();
                if (roleParam === "admin") {
                  navigate("/");
                  return;
                }
                setAuthMode("phone");
                navigate("/auth");
              }}
              className={BACK_BUTTON_CLASS}
              aria-label="역할 선택으로 돌아가기"
            >
              <ChevronLeft className="h-7 w-7" strokeWidth={1.75} />
            </button>
          )}

          {authMode === "phone" && signupBack && (
            <button
              type="button"
              onClick={signupBack}
              className={BACK_BUTTON_CLASS}
              aria-label="뒤로가기"
            >
              <ChevronLeft className="h-7 w-7" strokeWidth={1.75} />
            </button>
          )}
        </div>

        <div className="flex flex-1 flex-col px-6 pb-[35px] pt-10">
          {signupProgress !== null && (
            <div className="-mt-[34px] mb-8 h-2 overflow-hidden rounded bg-app-gray-50">
              <div
                className="h-full rounded bg-app-main transition-all"
                style={{ width: `${(signupProgress / SIGNUP_TOTAL_STEPS) * 100}%` }}
              />
            </div>
          )}

          {/* 가입 시작 안내 (앱 StartPage) */}
          {step === "signup_start" && (
            <div className="-mt-[34px] flex flex-1 flex-col">
              <h2 className={STEP_TITLE_CLASS}>{"우리 동네 학원,\n헤매지 말고 한눈에"}</h2>
              <p className="mt-3 text-body-sm text-app-gray-600">
                10to10에서 학원 탐색부터 관리까지를 경험해보세요.
              </p>
              <div className="mt-10 flex flex-col items-center">
                <img src={booksImage} alt="" className="h-[312px] w-[267px] max-w-full object-contain" />
                <img src={wordmarkLogo} alt="10to10" className="mt-[30px] h-[51px] w-[270px] max-w-full object-contain" />
              </div>
              <Button className="mt-auto w-full" size="lg" onClick={() => setStep("signup_role")}>
                시작하기
              </Button>
            </div>
          )}

          {/* 1단계: 유형 선택 */}
          {step === "signup_role" && (
            <div className="flex flex-1 flex-col">
              <h2 className={STEP_TITLE_CLASS}>{"다음 중\n유형을 선택해주세요"}</h2>
              <p className={STEP_DESCRIPTION_CLASS}>가장 본인에게 적합한 유형을 선택해주세요.</p>
              <div className="mt-24 space-y-4 pb-8">
                {/* 앱과 같이 학생 가입은 아직 열지 않는다. */}
                <OptionCard
                  disabled
                  icon={studentIcon}
                  title="학생으로 시작하기"
                  description="내 시간표를 관리하고 학원을 찾아요"
                  onClick={() => undefined}
                />
                <OptionCard
                  selected={signupRoleChosen && selectedRole === "parent"}
                  icon={parentIcon}
                  title="학부모로 시작하기"
                  description="자녀의 학원과 일정을 관리해요"
                  onClick={() => {
                    setSelectedRole("parent");
                    setSignupRoleChosen(true);
                  }}
                />
                <OptionCard
                  selected={signupRoleChosen && selectedRole === "admin"}
                  icon={adminIcon}
                  title="학원 관리자로 시작하기"
                  description="학원 홍보와 원생 관리가 필요해요"
                  onClick={() => {
                    setSelectedRole("admin");
                    setSignupRoleChosen(true);
                  }}
                />
              </div>
              <Button
                className="mt-auto w-full"
                size="lg"
                disabled={!signupRoleChosen}
                onClick={() => setStep("signup_terms")}
              >
                다음
              </Button>
            </div>
          )}

          {/* 2단계: 약관 동의 */}
          {step === "signup_terms" && (
            <TermsAgreementScreen
              onNext={() => {
                setStep("signup_phone");
                resetVerificationState();
              }}
            />
          )}

          {/* 5단계: 닉네임 (학원 관리자는 이름) */}
          {step === "signup_nickname" && (
            <div className="flex flex-1 flex-col">
              <h2 className={STEP_TITLE_CLASS}>
                {selectedRole === "admin"
                  ? "학원에서 사용할\n이름을 입력해주세요"
                  : "다른 사용자에게 보일\n닉네임을 설정해주세요"}
              </h2>
              <p className={STEP_DESCRIPTION_CLASS}>
                {selectedRole === "admin" ? "학원 구성원에게 보이는 이름이에요." : "특수문자는 입력할 수 없어요."}
              </p>
              <div className="mt-24 pb-8">
                <div className="relative">
                  <Input
                    type="text"
                    placeholder={selectedRole === "admin" ? "이름을 입력해주세요" : "닉네임을 입력해주세요"}
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    className={cn(STEP_INPUT_CLASS, "h-11 pr-10", nicknameError && "border-app-error focus-visible:border-app-error")}
                    maxLength={selectedRole === "admin" ? ADMIN_NAME_MAX_LENGTH : 10}
                  />
                  {nickname && (
                    <button
                      type="button"
                      aria-label="지우기"
                      onClick={() => setNickname("")}
                      className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center text-app-gray-400"
                    >
                      <X className="h-[18px] w-[18px]" />
                    </button>
                  )}
                </div>
                {nicknameError && <p className="mt-2 text-body-sm text-app-error">{nicknameError}</p>}
              </div>
              <Button
                onClick={handleSignupComplete}
                disabled={loading || !nickname.trim() || Boolean(nicknameError)}
                className="mt-auto w-full"
                size="lg"
              >
                {loading ? "처리 중..." : "다음"}
              </Button>
            </div>
          )}

          {/* 6단계: 학교 */}
          {step === "signup_school" && (
            <div className="-mt-3 flex flex-1 flex-col">
              <h2 className="text-headline-main font-semibold text-app-text">
                {selectedRole === "parent" ? "자녀의 학교를 선택해주세요" : "학교를 선택해주세요"}
              </h2>
              <p className="mt-1 text-body-md text-app-gray-600">
                {selectedRole === "parent"
                  ? "자녀가 다니는 학교 이름을 입력해 주세요."
                  : "본인의 소속 학교 이름을 입력해 주세요."}
              </p>
              <div className="relative mt-4">
                <img src={searchIcon} alt="" className="pointer-events-none absolute left-3 top-1/2 h-6 w-6 -translate-y-1/2" />
                <Input
                  type="text"
                  placeholder="학교명"
                  value={schoolName}
                  onChange={(e) => {
                    setSchoolName(e.target.value);
                    setSelectedGrade(null);
                  }}
                  className="h-11 rounded pl-11 text-app-gray-800"
                  maxLength={30}
                />
              </div>
              <Button
                className="mt-auto w-full"
                size="lg"
                disabled={!schoolName.trim()}
                onClick={() => setStep("signup_grade")}
              >
                다음
              </Button>
            </div>
          )}

          {/* 7단계: 학년 */}
          {step === "signup_grade" && (
            <div className="flex flex-1 flex-col">
              <h2 className={STEP_TITLE_CLASS}>
                {selectedRole === "parent" ? "자녀의 학년을\n선택해주세요" : "학년을\n선택해주세요"}
              </h2>
              <p className={STEP_DESCRIPTION_CLASS}>더 나은 서비스를 제공하기 위해 수집하고 있어요.</p>
              <div className="mt-24 grid grid-cols-2 gap-3 pb-8">
                {gradesForSchool(schoolName).map((grade) => (
                  <button
                    key={grade}
                    type="button"
                    aria-pressed={selectedGrade === grade}
                    disabled={loading}
                    onClick={() => setSelectedGrade(grade)}
                    className={cn(
                      "h-12 rounded-lg border px-4 text-left text-title-md",
                      selectedGrade === grade
                        ? "border-app-green2 bg-app-green2/[0.12] font-semibold text-app-green2"
                        : "border-app-gray-100 bg-white text-app-gray-800",
                    )}
                  >
                    {grade}
                  </button>
                ))}
              </div>
              <Button
                className="mt-auto w-full"
                size="lg"
                disabled={loading || !selectedGrade}
                onClick={handleSaveSchoolAndGrade}
              >
                {loading ? "처리 중..." : "다음"}
              </Button>
            </div>
          )}

          {/* 가입 완료 (앱 SignupCompletePage) */}
          {step === "signup_complete" && (
            <div className="-mt-8 flex flex-1 flex-col">
              <h2 className={STEP_TITLE_CLASS}>
                {selectedRole === "student"
                  ? `가입을 축하해요,\n${nickname.trim() || "회원"}학생! 🎉`
                  : `환영합니다,\n${nickname.trim() || "회원"}님! 🎉`}
              </h2>
              <p className={STEP_DESCRIPTION_CLASS}>
                {selectedRole === "student"
                  ? "10to10에서 간편하게 시간표를 관리하고, 나와 맞는 학원도 찾아보세요!"
                  : "자녀 정보를 등록하면 딱 맞는 학원을 추천해드려요."}
              </p>
              <div className="flex flex-1 items-center justify-center px-3.5 py-6">
                <img
                  src={selectedRole === "student" ? studentCompleteImage : parentCompleteImage}
                  alt=""
                  className="h-[222px] object-contain"
                />
              </div>
              <Button className="w-full rounded-lg" size="lg" onClick={handleSignupStart}>
                10to10 시작하기
              </Button>
              <button
                type="button"
                onClick={() =>
                  navigate(selectedRole === "student" ? "/s/preference-test" : "/p/preference-test")
                }
                className="mt-3 h-12 w-full rounded-lg bg-app-green2/[0.12] text-title-md font-medium text-app-green2"
              >
                성향 테스트 하러 가기
              </button>
            </div>
          )}

          {/* 로그인 / 휴대폰 입력 / 이메일 폼 */}
          {(step === "login" || step === "signup_phone") && (
            <div className="flex flex-1 flex-col">
              <h2 className={STEP_TITLE_CLASS}>
                {authMode === "email"
                  ? "관리자 계정으로\n로그인해주세요"
                  : step === "login"
                    ? "휴대폰 번호로\n로그인해주세요"
                    : loginShowVerification
                      ? "문자로 전송된\n인증번호를 입력해주세요"
                      : "본인인증을\n진행해주세요"}
              </h2>
              <p className={STEP_DESCRIPTION_CLASS}>
                {authMode === "email"
                  ? "관리자 계정의 이메일과 비밀번호를 입력해주세요."
                  : step === "login"
                    ? "가입 시 사용한 휴대폰 번호로 인증해주세요."
                    : loginShowVerification
                      ? "입력하신 번호로 인증번호를 보냈어요."
                      : "원활한 서비스 이용을 위해 필요한 정보들이에요."}
              </p>

              {/* Email Auth Form */}
              {authMode === "email" && (
                <div className="mt-8 flex flex-1 flex-col">
                  {mustChangePassword ? (
                    <>
                      <div className="rounded-lg bg-app-yellow-bg px-4 py-3 text-body-sm text-app-coral">
                        임시 비밀번호 로그인 상태입니다. 보안을 위해 새 비밀번호를 설정해주세요.
                      </div>
                      <Input
                        type="password"
                        placeholder="새 비밀번호 (6자 이상)"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className={cn(STEP_INPUT_CLASS, "mt-5")}
                      />
                      <Input
                        type="password"
                        placeholder="새 비밀번호 확인"
                        value={confirmNewPassword}
                        onChange={(e) => setConfirmNewPassword(e.target.value)}
                        className={cn(STEP_INPUT_CLASS, "mb-8 mt-2.5")}
                      />
                      <Button
                        type="button"
                        onClick={handleCompleteForcedPasswordChange}
                        disabled={loading}
                        className="mt-auto w-full"
                        size="lg"
                      >
                        {loading ? "변경 중..." : "새 비밀번호 설정"}
                      </Button>
                    </>
                  ) : (
                    <>
                      <Input
                        type="email"
                        placeholder="이메일"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={STEP_INPUT_CLASS}
                      />
                      <Input
                        type="password"
                        placeholder="비밀번호"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={cn(STEP_INPUT_CLASS, "mb-8 mt-2.5")}
                      />

                      <Button
                        onClick={handleEmailLogin}
                        disabled={loading}
                        className="mt-auto w-full"
                        size="lg"
                      >
                        {loading ? "로그인 중..." : "로그인"}
                      </Button>
                      <Button
                        onClick={() => setShowSignupDialog(true)}
                        disabled={loading}
                        variant="secondary"
                        className="mt-3 w-full rounded-lg"
                        size="lg"
                      >
                        회원가입
                      </Button>
                    </>
                  )}
                  <EmailSignupDialog
                    open={showSignupDialog}
                    onOpenChange={setShowSignupDialog}
                    onSuccess={() => {
                      setStep("login");
                      resetEmailState();
                    }}
                    defaultRole={selectedRole}
                  />
                </div>
              )}

              {authMode === "phone" && (step === "login" || step === "signup_phone") && (
                <div className="mt-8 flex flex-1 flex-col">
                  <div key={recaptchaKey} ref={recaptchaContainerRef} id="firebase-recaptcha" className="sr-only" aria-hidden />
                  <Input
                    type="tel"
                    placeholder="휴대폰 번호 입력"
                    value={loginPhone}
                    onChange={(e) => setLoginPhone(formatPhoneWithDash(e.target.value))}
                    className={STEP_INPUT_CLASS}
                    disabled={loginShowVerification}
                  />
                  {loginShowVerification && (
                    <>
                      <div className="mt-2.5">
                        <div className="relative">
                          <Input
                            type="text"
                            inputMode="numeric"
                            placeholder="6자리 입력"
                            value={loginVerificationCode}
                            onChange={(e) => setLoginVerificationCode(e.target.value)}
                            className={cn(STEP_INPUT_CLASS, "pr-16")}
                          />
                          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-body-sm font-semibold tabular-nums text-app-green2">
                            {formatTimeLeft(verificationSecondsLeft)}
                          </span>
                        </div>
                        <div className="pt-3">
                          <button
                            type="button"
                            onClick={handleResendCode}
                            disabled={loading}
                            className="text-body-sm text-app-gray-600 underline underline-offset-2 disabled:cursor-not-allowed disabled:text-app-gray-400"
                          >
                            {step === "signup_phone"
                              ? "문자가 도착하지 않으셨나요? 인증번호 재발송"
                              : verificationSecondsLeft > 0
                                ? "인증번호가 오지 않나요?"
                                : "인증번호 다시 받기"}
                          </button>
                        </div>
                      </div>
                    </>
                  )}

                  <div className="mt-auto pt-8">
                    {!loginShowVerification ? (
                      <Button
                        id="firebase-phone-auth-button"
                        onClick={handleLoginRequestCode}
                        disabled={loading}
                        className="w-full"
                        size="lg"
                      >
                        {loading ? "발송 중..." : "인증번호 받기"}
                      </Button>
                    ) : step === "login" ? (
                      <Button
                        onClick={handleLoginConfirm}
                        disabled={loading}
                        className="w-full"
                        size="lg"
                      >
                        {loading ? "처리 중..." : "로그인"}
                      </Button>
                    ) : (
                      <Button
                        onClick={handleSignupFlowConfirm}
                        disabled={loading}
                        className="w-full"
                        size="lg"
                      >
                        {loading ? "처리 중..." : "다음"}
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {authMode === "email" ? null : (
                <div className="mt-4 text-center">
                  {step === "login" ? (
                    <p className="text-body-sm text-app-gray-600">
                      계정이 없으신가요?{" "}
                      <button
                        onClick={() => {
                          setStep("signup_start");
                          resetVerificationState();
                          resetEmailState();
                        }}
                        className="font-semibold text-app-green2 underline underline-offset-2"
                      >
                        회원가입
                      </button>
                    </p>
                  ) : (
                    <p className="text-body-sm text-app-gray-600">
                      이미 계정이 있으신가요?{" "}
                      <button
                        onClick={() => {
                          setStep("login");
                          resetVerificationState();
                          resetEmailState();
                        }}
                        className="font-semibold text-app-green2 underline underline-offset-2"
                      >
                        로그인
                      </button>
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Footer */}
          {step === "login" && (
            <p className="pt-4 text-center text-caption-md text-app-gray-400">
              시작하면 서비스 이용약관과 개인정보처리방침에 동의하게 됩니다
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
