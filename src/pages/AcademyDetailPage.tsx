import { useEffect, useMemo, useState, Suspense } from "react";
import { lazyWithRetry } from "@/utils/lazyWithRetry";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useOrCreateChatRoom } from "@/hooks/useChatRooms";
import { useRoutePrefix } from "@/hooks/useRoutePrefix";

import BottomNavigation from "@/components/BottomNavigation";
import AcademyNewsTab from "@/components/AcademyNewsTab";
import ConsultationReservationDialog from "@/components/ConsultationReservationDialog";
import ChatStaffSelectModal from "@/components/ChatStaffSelectModal";
import LoginRequiredDialog from "@/components/LoginRequiredDialog";
import AppHeader from "@/components/app/AppHeader";
import AppTag from "@/components/app/AppTag";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  BookOpen,
  FileText,
  GraduationCap,
  Heart,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { logError } from "@/lib/errorLogger";
import { cn } from "@/lib/utils";
import { MapErrorFallback } from "@/components/MapErrorFallback";
import locationIcon from "@/assets/app/common/location.png";
import clockIcon from "@/assets/app/common/clock.png";
import studentIcon from "@/assets/app/common/ph-student.png";

const LocationMap = lazyWithRetry(() => import("@/components/LocationMap"));
const AcademyDetailMap = lazyWithRetry(() => import("@/components/AcademyDetailMap"));

// 앱 AcademyProfileTabBar: 14px 글자, 선택 탭 아래 1.5px 밑줄
const PROFILE_TAB_CLASS =
  "-mb-px h-12 rounded-none border-b-[1.5px] border-transparent bg-transparent px-0 py-0 text-[14px] leading-5 font-normal text-app-gray-900 shadow-none " +
  "data-[state=active]:border-app-gray-900 data-[state=active]:bg-transparent data-[state=active]:text-app-gray-900 data-[state=active]:shadow-none";
const EMPTY_TEXT_CLASS = "px-5 py-16 text-center text-body-md text-app-text-sub";
// cn(twMerge)이 커스텀 글자 크기 클래스를 색으로 오인해 지우므로 임의 값으로 적는다.
const COURSE_CHIP_CLASS = "py-[3px] text-[10px] leading-[14px] text-app-gray-800";
const ROLE_TAG_CLASS = "bg-app-gray-100 text-[10px] leading-[14px] font-normal text-app-gray-800";
// 앱 GradeDropdown 과 같은 44px 선택창
const GRADE_SELECT_TRIGGER_CLASS =
  "h-11 rounded border-app-gray-100 bg-white px-3 text-[14px] leading-5 text-app-gray-900 focus:ring-0 focus:ring-offset-0 focus:border-app-main";
const SHEET_DIALOG_CLASS =
  "flex w-[calc(100%-2.5rem)] flex-col gap-0 overflow-hidden rounded-[20px] border-0 bg-white p-0 sm:rounded-[20px]";
const SUMMARY_TILE_CLASS = "rounded-lg bg-app-gray-50 p-3";
const DETAIL_LABEL_CLASS = "flex items-center gap-1 text-body-md font-normal text-app-gray-600";
const SHEET_BUTTON_CLASS =
  "h-12 flex-1 rounded-lg border border-app-green2 bg-app-mint text-title-md font-medium text-app-gray-700";

/** 단색 PNG 아이콘을 마스크로 써서 글자색(currentColor)으로 칠한다. */
const MaskIcon = ({ src, className }: { src: string; className?: string }) => (
  <span
    aria-hidden
    className={cn("inline-block shrink-0 bg-current", className)}
    style={{
      WebkitMaskImage: `url(${src})`,
      maskImage: `url(${src})`,
      WebkitMaskSize: "contain",
      maskSize: "contain",
      WebkitMaskRepeat: "no-repeat",
      maskRepeat: "no-repeat",
      WebkitMaskPosition: "center",
      maskPosition: "center",
    }}
  />
);

interface Academy {
  id: string;
  name: string;
  subject: string;
  description: string | null;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  profile_image: string | null;
  banner_image: string | null;
  tags: string[] | null;
  is_mou: boolean | null;
}

interface Teacher {
  id: string;
  academy_id?: string;
  member_id?: string | null;
  name: string;
  subject: string | null;
  bio: string | null;
  image_url: string | null;
  sort_order?: number;
  created_at?: string;
  updated_at?: string;
}

function formatKoreanDate(iso: string | undefined) {
  if (!iso) return null;
  try {
    return new Date(iso).toLocaleDateString("ko-KR", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return null;
  }
}

interface CurriculumStep {
  title: string;
  description: string;
}

interface ClassInfo {
  id: string;
  name: string;
  subject: string | null;
  target_grade: string | null;
  schedule: string | null;
  fee: number | null;
  description: string | null;
  is_recruiting: boolean | null;
  curriculum?: CurriculumStep[];
  teacher?: {
    name: string;
  };
}

const CLASS_TARGET_GRADE_FILTER_ALL = "__all__";
const CLASS_TARGET_GRADE_FILTER_NONE = "__none__";
const CLASS_TARGET_GRADE_OPTIONS = [
  "유아",
  "초1",
  "초2",
  "초3",
  "초4",
  "초5",
  "초6",
  "중1",
  "중2",
  "중3",
  "고1",
  "고2",
  "고3",
  "성인",
] as const;

function parseTargetGradeTokens(target?: string | null): string[] {
  if (!target) return [];
  const tokenMatches = target.match(/(유아|성인|초[1-6]|중[1-3]|고[1-3])/g);
  if (tokenMatches) return Array.from(new Set(tokenMatches));
  const legacyTokenMatches = target.match(/(초[1-6]|중[1-3]|고[1-3])/g);
  if (legacyTokenMatches) return Array.from(new Set(legacyTokenMatches));
  const legacyMatch = target.match(/([1-6])학년/);
  if (!legacyMatch) return [];
  const num = legacyMatch[1];
  if (target.includes("초등")) return [`초${num}`];
  if (target.includes("중")) return [`중${Math.min(Number(num), 3)}`];
  if (target.includes("고")) return [`고${Math.min(Number(num), 3)}`];
  return [];
}

const AcademyDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const prefix = useRoutePrefix();
  const { getOrCreateChatRoom, loading: chatLoading } = useOrCreateChatRoom();
  
  const [academy, setAcademy] = useState<Academy | null>(null);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [classTargetGradeFilter, setClassTargetGradeFilter] = useState(CLASS_TARGET_GRADE_FILTER_ALL);
  const [loading, setLoading] = useState(true);

  const filteredClasses = useMemo(
    () => {
      if (classTargetGradeFilter === CLASS_TARGET_GRADE_FILTER_ALL) return classes;
      if (classTargetGradeFilter === CLASS_TARGET_GRADE_FILTER_NONE) {
        return classes.filter((c) => !c.target_grade?.trim());
      }
      return classes.filter((c) =>
        parseTargetGradeTokens(c.target_grade).includes(classTargetGradeFilter)
      );
    },
    [classes, classTargetGradeFilter]
  );
  const [user, setUser] = useState<any>(null);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedClass, setSelectedClass] = useState<ClassInfo | null>(null);
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [enrolledClasses, setEnrolledClasses] = useState<Set<string>>(new Set());
  const [enrollConfirmDialog, setEnrollConfirmDialog] = useState<{
    isOpen: boolean;
    classInfo: ClassInfo | null;
  }>({ isOpen: false, classInfo: null });
  
  const [showLoginDialog, setShowLoginDialog] = useState(false);
  const [chatStaffModalOpen, setChatStaffModalOpen] = useState(false);

  // Removed old consultation form state - using new ConsultationReservationDialog

  const handleChatConsultationClick = () => {
    if (!user) {
      setShowLoginDialog(true);
      return;
    }
    setChatStaffModalOpen(true);
  };

  const handleChatStaffSelect = async (staffUserId: string, roleLabel: string) => {
    if (!id) return;
    const requireAccept = roleLabel === '강사';
    const roomId = await getOrCreateChatRoom(id, staffUserId, requireAccept);
    if (roomId) {
      navigate(`${prefix}/chats/${roomId}`);
    } else {
      toast.error("채팅방 생성에 실패했습니다");
    }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user && id) {
        checkBookmark(session.user.id, id);
        fetchEnrolledClasses(session.user.id);
      }
    });

    if (id) {
      fetchAcademy();
      fetchTeachers();
      fetchClasses();
      // Track profile view
      trackProfileView(id);
    }
  }, [id]);

  const fetchEnrolledClasses = async (userId: string) => {
    const { data } = await supabase
      .from("class_enrollments")
      .select("class_id")
      .eq("user_id", userId);
    
    if (data) {
      setEnrolledClasses(new Set(data.map(e => e.class_id)));
    }
  };

  const handleEnrollClass = async () => {
    if (!user) {
      toast.error("로그인이 필요합니다");
      const redirect = location.pathname + location.search;
      navigate(`/auth?redirect=${encodeURIComponent(redirect)}`);
      return;
    }

    const classInfo = enrollConfirmDialog.classInfo;
    if (!classInfo) return;

    try {
      const { error } = await supabase
        .from("class_enrollments")
        .insert({
          user_id: user.id,
          class_id: classInfo.id,
        });

      if (error) {
        if (error.code === "23505") {
          toast.error("이미 등록된 강좌입니다");
        } else {
          throw error;
        }
      } else {
        setEnrolledClasses(prev => new Set([...prev, classInfo.id]));
        toast.success("MY CLASS에 등록되었습니다! 시간표에서 확인하세요.");
      }
    } catch (error) {
      logError("enroll-class", error);
      toast.error("등록에 실패했습니다");
    }

    setEnrollConfirmDialog({ isOpen: false, classInfo: null });
  };

  const handleOpenEnrollDialog = (classInfo: ClassInfo) => {
    setEnrollConfirmDialog({ isOpen: true, classInfo });
  };

  const trackProfileView = async (academyId: string) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      await supabase.from("profile_views").insert({
        academy_id: academyId,
        viewer_id: session?.user?.id || null,
      });
    } catch {
      // Silently fail - view tracking is non-critical
    }
  };

  const fetchAcademy = async () => {
    try {
      const { data, error } = await supabase
        .from("academies")
        .select("*")
        .eq("id", id)
        .maybeSingle();

      if (error) throw error;
      setAcademy(data);
    } catch (error) {
      logError("fetch-academy", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTeachers = async () => {
    const { data } = await supabase
      .from("teachers")
      .select("*")
      .eq("academy_id", id)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    setTeachers((data as Teacher[]) || []);
  };

  const fetchClasses = async () => {
    const { data } = await supabase
      .from("classes")
      .select(`
        *,
        teacher:teachers (name)
      `)
      .eq("academy_id", id)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    
    // 학부모 화면: 활성(is_active !== false) 강좌만 노출
    const classesWithCurriculum = (data || [])
      .filter((cls: any) => cls.is_active !== false)
      .map((cls: any) => ({
        ...cls,
        subject: cls.subject ?? null,
        curriculum: cls.curriculum || [],
      }));
    setClasses(classesWithCurriculum);
  };

  const checkBookmark = async (userId: string, academyId: string) => {
    const { data } = await supabase
      .from("bookmarks")
      .select("id")
      .eq("user_id", userId)
      .eq("academy_id", academyId)
      .maybeSingle();
    setIsBookmarked(!!data);
  };

  const toggleBookmark = async () => {
    if (!user || !id) {
      toast.error("로그인이 필요합니다");
      return;
    }

    try {
      if (isBookmarked) {
        await supabase
          .from("bookmarks")
          .delete()
          .eq("user_id", user.id)
          .eq("academy_id", id);
        setIsBookmarked(false);
        toast.success("찜 목록에서 삭제되었습니다");
      } else {
        await supabase.from("bookmarks").insert({
          user_id: user.id,
          academy_id: id,
        });
        setIsBookmarked(true);
        toast.success("찜 목록에 추가되었습니다");
      }
    } catch (error) {
      logError("toggle-bookmark", error);
    }
  };

  // Removed old handleConsultationSubmit - using new ConsultationReservationDialog

  if (loading) {
    return (
      <div className="min-h-screen bg-app-shell flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-app-gray-100 border-t-app-main" />
      </div>
    );
  }

  if (!academy) {
    return (
      <div className="min-h-screen bg-app-shell flex flex-col items-center justify-center gap-4 px-6">
        <p className="text-title-md text-app-gray-600">학원을 찾을 수 없습니다</p>
        <Button onClick={() => navigate(-1)}>뒤로 가기</Button>
      </div>
    );
  }

  const heroImage = academy.banner_image || academy.profile_image;

  return (
    <div className="min-h-screen bg-app-shell pb-48">
      <AppHeader
        showLogo
        title={academy.name}
        divider={false}
        trailing={
          <button
            type="button"
            aria-label={isBookmarked ? "찜 해제" : "찜하기"}
            aria-pressed={isBookmarked}
            onClick={toggleBookmark}
            className="flex h-11 w-11 items-center justify-center text-app-gray-900"
          >
            <Heart
              className={cn("h-6 w-6", isBookmarked && "fill-app-favorite text-app-favorite")}
              strokeWidth={1.75}
            />
          </button>
        }
      />

      {/* 9:4 배너. 사진 전체가 보이도록 object-contain 유지 */}
      <div className="max-w-lg mx-auto aspect-[9/4] bg-app-gray-100 flex items-center justify-center overflow-hidden">
        {heroImage ? (
          <img src={heroImage} alt={academy.name} className="w-full h-full object-contain" />
        ) : (
          <GraduationCap className="h-12 w-12 text-app-gray-400" strokeWidth={1.5} />
        )}
      </div>

      {/* 과목 · 학원명 · 태그 */}
      <div className="max-w-lg mx-auto px-5 py-3">
        <div className="mb-2 flex items-center gap-2">
          <span className="text-body-sm font-medium text-app-gray-600">{academy.subject}</span>
          {academy.is_mou && <AppTag tone="mint" className="text-[11px] leading-4">MOU</AppTag>}
        </div>
        <h1 className="text-title-lg font-semibold text-app-text">{academy.name}</h1>
        {academy.tags && academy.tags.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1">
            {academy.tags.map((tag) => (
              <AppTag key={tag} className="text-[12px] leading-[18px] font-normal text-app-gray-800">
                {tag}
              </AppTag>
            ))}
          </div>
        )}
      </div>

      <main className="max-w-lg mx-auto">
        <Tabs defaultValue="home" className="w-full">
          <TabsList className="grid h-auto w-full grid-cols-4 rounded-none border-b border-app-gray-100 bg-transparent p-0">
            <TabsTrigger value="home" className={PROFILE_TAB_CLASS}>
              홈
            </TabsTrigger>
            <TabsTrigger value="news" className={PROFILE_TAB_CLASS}>
              소식
            </TabsTrigger>
            <TabsTrigger value="teachers" className={PROFILE_TAB_CLASS}>
              강사진
            </TabsTrigger>
            <TabsTrigger value="classes" className={PROFILE_TAB_CLASS}>
              개설 강좌
            </TabsTrigger>
          </TabsList>

          {/* 홈 탭 */}
          <TabsContent value="home" className="mt-0 py-4">
            {academy.address && (
              <>
                <div className="flex items-start gap-2 px-5 py-1">
                  <MaskIcon src={locationIcon} className="h-5 w-5 text-app-gray-500" />
                  <p className="line-clamp-2 text-body-md text-app-gray-900">{academy.address}</p>
                </div>
                <div className="mb-6 mt-4 h-3 w-full bg-app-gray-50" />
              </>
            )}

            <section className="px-5">
              <h3 className="text-title-lg font-semibold text-app-text">학원 소개</h3>
              <p className="mt-2 whitespace-pre-wrap text-body-md text-app-gray-700">
                {academy.description || "등록된 소개글이 없습니다."}
              </p>
            </section>

            {academy.address && (
              <section className="mt-8 px-5">
                <h3 className="mb-2 text-title-lg font-semibold text-app-text">위치</h3>
                <MapErrorFallback>
                  <Suspense fallback={
                    <div className="w-full h-40 rounded-lg bg-app-gray-50 flex items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-2 border-app-gray-100 border-t-app-main" />
                    </div>
                  }>
                    {academy.latitude != null && academy.longitude != null ? (
                      <AcademyDetailMap
                        name={academy.name}
                        address={academy.address}
                        latitude={academy.latitude}
                        longitude={academy.longitude}
                      />
                    ) : (
                      <LocationMap address={academy.address} name={academy.name} />
                    )}
                  </Suspense>
                </MapErrorFallback>
              </section>
            )}
          </TabsContent>

          {/* 소식 탭 */}
          <TabsContent value="news" className="mt-0">
            <AcademyNewsTab 
              academyId={id!} 
              academyName={academy.name}
              academyProfileImage={academy.profile_image}
            />
          </TabsContent>

          {/* 강사진 탭 */}
          <TabsContent value="teachers" className="mt-0">
            {teachers.length === 0 ? (
              <p className={EMPTY_TEXT_CLASS}>등록된 강사진이 없습니다.</p>
            ) : (
              <div className="divide-y divide-app-gray-100">
                {teachers.map((teacher) => (
                  <div
                    key={teacher.id}
                    role="button"
                    tabIndex={0}
                    className="flex cursor-pointer items-start gap-4 px-5 py-4 active:bg-app-gray-50"
                    onClick={() => setSelectedTeacher(teacher)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedTeacher(teacher);
                      }
                    }}
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border-[1.5px] border-app-gray-200 bg-app-gray-100">
                      {teacher.image_url ? (
                        <img
                          src={teacher.image_url}
                          alt={teacher.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <UserRound className="h-7 w-7 text-app-gray-400" strokeWidth={1.5} />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="truncate text-title-md font-medium text-app-gray-900">{teacher.name}</h4>
                        <AppTag className={cn("shrink-0", ROLE_TAG_CLASS)}>
                          {teacher.subject || "과목 미지정"}
                        </AppTag>
                      </div>
                      {teacher.bio && (
                        <p className="mt-2 line-clamp-2 whitespace-pre-wrap break-words text-body-md text-app-gray-800">
                          {teacher.bio}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* 개설 강좌 탭 */}
          <TabsContent value="classes" className="mt-0">
            {classes.length === 0 ? (
              <p className={EMPTY_TEXT_CLASS}>등록된 강좌가 없습니다.</p>
            ) : (
              <div className="p-5">
                <div className="mb-4 space-y-2">
                  <Label className="text-[14px] leading-5 font-medium text-app-gray-800">대상 학년별 보기</Label>
                  <Select value={classTargetGradeFilter} onValueChange={setClassTargetGradeFilter}>
                    <SelectTrigger className={GRADE_SELECT_TRIGGER_CLASS}>
                      <SelectValue placeholder="전체" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={CLASS_TARGET_GRADE_FILTER_ALL}>전체</SelectItem>
                      <SelectItem value={CLASS_TARGET_GRADE_FILTER_NONE}>대상 학년 미지정</SelectItem>
                      {CLASS_TARGET_GRADE_OPTIONS.map((grade) => (
                        <SelectItem key={grade} value={grade}>
                          {grade}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {filteredClasses.length === 0 ? (
                  <p className={EMPTY_TEXT_CLASS}>선택한 조건에 맞는 강좌가 없습니다</p>
                ) : (
              <div className="space-y-4">
                {filteredClasses.map((cls) => {
                  const isEnrolled = enrolledClasses.has(cls.id);
                  return (
                    <div
                      key={cls.id} 
                      className="cursor-pointer overflow-hidden rounded-lg border border-app-gray-100 bg-white p-4 active:bg-app-gray-50"
                      onClick={() => setSelectedClass(cls)}
                    >
                      {/* 상태 · 과목 칩 */}
                      <div className="flex flex-wrap gap-2">
                        {cls.is_recruiting ? (
                          <AppTag className={cn(COURSE_CHIP_CLASS, "bg-[#AEEAFF] font-medium")}>모집 중</AppTag>
                        ) : (
                          <AppTag className={cn(COURSE_CHIP_CLASS, "bg-app-gray-100 font-medium")}>마감</AppTag>
                        )}
                        {isEnrolled && (
                          <AppTag className={cn(COURSE_CHIP_CLASS, "bg-app-mint font-medium")}>등록됨</AppTag>
                        )}
                        {cls.subject && (
                          <AppTag className={cn(COURSE_CHIP_CLASS, "font-normal")}>{cls.subject}</AppTag>
                        )}
                      </div>

                      <h4 className="mt-1 text-title-md font-medium text-app-text">{cls.name}</h4>

                      {/* 대상 학년 · 수업 일정 */}
                      {(cls.target_grade || cls.schedule) && (
                        <div className="mt-1 space-y-1">
                          {cls.target_grade && (
                            <div className="flex items-center gap-1">
                              <MaskIcon src={studentIcon} className="h-4 w-4 text-app-gray-500" />
                              <span className="min-w-0 flex-1 text-body-sm text-app-gray-700">{cls.target_grade}</span>
                            </div>
                          )}
                          {cls.schedule && (
                            <div className="flex items-center gap-1">
                              <MaskIcon src={clockIcon} className="h-4 w-4 text-app-gray-500" />
                              <span className="min-w-0 flex-1 text-body-sm text-app-gray-700">{cls.schedule}</span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* 강좌 특징 태그 */}
                      {cls.description && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {cls.description.split(',').map((tag, idx) => (
                            <AppTag key={idx} tone="mint" className="text-[10px] leading-[14px]">
                              {tag.trim()}
                            </AppTag>
                          ))}
                        </div>
                      )}

                      {/* 수강료 · 등록 버튼 */}
                      <div className="mt-3 flex items-center justify-between border-t border-app-gray-100 pt-3">
                        <div className="flex items-baseline gap-1">
                          {cls.fee ? (
                            <>
                              <span className="text-title-lg font-semibold text-app-gray-800">
                                {cls.fee.toLocaleString()}원
                              </span>
                              <span className="text-body-sm text-app-gray-600">/월</span>
                            </>
                          ) : (
                            <span className="text-body-md text-app-gray-600">가격 문의</span>
                          )}
                        </div>

                        <button
                          type="button"
                          className="inline-flex h-7 items-center justify-center rounded-lg border border-app-gray-800 px-3.5 text-body-md font-medium text-app-gray-800 disabled:border-app-gray-200 disabled:text-app-gray-400"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!isEnrolled) {
                              handleOpenEnrollDialog(cls);
                            }
                          }}
                          disabled={isEnrolled}
                        >
                          {isEnrolled ? "등록됨" : "등록하기"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
                )}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* 강좌 상세 */}
        <Dialog open={!!selectedClass} onOpenChange={() => setSelectedClass(null)}>
          <DialogContent className={cn(SHEET_DIALOG_CLASS, "max-w-md max-h-[84vh]")}>
            <DialogHeader className="shrink-0 px-5 pb-3 pt-5 text-left">
              <DialogTitle className="flex flex-wrap items-center gap-2 pr-8 text-[18px] leading-[26px] font-semibold tracking-[-0.4px] text-app-text">
                {selectedClass?.name}
                {selectedClass?.is_recruiting ? (
                  <AppTag className={cn(COURSE_CHIP_CLASS, "bg-[#AEEAFF] font-medium")}>모집 중</AppTag>
                ) : (
                  <AppTag className={cn(COURSE_CHIP_CLASS, "bg-app-gray-100 font-medium")}>마감</AppTag>
                )}
              </DialogTitle>
            </DialogHeader>
            
            {selectedClass && (
              <>
              <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-2">
                {/* 요약 */}
                <div className="grid grid-cols-2 gap-3">
                  <div className={SUMMARY_TILE_CLASS}>
                    <p className="text-body-sm text-app-gray-700">과목</p>
                    <p className="mt-2 text-body-md font-medium text-app-text">{selectedClass.subject || "미지정"}</p>
                  </div>
                  <div className={SUMMARY_TILE_CLASS}>
                    <p className="text-body-sm text-app-gray-700">대상 학년</p>
                    <p className="mt-2 text-body-md font-medium text-app-text">{selectedClass.target_grade || "미지정"}</p>
                  </div>
                  <div className={cn(SUMMARY_TILE_CLASS, "col-span-2")}>
                    <p className="text-body-sm text-app-gray-700">수강료</p>
                    <p className="mt-2 text-body-md font-medium text-app-text">
                      {selectedClass.fee ? `${selectedClass.fee.toLocaleString()}원/월` : "문의"}
                    </p>
                  </div>
                </div>

                {/* 수업 일정 */}
                {selectedClass.schedule && (
                  <div className="pt-5">
                    <h4 className={DETAIL_LABEL_CLASS}>
                      <MaskIcon src={clockIcon} className="h-4 w-4 text-app-gray-400" />
                      수업 일정
                    </h4>
                    <p className="mt-2 text-body-md text-app-gray-900">
                      {selectedClass.schedule}
                    </p>
                  </div>
                )}

                {/* 강좌 특징 */}
                {selectedClass.description && (
                  <div className="pt-5">
                    <h4 className={DETAIL_LABEL_CLASS}>
                      <FileText className="h-4 w-4 text-app-gray-400" />
                      강좌 특징
                    </h4>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {selectedClass.description.split(',').map((tag, idx) => (
                        <AppTag key={idx} className={cn(COURSE_CHIP_CLASS, "font-normal")}>
                          {tag.trim()}
                        </AppTag>
                      ))}
                    </div>
                  </div>
                )}

                {/* 커리큘럼 */}
                <div className="pt-5">
                  <h4 className={DETAIL_LABEL_CLASS}>
                    <BookOpen className="h-4 w-4 text-app-gray-400" />
                    커리큘럼
                  </h4>
                  <div className="mt-2 space-y-3">
                    {(selectedClass.curriculum && selectedClass.curriculum.length > 0) ? (
                      selectedClass.curriculum.map((step, idx) => (
                        <div key={idx}>
                          <p className="text-body-md font-medium text-app-gray-900">{step.title}</p>
                          {step.description && (
                            <p className="mt-1 text-body-sm text-app-gray-700">{step.description}</p>
                          )}
                        </div>
                      ))
                    ) : (
                      // 커리큘럼 미등록 시 기본 안내
                      <>
                        <p className="text-body-md text-app-gray-900">기초 개념 정립 및 원리 이해</p>
                        <p className="text-body-md text-app-gray-900">유형별 문제 풀이 및 심화 학습</p>
                        <p className="text-body-md text-app-gray-900">실전 모의고사 및 취약점 보완</p>
                        <p className="text-body-md text-app-gray-900">1:1 클리닉 및 개인별 피드백</p>
                      </>
                    )}
                  </div>
                </div>

                {/* 담당 선생님 */}
                <div className="pt-5">
                  <h4 className={DETAIL_LABEL_CLASS}>
                    <GraduationCap className="h-4 w-4 text-app-gray-400" />
                    담당 선생님
                  </h4>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-[1.5px] border-app-gray-200 bg-app-gray-100">
                      <UserRound className="h-7 w-7 text-app-gray-400" strokeWidth={1.5} />
                    </div>
                    <div>
                      <p className="text-title-md font-medium text-app-gray-900">
                        {selectedClass.teacher?.name || "김에듀 원장"}
                      </p>
                      <p className="mt-0.5 text-body-sm text-app-gray-700">
                        전문 강사 / 10년 이상 경력
                      </p>
                    </div>
                  </div>
                </div>
              </div>

                {/* 하단 버튼 */}
                <div className="flex shrink-0 gap-2 px-5 pb-5 pt-5">
                  {selectedClass && !enrolledClasses.has(selectedClass.id) && (
                    <button
                      type="button"
                      className={SHEET_BUTTON_CLASS}
                      onClick={() => {
                        handleOpenEnrollDialog(selectedClass);
                        setSelectedClass(null);
                      }}
                    >
                      MY CLASS 등록
                    </button>
                  )}
                  <button
                    type="button"
                    className={SHEET_BUTTON_CLASS}
                    onClick={() => {
                      setSelectedClass(null);
                      setIsDialogOpen(true);
                    }}
                  >
                    방문 상담 예약
                  </button>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* 강사 상세 */}
        <Dialog
          open={!!selectedTeacher}
          onOpenChange={(open) => {
            if (!open) setSelectedTeacher(null);
          }}
        >
          <DialogContent className={cn(SHEET_DIALOG_CLASS, "max-w-sm max-h-[85vh]")}>
            <DialogHeader className="shrink-0 px-5 pb-3 pt-5 text-left">
              <DialogTitle className="pr-8 text-[18px] leading-[26px] font-semibold tracking-[-0.4px] text-app-text">강사 상세</DialogTitle>
              <DialogDescription className="sr-only">
                {selectedTeacher
                  ? `${selectedTeacher.name} 강사의 프로필 정보입니다.`
                  : "강사 정보"}
              </DialogDescription>
            </DialogHeader>
            {selectedTeacher && (
              <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
                <div className="flex flex-col items-center gap-3 pt-2">
                  <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-[1.5px] border-app-gray-200 bg-app-gray-100">
                    {selectedTeacher.image_url ? (
                      <img
                        src={selectedTeacher.image_url}
                        alt={selectedTeacher.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <UserRound className="h-12 w-12 text-app-gray-400" strokeWidth={1.5} />
                    )}
                  </div>
                  <div className="text-center">
                    <h3 className="text-title-lg font-semibold text-app-gray-900">
                      {selectedTeacher.name}
                    </h3>
                    <AppTag className={cn("mt-2", ROLE_TAG_CLASS)}>
                      {selectedTeacher.subject || "과목 미지정"}
                    </AppTag>
                  </div>
                </div>

                <div className={cn(SUMMARY_TILE_CLASS, "mt-5")}>
                  <p className="text-body-sm text-app-gray-700">담당 과목</p>
                  <p className="mt-2 text-body-md font-medium text-app-text">
                    {selectedTeacher.subject || "미지정"}
                  </p>
                </div>

                <div className="pt-5">
                  <h4 className={DETAIL_LABEL_CLASS}>
                    약력
                  </h4>
                  {selectedTeacher.bio ? (
                    <p className="mt-2 whitespace-pre-wrap break-words text-body-md text-app-gray-900">
                      {selectedTeacher.bio}
                    </p>
                  ) : (
                    <p className="mt-2 text-body-md text-app-gray-600">
                      등록된 약력이 없습니다.
                    </p>
                  )}
                </div>

                {(formatKoreanDate(selectedTeacher.created_at) ||
                  formatKoreanDate(selectedTeacher.updated_at)) && (
                  <div className="mt-5 space-y-1 border-t border-app-gray-100 pt-4 text-body-sm text-app-gray-500">
                    {formatKoreanDate(selectedTeacher.created_at) && (
                      <p>
                        프로필 등록일:{" "}
                        {formatKoreanDate(selectedTeacher.created_at)}
                      </p>
                    )}
                    {formatKoreanDate(selectedTeacher.updated_at) &&
                      selectedTeacher.updated_at !== selectedTeacher.created_at && (
                        <p>
                          최종 수정일:{" "}
                          {formatKoreanDate(selectedTeacher.updated_at)}
                        </p>
                      )}
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* MY CLASS 등록 확인 */}
        <AlertDialog
          open={enrollConfirmDialog.isOpen}
          onOpenChange={(open) => {
            if (!open) {
              setEnrollConfirmDialog({ isOpen: false, classInfo: null });
            }
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>MY CLASS 등록</AlertDialogTitle>
              <AlertDialogDescription asChild>
                <div className="space-y-4">
                  <p>
                    "{enrollConfirmDialog.classInfo?.name}"을(를) MY CLASS에 등록하시겠습니까?
                    <br />
                    <span className="font-medium text-app-primary-dark">시간표에서 수업 일정을 확인할 수 있습니다.</span>
                  </p>
                  
                </div>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>취소</AlertDialogCancel>
              <AlertDialogAction onClick={handleEnrollClass}>
                등록하기
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </main>

      {/* 하단 고정 버튼. 떠 있는 하단 탭(약 96px)에 가리지 않도록 아래를 비운다. */}
      <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-app-gray-100 bg-white">
        <div className="max-w-lg mx-auto flex gap-2 px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+6.5rem)]">
          <button
            type="button"
            className="h-12 flex-1 rounded-lg border border-app-gray-200 bg-app-gray-50 text-title-md font-medium text-app-gray-700 disabled:opacity-50"
            onClick={handleChatConsultationClick}
            disabled={chatLoading}
          >
            {chatLoading ? "연결 중..." : "채팅 상담"}
          </button>
          <button
            type="button"
            className="h-12 flex-1 rounded-lg border border-app-green2 bg-app-mint text-title-md font-medium text-app-gray-700"
            onClick={() => {
              if (!user) {
                setShowLoginDialog(true);
                return;
              }
              setIsDialogOpen(true);
            }}
          >
            방문 상담
          </button>
        </div>
      </div>

      {/* Consultation Reservation Dialog */}
      {academy && (
        <ConsultationReservationDialog
          open={isDialogOpen}
          onOpenChange={setIsDialogOpen}
          academyId={academy.id}
          academyName={academy.name}
        />
      )}

      {/* 채팅 상담: 담당자 선택 모달 */}
      <ChatStaffSelectModal
        open={chatStaffModalOpen}
        onOpenChange={setChatStaffModalOpen}
        academyId={id ?? undefined}
        onSelect={handleChatStaffSelect}
        selecting={chatLoading}
      />

      <LoginRequiredDialog open={showLoginDialog} onOpenChange={setShowLoginDialog} />
      <BottomNavigation />
    </div>
  );
};

export default AcademyDetailPage;
