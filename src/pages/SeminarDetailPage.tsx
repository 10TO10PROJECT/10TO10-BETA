import { useEffect, useState, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import type { SurveyField, SurveyAnswer } from "@/types/surveyField";
import { supabase } from "@/integrations/supabase/client";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ImageCarouselWithIndicators from "@/components/ImageCarouselWithIndicators";
import AppHeader from "@/components/app/AppHeader";
import AppBottomBar from "@/components/app/AppBottomBar";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  Share2,
  Heart,
  AlertCircle,
  Image as ImageIcon,
  Minus,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import { logError } from "@/lib/errorLogger";
import { seminarApplicationSchema, validateInput } from "@/lib/validation";
import SurveyFormRenderer from "@/components/SurveyFormRenderer";
import {
  SeminarContentFooter,
  SeminarContentSections,
  SeminarDeadlineBand,
} from "@/components/SeminarContentBlocks";
import { getSeminarContent } from "@/content/seminarContent";

interface Seminar {
  id: string;
  academy_id: string | null;
  author_id: string | null;
  title: string;
  description: string | null;
  date: string;
  location: string | null;
  image_url: string | null;
  capacity: number | null;
  status: "recruiting" | "closed";
  subject: string | null;
  target_grade: string | null;
  custom_questions: string[] | null;
  academy?: {
    name: string;
    address: string | null;
    profile_image: string | null;
  } | null;
  author?: {
    user_name: string | null;
  } | null;
}

const PARENT_COUNT_RANGE = { min: 1, max: 2 };
const STUDENT_COUNT_RANGE = { min: 0, max: 2 };

function parseSeminarLocation(location: string | null) {
  if (!location) return { name: "", detail: "", address: "" };
  try {
    const parsed = JSON.parse(location);
    return {
      name: parsed.name || "",
      detail: parsed.detail || "",
      address: parsed.address || "",
    };
  } catch {
    return { name: location, detail: "", address: "" };
  }
}

/** 숫자만 입력해도 010-0000-0000 형식으로 맞춘다 */
function formatPhoneNumber(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length < 4) return digits;
  if (digits.length < 8) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  if (digits.length === 10) return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`;
}

interface CountStepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

/** 앱 신청 화면의 인원 카운터: − | 테두리 상자(N명) | + */
const CountStepper = ({ label, value, min, max, onChange }: CountStepperProps) => (
  <div className="flex items-center">
    <span className="w-12 shrink-0 text-body-md text-app-text">{label}</span>
    <button
      type="button"
      aria-label={`${label} 인원 줄이기`}
      disabled={value <= min}
      onClick={() => onChange(value - 1)}
      className="flex h-[52px] w-11 shrink-0 items-center justify-center text-app-gray-400 disabled:text-app-gray-300"
    >
      <Minus className="h-6 w-6" />
    </button>
    <div className="flex h-11 flex-1 items-center justify-center gap-1 rounded border border-app-gray-100 bg-white text-body-md text-app-text">
      <span className="tabular-nums">{value}</span>
      <span>명</span>
    </div>
    <button
      type="button"
      aria-label={`${label} 인원 늘리기`}
      disabled={value >= max}
      onClick={() => onChange(value + 1)}
      className="flex h-[52px] w-11 shrink-0 items-center justify-center text-app-green2 disabled:text-app-gray-300"
    >
      <Plus className="h-6 w-6" />
    </button>
  </div>
);

/** 앱 SeminarTag: radius 4, 좌우 8·상하 2, 12px Medium */
const SeminarTag = ({ className, children }: { className: string; children: ReactNode }) => (
  <span className={`inline-flex items-center rounded px-2 py-0.5 text-body-sm font-medium ${className}`}>
    {children}
  </span>
);

/** 앱 LabelValueRow: 40px 폭 라벨(#9B9B9B) + 값(#4A4A4A) */
const DetailRow = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-start text-body-md">
    <dt className="w-10 shrink-0 text-app-gray-500">{label}</dt>
    <dd className="min-w-0 flex-1 text-app-gray-800">{children}</dd>
  </div>
);

const APPLY_INPUT_CLASS = "h-11 rounded px-2 placeholder:text-app-gray-400";
const APPLY_LABEL_CLASS = "block text-body-md font-normal text-app-text";
const PRIMARY_CTA_CLASS =
  "w-full rounded-lg bg-app-main text-title-md font-medium text-white hover:bg-app-main/90";

function renderBoldText(text: string, strongClassName?: string) {
  return text.split(/(\*\*[^*]+\*\*)/).map((part, i) =>
    part.startsWith("**") && part.endsWith("**")
      ? <strong key={i} className={strongClassName}>{part.slice(2, -2)}</strong>
      : part
  );
}

/** 직접 링크로 들어온 경우(앱 내 이전 페이지 없음) true */
function isDirectEntry(): boolean {
  if (typeof window === "undefined") return false;
  const ref = document.referrer || "";
  const origin = window.location.origin;
  return !ref || !ref.startsWith(origin);
}

const SeminarDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const directEntryRef = useRef(isDirectEntry());
  const [seminar, setSeminar] = useState<Seminar | null>(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [applicationCount, setApplicationCount] = useState(0);
  const [hasApplied, setHasApplied] = useState(false);
  const [myApplication, setMyApplication] = useState<any>(null);
  const [isLiked, setIsLiked] = useState(false);
  const [showCompletionDialog, setShowCompletionDialog] = useState(false);
  const [isPhoneAutoFilled, setIsPhoneAutoFilled] = useState(false);

  // Form state
  const [parentName, setParentName] = useState("");
  const [parentPhone, setParentPhone] = useState("");
  const [parentCount, setParentCount] = useState(1);
  const [studentCount, setStudentCount] = useState(0);
  const [customAnswers, setCustomAnswers] = useState<Record<string, string>>({});
  const surveyFormRef = useRef<{ triggerSubmit: () => void; isValid: () => boolean; getAnswers: () => Record<string, SurveyAnswer> } | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user && id) {
        checkExistingApplication(session.user.id);
      }

      if (session?.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("phone")
          .eq("id", session.user.id)
          .maybeSingle();

        // 로그인 사용자는 프로필 전화번호를 기본값으로 사용
        const phoneFromProfile = profile?.phone?.trim() || session.user.phone?.trim() || "";
        if (phoneFromProfile) {
          setParentPhone(phoneFromProfile);
          setIsPhoneAutoFilled(true);
        }
      }
    });

    if (id) {
      fetchSeminar();
      fetchApplicationCount();
    }
  }, [id]);

  const fetchSeminar = async () => {
    try {
      const { data, error } = await supabase
        .from("seminars")
        .select(`
          *,
          academy:academies (
            name,
            address,
            profile_image
          )
        `)
        .eq("id", id)
        .maybeSingle();

      if (error) throw error;
      
      // If no academy, fetch author name
      let seminarData = data as any;
      if (seminarData && !seminarData.academy_id && seminarData.author_id) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("user_name")
          .eq("id", seminarData.author_id)
          .maybeSingle();
        
        if (profile) {
          seminarData = { ...seminarData, author: profile };
        }
      }
      
      setSeminar(seminarData);
    } catch (error) {
      logError("fetch-seminar", error);
      toast.error("설명회 정보를 불러올 수 없습니다");
    } finally {
      setLoading(false);
    }
  };

  const fetchApplicationCount = async () => {
    try {
      const { data, error } = await supabase
        .rpc("get_seminar_application_count", { _seminar_id: id });

      if (error) throw error;
      setApplicationCount(data ?? 0);
    } catch (error) {
      logError("fetch-application-count", error);
    }
  };

  const checkExistingApplication = async (userId: string) => {
    try {
      const { data } = await supabase
        .from("seminar_applications")
        .select("*")
        .eq("seminar_id", id)
        .eq("user_id", userId)
        .maybeSingle();

      if (data) {
        setHasApplied(true);
        setMyApplication(data);
      }
    } catch (error) {
      logError("check-application", error);
    }
  };

  const handleApply = async () => {
    // Collect survey answers
    const surveyFieldsList: SurveyField[] = (seminar as any).survey_fields || [];
    let surveyAnswers: Record<string, SurveyAnswer> = {};
    if (surveyFieldsList.length > 0 && surveyFormRef.current) {
      const isValid = surveyFormRef.current.isValid();
      if (!isValid) {
        toast.error('설문 항목을 모두 확인해주세요');
        return;
      }
      surveyAnswers = surveyFormRef.current.getAnswers();
    }

    if (!parentName.trim()) {
      toast.error('학부모 이름을 입력해주세요');
      return;
    }
    if (!parentPhone.trim()) {
      toast.error('전화번호를 입력해주세요');
      return;
    }

    const pCount = parentCount;
    const sCount = studentCount;
    if (pCount + sCount <= 0) {
      toast.error('참석 인원을 입력해주세요');
      return;
    }

    setSubmitting(true);
    try {
      // All seminar applications start as pending (requires admin approval)
      const applicationStatus = 'pending';

      const { error } = await supabase.from("seminar_applications").insert({
        seminar_id: id,
        user_id: user?.id ?? null,
        student_name: parentName.trim(),
        attendee_count: pCount + sCount,
        status: applicationStatus,
        custom_answers: (Object.keys(surveyAnswers).length > 0 
          ? { ...surveyAnswers, _parentPhone: parentPhone.trim(), _parentCount: pCount, _studentCount: sCount } 
          : { _parentPhone: parentPhone.trim(), _parentCount: pCount, _studentCount: sCount }) as any,
      } as any);

      if (error) throw error;

      // 쏘다 알림톡 발송 (fire-and-forget, 로그인 시에만 Edge Function JWT 검증 통과)
      if (user?.id) {
        supabase.functions.invoke('notify-seminar-event', {
          body: {
            eventType: 'seminar_application',
            seminarId: id,
            applicantUserId: user.id,
            applicantName: parentName.trim(),
          },
        }).catch(() => {});
      }

      setHasApplied(true);
      setMyApplication({ student_name: parentName.trim() });
      fetchApplicationCount();
      setShowCompletionDialog(true);
    } catch (error) {
      logError("apply-seminar", error);
      toast.error("신청이 저장되지 않았어요. 잠시 후 다시 눌러 주세요.");
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setParentName("");
    setParentPhone("");
    setParentCount(PARENT_COUNT_RANGE.min);
    setStudentCount(STUDENT_COUNT_RANGE.min);
    setCustomAnswers({});
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("ko-KR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("ko-KR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getDDay = (dateString: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const seminarDate = new Date(dateString);
    seminarDate.setHours(0, 0, 0, 0);
    const diffTime = seminarDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return "D-Day";
    if (diffDays > 0) return `D-${diffDays}`;
    return null;
  };

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: seminar?.title || "설명회",
          text: `${seminar?.academy?.name || "학원"} - ${seminar?.title}`,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        toast.success("링크가 복사되었습니다");
      }
    } catch (error) {
      logError("share", error);
    }
  };

  const handleLike = () => {
    setIsLiked(!isLiked);
    toast.success(isLiked ? "찜 목록에서 삭제되었습니다" : "찜 목록에 추가되었습니다");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-app-shell flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-app-main" />
      </div>
    );
  }

  const handleBackToMain = () => {
    if (directEntryRef.current) {
      const segment = location.pathname.split("/").filter(Boolean)[0];
      navigate(segment ? `/${segment}/home` : "/p/home");
    } else {
      navigate(-1);
    }
  };

  if (!seminar) {
    return (
      <div className="min-h-screen bg-app-shell flex flex-col items-center justify-center gap-4 px-6">
        <AlertCircle className="w-12 h-12 text-app-gray-400" />
        <p className="text-title-md text-app-gray-600 text-center">설명회를 찾을 수 없습니다</p>
        <Button onClick={handleBackToMain}>뒤로 가기</Button>
      </div>
    );
  }

  const capacity = seminar.capacity || 30;
  const remainingSpots = capacity - applicationCount;
  const fillRate = (applicationCount / capacity) * 100;
  const dDay = getDDay(seminar.date);
  const isUrgent = dDay && dDay !== "D-Day" && parseInt(dDay.replace("D-", "")) <= 3;

  const content = getSeminarContent(seminar.id);
  const seminarLocation = parseSeminarLocation(seminar.location);
  const seminarDate = new Date(seminar.date);
  const shortDate = `${seminarDate.getMonth() + 1}/${seminarDate.getDate()}`;
  const shortTime = seminarDate.toLocaleTimeString("ko-KR", { hour: "numeric", minute: "2-digit" });
  const placeName = seminar.academy?.name || seminarLocation.name;
  const completionMessage: string | null = (seminar as any).completion_message || null;
  const canSubmit = !submitting && !!parentName.trim() && !!parentPhone.trim();

  const organizerName = seminar.academy
    ? seminar.academy.name
    : seminar.author
      ? seminar.author.user_name || "운영자"
      : "";

  // Generate tags
  const tags: string[] = [];
  if (seminar.target_grade) tags.push(`#${seminar.target_grade}`);
  if (seminar.subject) tags.push(`#${seminar.subject}`);

  return (
    <div className={`min-h-screen bg-app-shell ${content?.cta?.note ? "pb-36" : "pb-28"}`}>
      {/* Header */}
      <AppHeader
        showLogo
        title={seminar.title}
        onBack={handleBackToMain}
        className="[&_h1]:max-w-[calc(100%-11rem)] [&_h1]:font-medium"
        trailing={
          <>
            <button
              type="button"
              aria-label="찜하기"
              onClick={handleLike}
              className="flex h-10 w-10 items-center justify-center text-app-gray-800"
            >
              <Heart className={`h-[22px] w-[22px] ${isLiked ? "fill-app-favorite text-app-favorite" : ""}`} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              aria-label="공유하기"
              onClick={handleShare}
              className="flex h-10 w-10 items-center justify-center text-app-gray-800"
            >
              <Share2 className="h-[22px] w-[22px]" strokeWidth={1.75} />
            </button>
          </>
        }
      />

      {/* Hero Image(s) */}
      {(() => {
        // Parse image URLs with improved logic
        let imageUrls: string[] = [];
        if (seminar.image_url) {
          // Check if it's already a valid URL
          if (seminar.image_url.startsWith('http://') || seminar.image_url.startsWith('https://')) {
            imageUrls = [seminar.image_url];
          } else {
            try {
              const parsed = JSON.parse(seminar.image_url);
              imageUrls = Array.isArray(parsed) ? parsed : [seminar.image_url];
            } catch {
              imageUrls = [seminar.image_url];
            }
          }
        }

        if (imageUrls.length > 1) {
          return (
            <ImageCarouselWithIndicators 
              imageUrls={imageUrls} 
              title={seminar.title} 
            />
          );
        } else {
          // Single or no image
          return (
            <div className="max-w-lg mx-auto bg-app-gray-200 flex items-center justify-center">
              {imageUrls.length === 1 ? (
                <img
                  src={imageUrls[0]}
                  alt={seminar.title}
                  className="block w-full h-auto"
                />
              ) : (
                <div className="flex aspect-[5/3] w-full items-center justify-center" aria-label="설명회 포스터 없음">
                  <ImageIcon className="h-12 w-12 text-app-gray-400" strokeWidth={1.5} />
                </div>
              )}
            </div>
          );
        }
      })()}

      {/* Content */}
      <main className="max-w-lg mx-auto">
        <div className="px-5 py-5">
          {/* D-Day · 모집 상태 · 주최 · 대상/과목 태그 */}
          <div className="flex flex-wrap gap-1">
            {dDay && (
              <SeminarTag className={`text-white ${dDay === "D-Day" || isUrgent ? "bg-app-error-strong" : "bg-app-blue"}`}>
                {dDay}
              </SeminarTag>
            )}
            <SeminarTag className="bg-app-blue-bg text-app-gray-800">
              {seminar.status === "recruiting" ? (isUrgent ? "마감임박" : "모집중") : "마감"}
            </SeminarTag>
            {organizerName && (
              <SeminarTag className="bg-app-gray-50 text-app-gray-800">{organizerName}</SeminarTag>
            )}
            {tags.map((tag, idx) => (
              <SeminarTag key={idx} className="bg-app-gray-50 text-app-gray-800">{tag}</SeminarTag>
            ))}
          </div>

          {/* Title */}
          <h1 className="mt-2 text-title-lg font-medium text-app-text">{seminar.title}</h1>

          {/* Academy/Author Info */}
          {(seminar.academy || seminar.author) && (
            <div className="mt-1.5 flex items-center gap-1">
              {seminar.academy?.profile_image ? (
                <img
                  src={seminar.academy.profile_image}
                  alt={seminar.academy.name}
                  className="h-4 w-4 rounded-lg object-cover"
                />
              ) : (
                <span className="h-4 w-4 rounded-full bg-[#FFCC80]" aria-hidden />
              )}
              <span className="text-body-md text-app-gray-700">{organizerName}</span>
              {!seminar.academy && (
                <SeminarTag className="ml-1 bg-app-yellow-bg text-app-coral">운영자</SeminarTag>
              )}
            </div>
          )}

          {/* 날짜 · 장소 · 인원 */}
          <dl className="mt-6 space-y-2">
            <DetailRow label="날짜">
              {formatDate(seminar.date)} {formatTime(seminar.date)}
            </DetailRow>
            <DetailRow label="장소">
              {seminarLocation.name || seminarLocation.address ? (
                <>
                  {seminarLocation.name && <span className="block">{seminarLocation.name}</span>}
                  {seminarLocation.address && (
                    <span className={seminarLocation.name ? "block text-body-sm text-app-gray-600" : "block"}>
                      {seminarLocation.address}
                    </span>
                  )}
                </>
              ) : (
                "장소 미정"
              )}
            </DetailRow>
            <DetailRow label="인원">
              {applicationCount}/{capacity}명
            </DetailRow>
          </dl>

          {/* 모집 현황 진행바 */}
          <div className="mt-4">
            <div
              role="progressbar"
              aria-label="모집 현황"
              aria-valuemin={0}
              aria-valuemax={capacity}
              aria-valuenow={applicationCount}
              className="h-1.5 w-full overflow-hidden rounded-full bg-app-gray-100"
            >
              <div
                className="h-full rounded-full bg-app-main transition-all"
                style={{ width: `${Math.min(100, Math.max(0, fillRate))}%` }}
              />
            </div>
            <p className={`mt-2 text-body-sm ${remainingSpots <= 5 ? "text-app-error-strong" : "text-app-gray-600"}`}>
              {remainingSpots > 0
                ? `${remainingSpots}자리 남음${remainingSpots <= 5 ? " - 서두르세요!" : ""}`
                : "마감되었습니다"}
            </p>
          </div>

          {content?.deadline && (
            <div className="mt-4">
              <SeminarDeadlineBand deadline={content.deadline} />
            </div>
          )}
        </div>

        <div className="my-[5px] h-[1.2px] bg-app-gray-100" />

        <div className="px-5 py-5">
          {content ? (
            <SeminarContentSections content={content} />
          ) : (
            <section>
              <h2 className="text-title-lg font-semibold text-app-gray-900">설명회 안내</h2>
              <div className="mt-3 whitespace-pre-wrap text-body-md leading-[1.5] text-app-gray-900">
                {seminar.description ? renderBoldText(seminar.description) : "상세 내용이 없습니다."}
              </div>
            </section>
          )}

          {/* My Application Status */}
          {hasApplied && myApplication && (
            <div className="mt-6 rounded-lg bg-app-mint px-4 py-4">
              <p className="text-title-md font-semibold text-app-gray-900">신청 완료</p>
              <p className="mt-1 text-body-md font-medium text-app-primary-deep">{myApplication.student_name}</p>
              {(seminar as any).completion_message && (
                <p className="mt-2 whitespace-pre-wrap text-body-md text-app-gray-800">
                  {(seminar as any).completion_message}
                </p>
              )}
            </div>
          )}

          {content?.footer && (
            <div className="mt-6">
              <SeminarContentFooter footer={content.footer} />
            </div>
          )}
        </div>
      </main>

      {/* Fixed Bottom Button */}
      <AppBottomBar className="pt-4 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
        {hasApplied ? (
          <Button className={PRIMARY_CTA_CLASS} size="lg" disabled>
            신청 완료
          </Button>
        ) : seminar.status === "closed" || remainingSpots <= 0 ? (
          <Button className={PRIMARY_CTA_CLASS} size="lg" disabled>
            모집 마감
          </Button>
        ) : (
          <>
            {content?.cta?.note && (
              <p className="mb-2 text-center text-body-sm text-app-gray-600">
                {content.cta.note}
              </p>
            )}
            <Button
              className={PRIMARY_CTA_CLASS}
              size="lg"
              onClick={() => setIsDialogOpen(true)}
            >
              {content?.cta ? (
                <>
                  {content.cta.label}
                  {content.cta.sub && (
                    <span className="ml-1 text-body-md font-medium opacity-85">· {content.cta.sub}</span>
                  )}
                </>
              ) : (
                "설명회 신청하기"
              )}
            </Button>
          </>
        )}
      </AppBottomBar>

      {/* Application Sheet */}
      <Drawer
        open={isDialogOpen}
        onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) setShowCompletionDialog(false);
        }}
      >
        <DrawerContent
          className="max-w-lg mx-auto max-h-[92vh] rounded-t-[20px] border-x-0 border-b-0 bg-white"
          overlayClassName="bg-black/45"
        >
          {showCompletionDialog ? (
            <>
              <div className="flex-1 min-h-0 overflow-y-auto px-5 pt-5 pb-4 text-left">
                <DrawerTitle className="text-title-lg font-semibold leading-[26px] tracking-[-0.4px] text-app-gray-900">
                  설명회 신청 완료
                </DrawerTitle>
                <p className="mt-1 text-body-md font-medium text-app-primary-deep">{seminar.title}</p>
                <DrawerDescription className="text-body-md text-app-gray-800">
                  시간과 장소를 잘 확인하여 방문해주세요
                </DrawerDescription>

                <dl className="mt-5 space-y-2">
                  <DetailRow label="일시">{formatDate(seminar.date)} {shortTime}</DetailRow>
                  {(seminarLocation.address || placeName) && (
                    <DetailRow label="장소">{seminarLocation.address || placeName}</DetailRow>
                  )}
                  <DetailRow label="인원">학부모 {parentCount} · 학생 {studentCount}</DetailRow>
                </dl>

                {completionMessage && (
                  <p className="mt-4 rounded-lg bg-app-gray-50 px-3 py-2.5 text-body-sm text-app-gray-700 whitespace-pre-wrap">
                    {renderBoldText(completionMessage, "text-app-gray-900")}
                  </p>
                )}
              </div>
              <div className="px-5 pt-2 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
                <Button
                  size="lg"
                  className="w-full rounded-lg bg-app-mint text-title-md font-medium text-app-gray-900 hover:bg-app-mint/80"
                  onClick={() => setIsDialogOpen(false)}
                >
                  확인
                </Button>
              </div>
            </>
          ) : (
            <>
              <DrawerHeader className="gap-1 px-5 pt-4 pb-2 text-left sm:text-left">
                <DrawerTitle className="text-title-lg font-semibold leading-[26px] tracking-[-0.4px] text-app-gray-900">
                  {shortDate} 설명회 신청
                </DrawerTitle>
                <DrawerDescription className="text-body-md text-app-gray-600">
                  {["1분이면 끝나요", shortTime, placeName].filter(Boolean).join(" · ")}
                </DrawerDescription>
              </DrawerHeader>

              <div className="flex-1 min-h-0 overflow-y-auto px-5 pt-3 pb-6 space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="apply-parent-name" className={APPLY_LABEL_CLASS}>
                    학부모 이름 <span className="text-app-error">*</span>
                  </Label>
                  <Input
                    id="apply-parent-name"
                    placeholder="학부모 이름을 입력해주세요."
                    autoComplete="name"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    maxLength={50}
                    className={APPLY_INPUT_CLASS}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="apply-parent-phone" className={APPLY_LABEL_CLASS}>
                    휴대폰 번호 <span className="text-app-error">*</span>
                  </Label>
                  <Input
                    id="apply-parent-phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel"
                    placeholder="010-0000-0000"
                    value={parentPhone}
                    onChange={(e) => setParentPhone(formatPhoneNumber(e.target.value))}
                    maxLength={13}
                    readOnly={isPhoneAutoFilled}
                    className={`${APPLY_INPUT_CLASS} read-only:bg-app-gray-50`}
                  />
                  {isPhoneAutoFilled && (
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-body-sm text-app-gray-600">로그인된 계정의 전화번호가 자동 입력되었습니다.</p>
                      <button
                        type="button"
                        className="shrink-0 text-body-sm text-app-primary-dark underline underline-offset-2"
                        onClick={() => setIsPhoneAutoFilled(false)}
                      >
                        직접 입력
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className={APPLY_LABEL_CLASS}>
                    참석 인원 <span className="text-app-error">*</span>
                  </Label>
                  <div className="space-y-1">
                    <CountStepper
                      label="학부모"
                      value={parentCount}
                      min={PARENT_COUNT_RANGE.min}
                      max={PARENT_COUNT_RANGE.max}
                      onChange={setParentCount}
                    />
                    <CountStepper
                      label="학생"
                      value={studentCount}
                      min={STUDENT_COUNT_RANGE.min}
                      max={STUDENT_COUNT_RANGE.max}
                      onChange={setStudentCount}
                    />
                  </div>
                  <p className="text-caption-md text-app-gray-600">학생과 함께 오시면 학생 +1 · 좌석은 합산</p>
                </div>

                {/* Survey Fields from Seminar */}
                {(() => {
                  const surveyFields: SurveyField[] = (seminar as any).survey_fields || [];
                  if (surveyFields.length === 0) return null;
                  return (
                    <SurveyFormRenderer
                      fields={surveyFields}
                      onSubmit={() => {}}
                      renderOnly
                      formRef={surveyFormRef}
                    />
                  );
                })()}

                {/* Legacy custom questions fallback */}
                {seminar.custom_questions && seminar.custom_questions.length > 0 && !((seminar as any).survey_fields?.length > 0) && (
                  <div className="space-y-5">
                    {seminar.custom_questions.map((question, index) => (
                      <div key={index} className="space-y-2">
                        <Label className={`${APPLY_LABEL_CLASS} whitespace-pre-wrap`}>
                          {question}
                        </Label>
                        <Input
                          placeholder="답변을 입력해 주세요"
                          value={customAnswers[question] || ""}
                          onChange={(e) => setCustomAnswers({
                            ...customAnswers,
                            [question]: e.target.value
                          })}
                          className={APPLY_INPUT_CLASS}
                        />
                      </div>
                    ))}
                  </div>
                )}

                <p className="rounded-lg bg-app-gray-50 px-3 py-2 text-body-sm text-app-gray-600">
                  신청하시면 확인 연락을 드려요.
                </p>
              </div>

              <div className="border-t border-app-gray-100 px-5 pt-4 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
                <Button
                  size="lg"
                  className={PRIMARY_CTA_CLASS}
                  onClick={handleApply}
                  disabled={!canSubmit}
                >
                  {submitting ? "신청하는 중..." : "신청하기"}
                </Button>
              </div>
            </>
          )}
        </DrawerContent>
      </Drawer>
    </div>
  );
};

export default SeminarDetailPage;
