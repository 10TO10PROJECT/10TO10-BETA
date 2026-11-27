import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAcademyMembership } from "@/hooks/useAcademyMembership";
import AdminBottomNavigation from "@/components/AdminBottomNavigation";
import AppHeader from "@/components/app/AppHeader";
import EmptyState from "@/components/app/EmptyState";
import {
  ACADEMY_SECONDARY_BUTTON_CLASS,
  AcademyStickyBar,
} from "@/components/app/academy-profile/AcademyFormParts";
import {
  ACADEMY_TABS_LIST_CLASS,
  ACADEMY_TABS_TRIGGER_CLASS,
  AcademyCourseCard,
  AcademyEmptyMessage,
  AcademyInfoRow,
  AcademyTeacherItem,
  splitBioLines,
} from "@/components/app/academy-profile/AcademyProfileParts";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Lock } from "lucide-react";
import { getTagLabel } from "@/lib/tagDictionary";
import {
  CLASS_SUBJECT_OPTIONS,
  CLASS_SUBJECT_FILTER_ALL,
  CLASS_SUBJECT_FILTER_NONE,
  CLASS_SUBJECT_FILTER_TRIGGER_CLASS,
  filterClassesBySubject,
} from "@/lib/classSubjects";
import { cn } from "@/lib/utils";
import type { Database } from "@/integrations/supabase/types";
import locationIcon from "@/assets/app/common/location.png";

const PAGE_TITLE = "학원 프로필 관리";
const TAB_CONTENT_CLASS = "mt-0 flex-1 flex-col data-[state=active]:flex";

type Academy = Database["public"]["Tables"]["academies"]["Row"];

interface Teacher {
  id: string;
  name: string;
  subject: string | null;
  bio: string | null;
  image_url: string | null;
}

interface CurriculumStep {
  title: string;
  description: string;
}

interface Class {
  id: string;
  name: string;
  subject: string | null;
  target_grade: string | null;
  schedule: string | null;
  fee: number | null;
  description: string | null;
  teacher_id: string | null;
  is_recruiting: boolean | null;
  /** false면 학부모 미노출 — 읽기 전용 화면에서만 회색으로 표시 */
  is_active?: boolean | null;
  curriculum?: CurriculumStep[];
}

const ProfileReadOnlyPage = () => {
  const navigate = useNavigate();
  const { memberships, loading: membershipLoading } = useAcademyMembership();
  const [academy, setAcademy] = useState<Academy | null>(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [hasEditPermission, setHasEditPermission] = useState(false);
  const [classListSubjectFilter, setClassListSubjectFilter] = useState(CLASS_SUBJECT_FILTER_ALL);

  const filteredClasses = useMemo(
    () => filterClassesBySubject(classes, classListSubjectFilter),
    [classes, classListSubjectFilter]
  );

  useEffect(() => {
    const getUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user ?? null);
    };
    getUser();
  }, []);

  useEffect(() => {
    if (user) {
      fetchAcademy();
    }
  }, [user]);

  const fetchAcademy = async () => {
    if (!user) return;

    try {
      // First check academy_members for user's APPROVED membership only
      const { data: memberData, error: memberError } = await supabase
        .from("academy_members")
        .select("academy_id, role, status, permissions")
        .eq("user_id", user.id)
        .eq("status", "approved")
        .maybeSingle();

      if (memberError) throw memberError;

      let academyId: string | null = null;
      let canEdit = false;

      if (memberData) {
        academyId = memberData.academy_id;
        // Check edit permission: owner has all permissions, or check edit_profile permission
        const permissions = memberData.permissions as Record<string, boolean> | null;
        canEdit = memberData.role === 'owner' || (permissions?.edit_profile === true);
      } else {
        // Fallback: check if user is owner
        const { data: ownerData, error: ownerError } = await supabase
          .from("academies")
          .select("id")
          .eq("owner_id", user.id)
          .maybeSingle();

        if (ownerError) throw ownerError;

        if (ownerData) {
          academyId = ownerData.id;
          canEdit = true; // Owner always has edit permission
        }
      }

      setHasEditPermission(canEdit);

      if (academyId) {
        const { data: academyData, error: academyError } = await supabase
          .from("academies")
          .select("*")
          .eq("id", academyId)
          .single();

        if (academyError) throw academyError;

        if (academyData) {
          setAcademy(academyData);
          fetchTeachers(academyData.id);
          fetchClasses(academyData.id);
        }
      }
    } catch (error) {
      console.error("Error fetching academy:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTeachers = async (academyId: string) => {
    const { data } = await supabase
      .from("teachers")
      .select("*")
      .eq("academy_id", academyId)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    setTeachers((data as Teacher[]) || []);
  };

  const fetchClasses = async (academyId: string) => {
    const { data } = await supabase
      .from("classes")
      .select("*")
      .eq("academy_id", academyId)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    
    const classesWithCurriculum = (data || []).map((cls: any) => ({
      ...cls,
      subject: cls.subject ?? null,
      curriculum: Array.isArray(cls.curriculum) ? cls.curriculum : [],
      is_active: cls.is_active !== false,
    })) as Class[];
    setClasses(classesWithCurriculum);
  };

  const handleEditClick = () => {
    if (hasEditPermission) {
      navigate("/admin/profile");
    }
  };

  if (loading || membershipLoading) {
    return (
      <div className="min-h-screen bg-app-shell pb-28">
        <AppHeader title={PAGE_TITLE} divider={false} showLogo />
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-app-main" />
        </div>
        <AdminBottomNavigation />
      </div>
    );
  }

  if (!academy) {
    return (
      <div className="min-h-screen bg-app-shell pb-28">
        <AppHeader title={PAGE_TITLE} divider={false} showLogo />
        <main className="mx-auto max-w-lg">
          <EmptyState
            title="등록된 학원이 없어요"
            message="학원을 등록하거나 참여 코드로 학원에 합류해주세요"
          />
        </main>
        <AdminBottomNavigation />
      </div>
    );
  }

  const bannerImage = (academy as any).banner_image as string | null | undefined;
  const targetTags = ((academy as any).target_tags ?? []) as string[];

  // 앱의 하단 버튼 자리. 편집 권한이 없으면 하단 탭 높이만큼 여백만 둔다.
  const renderEditBar = (label: string) =>
    hasEditPermission ? (
      <AcademyStickyBar>
        <Button variant="secondary" className={ACADEMY_SECONDARY_BUTTON_CLASS} onClick={handleEditClick}>
          {label}
        </Button>
      </AcademyStickyBar>
    ) : (
      <div className="h-28 shrink-0" />
    );

  return (
    <div className="flex min-h-screen flex-col bg-app-shell">
      <AppHeader title={PAGE_TITLE} divider={false} showLogo />

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col">
        {/* 9:4 배너 · 과목 · 학원명 · 태그 */}
        <div className="aspect-[9/4] w-full bg-app-gray-100">
          {bannerImage && (
            <img src={bannerImage} alt="" className="h-full w-full object-cover" />
          )}
        </div>
        <div className="px-5 py-3">
          {academy.subject && (
            <p className="mb-2 text-body-sm font-medium text-app-gray-600">{academy.subject}</p>
          )}
          <div className="flex items-center gap-3">
            {academy.profile_image && (
              <img
                src={academy.profile_image}
                alt={academy.name}
                className="h-12 w-12 shrink-0 rounded-full border border-app-gray-100 object-cover"
              />
            )}
            <h2 className="min-w-0 break-words text-title-lg font-semibold text-app-text">
              {academy.name}
            </h2>
          </div>
          {academy.tags && academy.tags.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1">
              {academy.tags.map((tag, idx) => (
                <span
                  key={idx}
                  className="rounded bg-app-gray-50 px-2 py-0.5 text-body-sm text-app-gray-800"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        <Tabs defaultValue="profile" className="flex flex-1 flex-col">
          <TabsList className={ACADEMY_TABS_LIST_CLASS}>
            <TabsTrigger value="profile" className={ACADEMY_TABS_TRIGGER_CLASS}>홈</TabsTrigger>
            <TabsTrigger value="teachers" className={ACADEMY_TABS_TRIGGER_CLASS}>강사진</TabsTrigger>
            <TabsTrigger value="classes" className={ACADEMY_TABS_TRIGGER_CLASS}>개설 강좌</TabsTrigger>
          </TabsList>

          {/* 홈 탭 */}
          <TabsContent value="profile" className={TAB_CONTENT_CLASS}>
            <div className="flex-1 py-4">
              {academy.address && (
                <AcademyInfoRow icon={locationIcon}>
                  <p className="break-words">{academy.address}</p>
                </AcademyInfoRow>
              )}

              <div className="mt-4 h-3 w-full bg-app-gray-50" />

              <div className="space-y-8 pt-6">
                {academy.description && (
                  <section className="px-5">
                    <h3 className="text-title-lg font-semibold text-app-text">학원 소개</h3>
                    <p className="mt-2 whitespace-pre-wrap break-words text-body-md text-app-gray-700">
                      {academy.description}
                    </p>
                  </section>
                )}

                {targetTags.length > 0 && (
                  <section className="px-5">
                    <h3 className="flex items-center text-title-lg font-semibold text-app-text">
                      타겟 태그
                      {(academy as any).is_profile_locked && (
                        <Lock className="ml-1.5 h-4 w-4 text-app-gray-500" />
                      )}
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-x-2 gap-y-1">
                      {targetTags.map((tag: string, idx: number) => (
                        <span
                          key={idx}
                          className="rounded bg-app-gray-50 px-2 py-0.5 text-body-sm text-app-gray-800"
                        >
                          {getTagLabel(tag)}
                        </span>
                      ))}
                    </div>
                  </section>
                )}
              </div>
            </div>
            {renderEditBar("정보 수정하기")}
          </TabsContent>

          {/* 강사진 탭 */}
          <TabsContent value="teachers" className={TAB_CONTENT_CLASS}>
            {teachers.length === 0 ? (
              <AcademyEmptyMessage>등록된 강사가 없어요</AcademyEmptyMessage>
            ) : (
              <div className="flex-1 divide-y divide-app-gray-100">
                {teachers.map((teacher) => (
                  <AcademyTeacherItem
                    key={teacher.id}
                    imageUrl={teacher.image_url}
                    name={teacher.name}
                    caption={teacher.subject}
                    bullets={splitBioLines(teacher.bio)}
                  />
                ))}
              </div>
            )}
            {renderEditBar("강사진 수정하기")}
          </TabsContent>

          {/* 개설 강좌 탭 */}
          <TabsContent value="classes" className={TAB_CONTENT_CLASS}>
            {classes.length > 0 && (
              <div className="flex items-center justify-between px-5 pt-4">
                <span className="text-[13px] font-semibold text-app-text">과목별 보기</span>
                <Select value={classListSubjectFilter} onValueChange={setClassListSubjectFilter}>
                  <SelectTrigger
                    className={cn(
                      CLASS_SUBJECT_FILTER_TRIGGER_CLASS,
                      "h-9 w-36 rounded border-app-gray-100 text-body-md text-app-text"
                    )}
                  >
                    <SelectValue placeholder="전체" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={CLASS_SUBJECT_FILTER_ALL}>전체</SelectItem>
                    <SelectItem value={CLASS_SUBJECT_FILTER_NONE}>과목 미지정</SelectItem>
                    {CLASS_SUBJECT_OPTIONS.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {classes.length === 0 ? (
              <AcademyEmptyMessage>등록된 강좌가 없어요</AcademyEmptyMessage>
            ) : filteredClasses.length === 0 ? (
              <AcademyEmptyMessage>선택한 조건에 맞는 강좌가 없어요</AcademyEmptyMessage>
            ) : (
              <div className="flex-1 space-y-4 p-5">
                {filteredClasses.map((cls) => {
                  const teacher = teachers.find(t => t.id === cls.teacher_id);
                  const isActive = cls.is_active !== false;
                  return (
                    <AcademyCourseCard
                      key={cls.id}
                      status={cls.is_recruiting ? "모집중" : "마감"}
                      tags={cls.subject ? [cls.subject] : []}
                      title={cls.name}
                      active={isActive}
                      target={cls.target_grade}
                      schedule={cls.schedule}
                      price={cls.fee ? `${cls.fee.toLocaleString()}원` : null}
                      extra={
                        <>
                          {teacher && (
                            <p className="mt-2 text-body-sm text-app-gray-700">
                              담당 <span className="font-medium text-app-gray-900">{teacher.name}</span>
                            </p>
                          )}

                          {cls.description && (
                            <p className="mt-2 line-clamp-2 text-body-sm text-app-gray-600">
                              {cls.description}
                            </p>
                          )}

                          {/* 커리큘럼 미리보기 */}
                          {cls.curriculum && cls.curriculum.length > 0 && (
                            <div className="mt-3 rounded bg-app-gray-50 px-3 py-2.5">
                              <p className="text-caption-md font-semibold text-app-gray-700">커리큘럼</p>
                              <div className="mt-1 space-y-0.5">
                                {cls.curriculum.slice(0, 3).map((step, idx) => (
                                  <p key={idx} className="text-body-sm text-app-gray-600">
                                    {idx + 1}. {step.title}
                                  </p>
                                ))}
                                {cls.curriculum.length > 3 && (
                                  <p className="text-body-sm text-app-gray-500">
                                    ...외 {cls.curriculum.length - 3}개
                                  </p>
                                )}
                              </div>
                            </div>
                          )}
                        </>
                      }
                    />
                  );
                })}
              </div>
            )}
            {renderEditBar("강좌 수정하기")}
          </TabsContent>
        </Tabs>
      </main>

      <AdminBottomNavigation />
    </div>
  );
};

export default ProfileReadOnlyPage;
