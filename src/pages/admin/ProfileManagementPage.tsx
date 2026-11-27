import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useBusinessVerification } from "@/hooks/useBusinessVerification";
import { useAcademyMembership } from "@/hooks/useAcademyMembership";
import AdminBottomNavigation from "@/components/AdminBottomNavigation";
import ImageUpload from "@/components/ImageUpload";
import NicknameSettingsDialog from "@/components/NicknameSettingsDialog";
import TargetRegionSelector from "@/components/TargetRegionSelector";
import AcademyTargetTagsEditor from "@/components/AcademyTargetTagsEditor";

import CurriculumEditor from "@/components/CurriculumEditor";

import ClassScheduleInput from "@/components/ClassScheduleInput";
import AddressSearch from "@/components/AddressSearch";
import { loadNaverMapScript, geocodeAddress } from "@/utils/naverMap";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { toast as sonnerToast } from "sonner";
import {
  Building2,
  Plus,
  Users,
  Pencil,
  Trash2,
  MoreVertical,
  Copy,
  ShieldCheck,
  Clock,
  ShieldAlert,
  ChevronRight,
  MapPin,
  Target,
  Lock,
  Loader2,
} from "lucide-react";
import type { Database } from "@/integrations/supabase/types";
import { logError } from "@/lib/errorLogger";
import { academyProfileSchema, teacherSchema, classSchema, validateInput } from "@/lib/validation";
import { SortableProfileRow } from "@/components/SortableProfileRow";
import AppHeader from "@/components/app/AppHeader";
import {
  ACADEMY_FIELD_CLASS,
  ACADEMY_SAVE_BUTTON_CLASS,
  ACADEMY_SECONDARY_BUTTON_CLASS,
  ACADEMY_SELECT_TRIGGER_CLASS,
  ACADEMY_TEXTAREA_CLASS,
  AcademyChip,
  AcademyFormSection,
  AcademySectionDivider,
  AcademySectionTitle,
  AcademyStaticChip,
  AcademyStickyBar,
} from "@/components/app/academy-profile/AcademyFormParts";
import {
  ACADEMY_TABS_LIST_CLASS,
  ACADEMY_TABS_TRIGGER_CLASS,
  AcademyCourseCard,
  AcademyTeacherItem,
  splitBioLines,
} from "@/components/app/academy-profile/AcademyProfileParts";
import { cn } from "@/lib/utils";
import {
  CLASS_SUBJECT_OPTIONS,
  CLASS_SUBJECT_FILTER_ALL,
  CLASS_SUBJECT_FILTER_NONE,
  CLASS_SUBJECT_FILTER_TRIGGER_CLASS,
  filterClassesBySubject,
} from "@/lib/classSubjects";

type Academy = Database["public"]["Tables"]["academies"]["Row"];

const TAB_CONTENT_CLASS = "mt-0 flex-1 flex-col data-[state=active]:flex";
const DIALOG_CONTENT_CLASS =
  "w-[calc(100vw-2rem)] max-h-[90vh] overflow-y-auto overflow-x-hidden rounded-2xl border-0 bg-white p-5 shadow-lg sm:rounded-2xl";
const DIALOG_TITLE_CLASS = "text-center text-title-md font-medium text-app-text";
const ICON_BUTTON_CLASS = "h-9 w-9 text-app-gray-600";

interface Teacher {
  id: string;
  name: string;
  subject: string | null;
  bio: string | null;
  image_url: string | null;
  member_id: string | null;
  sort_order: number;
}

interface AcademyMemberWithProfile {
  id: string;
  user_id: string;
  role: string;
  grade: string | null;
  status: string;
  profile: {
    user_name: string | null;
  } | null;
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
  /** false면 학부모 미노출, 학원 화면에서만 회색 표시 */
  is_active?: boolean | null;
  sort_order: number;
  curriculum?: CurriculumStep[];
  tags?: string[] | null;
}

type OpenedClassCourseCardProps = {
  cls: Class;
  dragHandle?: ReactNode;
  onEdit: (cls: Class) => void;
  onCopy: (cls: Class) => void;
  onRequestDelete: (cls: Class) => void;
  onToggleActive: (classId: string, isActive: boolean) => void;
  onToggleRecruiting: (classId: string, isRecruiting: boolean) => void;
};

function OpenedClassCourseCard({
  cls,
  dragHandle,
  onEdit,
  onCopy,
  onRequestDelete,
  onToggleActive,
  onToggleRecruiting,
}: OpenedClassCourseCardProps) {
  const isActive = cls.is_active !== false;
  return (
    <AcademyCourseCard
      status={cls.is_recruiting ? "모집중" : "마감"}
      tags={[cls.subject || "과목 미지정", ...(Array.isArray(cls.tags) ? cls.tags : [])]}
      title={cls.name}
      active={isActive}
      target={cls.target_grade || "대상 학년 미정"}
      schedule={cls.schedule}
      price={cls.fee ? `${cls.fee.toLocaleString()}원` : null}
      actions={
        <>
          <Button
            variant="ghost"
            size="icon"
            className={ICON_BUTTON_CLASS}
            onClick={() => onEdit(cls)}
            aria-label="강좌 편집"
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className={ICON_BUTTON_CLASS} aria-label="강좌 더보기">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuItem
                onClick={() => onToggleActive(cls.id, !isActive)}
              >
                {isActive ? "강좌 비활성화하기" : "강좌 활성화하기"}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onCopy(cls)}>
                강좌 복사하기
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-app-error focus:text-app-error"
                onClick={() => onRequestDelete(cls)}
              >
                삭제하기
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {dragHandle}
        </>
      }
      footer={
        <div className="mt-3 flex items-center justify-between border-t border-app-gray-100 pt-3">
          <span className="text-body-sm text-app-gray-600">모집 상태</span>
          <div className="flex items-center gap-2">
            <span
              className={`text-body-sm font-medium ${cls.is_recruiting ? "text-app-primary-dark" : "text-app-gray-500"}`}
            >
              {cls.is_recruiting ? "모집중" : "마감"}
            </span>
            <Switch
              checked={cls.is_recruiting ?? true}
              onCheckedChange={(checked) => onToggleRecruiting(cls.id, checked)}
            />
          </div>
        </div>
      }
    />
  );
}

async function persistTableSortOrder(
  table: "teachers" | "classes",
  orderedIds: string[]
): Promise<boolean> {
  const results = await Promise.all(
    orderedIds.map((id, index) =>
      supabase.from(table).update({ sort_order: index }).eq("id", id)
    )
  );
  return !results.some((r) => r.error);
}

const ProfileManagementPage = () => {
  const navigate = useNavigate();
  const { isVerified, isPending, isRejected, loading: verificationLoading } = useBusinessVerification();
  const { memberships, loading: membershipLoading, joinByCode, refetch: refetchMemberships } = useAcademyMembership();
  const [academy, setAcademy] = useState<Academy | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [isProfileLocked, setIsProfileLocked] = useState(false);

  // Join code state for new users
  const [joinCode, setJoinCode] = useState("");
  const [joining, setJoining] = useState(false);

  // Profile state
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [profileImage, setProfileImage] = useState("");
  const [bannerImage, setBannerImage] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [targetRegions, setTargetRegions] = useState<string[]>([]);
  const [targetTags, setTargetTags] = useState<string[]>([]);
  const [newTag, setNewTag] = useState("");

  // Teachers & Classes state
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [academyMembers, setAcademyMembers] = useState<AcademyMemberWithProfile[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [classListSubjectFilter, setClassListSubjectFilter] = useState(CLASS_SUBJECT_FILTER_ALL);
  /** ON: 활성화된 강좌만 목록에 표시 */
  const [classActiveFilterOnly, setClassActiveFilterOnly] = useState(true);
  const classInsertDefaultsRef = useRef<{ is_recruiting: boolean; is_active: boolean } | null>(null);

  const filteredClasses = useMemo(
    () => filterClassesBySubject(classes, classListSubjectFilter),
    [classes, classListSubjectFilter]
  );

  const classesForListView = useMemo(() => {
    if (!classActiveFilterOnly) return filteredClasses;
    return filteredClasses.filter((c) => c.is_active !== false);
  }, [filteredClasses, classActiveFilterOnly]);

  const canReorderClasses = useMemo(
    () =>
      classListSubjectFilter === CLASS_SUBJECT_FILTER_ALL && !classActiveFilterOnly,
    [classListSubjectFilter, classActiveFilterOnly]
  );

  // Dialog state
  const [isTeacherDialogOpen, setIsTeacherDialogOpen] = useState(false);
  const [isClassDialogOpen, setIsClassDialogOpen] = useState(false);
  const [isNicknameDialogOpen, setIsNicknameDialogOpen] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [editingClass, setEditingClass] = useState<Class | null>(null);
  const [userProfile, setUserProfile] = useState<{ user_name: string | null } | null>(null);

  // Teacher form
  const [teacherName, setTeacherName] = useState("");
  const [teacherSubject, setTeacherSubject] = useState("");
  const [teacherBio, setTeacherBio] = useState("");
  const [teacherImage, setTeacherImage] = useState("");
  const [teacherMemberId, setTeacherMemberId] = useState("");

  // Class form
  const [className, setClassName] = useState("");
  const [classSubject, setClassSubject] = useState("");
  const [classYears, setClassYears] = useState<string[]>([]);
  const [classSchedule, setClassSchedule] = useState("");
  const [classFee, setClassFee] = useState("");
  const [classDescription, setClassDescription] = useState("");
  const [classTeacherId, setClassTeacherId] = useState("");
  const [classCurriculum, setClassCurriculum] = useState<CurriculumStep[]>([]);
  const [classTags, setClassTags] = useState<string[]>([]);
  const [classNewTag, setClassNewTag] = useState("");

  const [pendingDelete, setPendingDelete] = useState<
    | { kind: "teacher"; id: string; name: string }
    | { kind: "class"; id: string; name: string }
    | null
  >(null);
  const [deleteSubmitting, setDeleteSubmitting] = useState(false);

  const { toast } = useToast();

  // Handle join by code
  const handleJoinByCode = async () => {
    if (!joinCode.trim()) {
      sonnerToast.error("참여 코드를 입력해주세요");
      return;
    }

    setJoining(true);
    const result = await joinByCode(joinCode.trim());
    setJoining(false);

    if (result.success) {
      sonnerToast.success(`${result.academyName}에 참여했습니다!`);
      refetchMemberships();
      // Refetch academy data
      if (user) {
        fetchAcademy();
      }
    } else {
      sonnerToast.error(result.error || "참여에 실패했습니다");
    }
  };

  const handleRegisterNewAcademy = () => {
    if (!isVerified) {
      sonnerToast.error("새 학원을 등록하려면 사업자 인증이 필요합니다");
      navigate('/admin/verification');
      return;
    }
    navigate('/academy/setup');
  };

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
      fetchUserProfile();
    }
  }, [user]);

  const fetchUserProfile = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("profiles")
      .select("user_name")
      .eq("id", user.id)
      .maybeSingle();
    setUserProfile(data);
  };

  const fetchAcademy = async () => {
    if (!user) return;

    try {
      // First check academy_members for user's APPROVED membership only
      const { data: memberData, error: memberError } = await supabase
        .from("academy_members")
        .select("academy_id, role, status")
        .eq("user_id", user.id)
        .eq("status", "approved")
        .maybeSingle();

      if (memberError) throw memberError;

      if (memberData) {
        // User is an approved member of an academy, fetch the academy data
        const { data: academyData, error: academyError } = await supabase
          .from("academies")
          .select("*")
          .eq("id", memberData.academy_id)
          .single();

        if (academyError) throw academyError;

        if (academyData) {
          setAcademy(academyData);
          setName(academyData.name);
          setAddress(academyData.address || "");
          setDescription(academyData.description || "");
          setProfileImage(academyData.profile_image || "");
          setBannerImage((academyData as any).banner_image || "");
          setTags(academyData.tags || []);
          setTargetRegions((academyData as any).target_regions || []);
          setTargetTags((academyData as any).target_tags || []);
          setIsProfileLocked((academyData as any).is_profile_locked || false);
          fetchTeachers(academyData.id);
          fetchClasses(academyData.id);
          fetchAcademyMembers(academyData.id);
        }
      } else {
        // Fallback: check if user is owner (for backwards compatibility)
        const { data: ownerData, error: ownerError } = await supabase
          .from("academies")
          .select("*")
          .eq("owner_id", user.id)
          .maybeSingle();

        if (ownerError) throw ownerError;

        if (ownerData) {
          setAcademy(ownerData);
          setName(ownerData.name);
          setAddress(ownerData.address || "");
          setDescription(ownerData.description || "");
          setProfileImage(ownerData.profile_image || "");
          setBannerImage((ownerData as any).banner_image || "");
          setTags(ownerData.tags || []);
          setTargetRegions((ownerData as any).target_regions || []);
          setTargetTags((ownerData as any).target_tags || []);
          setIsProfileLocked((ownerData as any).is_profile_locked || false);
          fetchTeachers(ownerData.id);
          fetchClasses(ownerData.id);
          fetchAcademyMembers(ownerData.id);
        }
      }
    } catch (error) {
      logError("fetch-academy", error);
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
    const rows = (data || []) as (Teacher & { sort_order?: number })[];
    setTeachers(
      rows.map((t) => ({
        ...t,
        sort_order: typeof t.sort_order === "number" ? t.sort_order : 0,
      }))
    );
  };

  const fetchAcademyMembers = async (academyId: string) => {
    try {
      // Fetch approved academy members
      const { data: memberData, error } = await supabase
        .from("academy_members")
        .select("*")
        .eq("academy_id", academyId)
        .eq("status", "approved")
        .order("created_at");

      if (error) throw error;

      if (memberData && memberData.length > 0) {
        const userIds = memberData.map(m => m.user_id);
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, user_name")
          .in("id", userIds);

        const membersWithProfiles = memberData.map(member => ({
          id: member.id,
          user_id: member.user_id,
          role: member.role,
          grade: (member as any).grade || null,
          status: member.status,
          profile: profiles?.find(p => p.id === member.user_id) || null,
        }));

        setAcademyMembers(membersWithProfiles);
      } else {
        setAcademyMembers([]);
      }
    } catch (error) {
      logError("fetch-academy-members", error);
    }
  };

  const fetchClasses = async (academyId: string) => {
    const { data } = await supabase
      .from("classes")
      .select("*")
      .eq("academy_id", academyId)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    
    // Parse curriculum JSON for each class and ensure tags array
    const classesWithCurriculum = (data || []).map((cls: any) => ({
      ...cls,
      subject: cls.subject ?? null,
      sort_order: typeof cls.sort_order === "number" ? cls.sort_order : 0,
      curriculum: Array.isArray(cls.curriculum) ? cls.curriculum : [],
      tags: Array.isArray(cls.tags) ? cls.tags : [],
      is_active: cls.is_active !== false,
    })) as Class[];
    setClasses(classesWithCurriculum);
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleTeacherDragEnd = useCallback(
    (event: DragEndEvent) => {
      if (!academy) return;
      const { active, over } = event;
      if (!over || active.id === over.id) return;
      setTeachers((prev) => {
        const oldIndex = prev.findIndex((t) => t.id === active.id);
        const newIndex = prev.findIndex((t) => t.id === over.id);
        if (oldIndex < 0 || newIndex < 0) return prev;
        const reordered = arrayMove(prev, oldIndex, newIndex);
        void (async () => {
          const ok = await persistTableSortOrder(
            "teachers",
            reordered.map((t) => t.id)
          );
          if (!ok) {
            toast({ title: "순서 저장에 실패했습니다", variant: "destructive" });
            fetchTeachers(academy.id);
          }
        })();
        return reordered;
      });
    },
    [academy, toast, fetchTeachers]
  );

  const handleClassDragEnd = useCallback(
    (event: DragEndEvent) => {
      if (!academy) return;
      const { active, over } = event;
      if (!over || active.id === over.id) return;
      setClasses((prev) => {
        const oldIndex = prev.findIndex((c) => c.id === active.id);
        const newIndex = prev.findIndex((c) => c.id === over.id);
        if (oldIndex < 0 || newIndex < 0) return prev;
        const reordered = arrayMove(prev, oldIndex, newIndex);
        void (async () => {
          const ok = await persistTableSortOrder(
            "classes",
            reordered.map((c) => c.id)
          );
          if (!ok) {
            toast({ title: "순서 저장에 실패했습니다", variant: "destructive" });
            fetchClasses(academy.id);
          }
        })();
        return reordered;
      });
    },
    [academy, toast, fetchClasses]
  );

  const handleAddTag = () => {
    if (newTag.trim() && !tags.includes(newTag.trim())) {
      setTags([...tags, newTag.trim()]);
      setNewTag("");
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((tag) => tag !== tagToRemove));
  };

  const handleSaveProfile = async () => {
    if (!academy) return;

    // Validate input
    const validation = validateInput(academyProfileSchema, {
      name,
      description: description || null,
      profile_image: profileImage || null,
      tags,
    });

    if (!validation.success) {
      toast({ title: "오류", description: (validation as { success: false; error: string }).error, variant: "destructive" });
      return;
    }

    const validatedData = (validation as { success: true; data: { name: string; description?: string | null; profile_image?: string | null; tags: string[] } }).data;

    setSaving(true);
    try {
      let latitude: number | null = null;
      let longitude: number | null = null;
      const trimmedAddress = (address || "").trim();
      if (trimmedAddress) {
        const clientId = import.meta.env.VITE_NAVER_MAP_CLIENT_ID;
        if (clientId) {
          try {
            await loadNaverMapScript(clientId);
            const coords = await geocodeAddress(trimmedAddress);
            if (coords) {
              latitude = coords.lat;
              longitude = coords.lng;
            }
          } catch {
            // 지오코딩 실패 시 주소만 저장
          }
        }
      }

      const updatePayload: Record<string, unknown> = {
        name: validatedData.name,
        address: trimmedAddress || null,
        description: validatedData.description,
        profile_image: validatedData.profile_image,
        banner_image: bannerImage || null,
        tags: validatedData.tags,
        target_regions: targetRegions,
        target_tags: targetTags,
        updated_at: new Date().toISOString(),
      };
      if (latitude != null && longitude != null) {
        updatePayload.latitude = latitude;
        updatePayload.longitude = longitude;
      } else {
        updatePayload.latitude = null;
        updatePayload.longitude = null;
      }

      const { error } = await supabase
        .from("academies")
        .update(updatePayload)
        .eq("id", academy.id);

      if (error) throw error;

      toast({ title: "저장 완료", description: "프로필이 업데이트되었습니다." });
    } catch (error) {
      logError("save-academy", error);
      toast({ title: "오류", description: "저장에 실패했습니다.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  // Teacher CRUD
  const resetTeacherForm = () => {
    setTeacherName("");
    setTeacherSubject("");
    setTeacherBio("");
    setTeacherImage("");
    setTeacherMemberId("");
    setEditingTeacher(null);
  };

  const openTeacherDialog = (teacher?: Teacher) => {
    if (teacher) {
      setEditingTeacher(teacher);
      setTeacherName(teacher.name);
      setTeacherSubject(teacher.subject || "");
      setTeacherBio(teacher.bio || "");
      setTeacherImage(teacher.image_url || "");
      setTeacherMemberId(teacher.member_id || "");
    } else {
      resetTeacherForm();
    }
    setIsTeacherDialogOpen(true);
  };

  // Get member display name (name + grade)
  const getMemberDisplayName = (member: AcademyMemberWithProfile): string => {
    const name = member.profile?.user_name || "이름 없음";
    const grade = member.role === "owner" ? "원장" : getGradeLabel(member.grade);
    return `${name} ${grade}`;
  };

  const getGradeLabel = (grade: string | null): string => {
    switch (grade) {
      case "admin":
        return "원장";
      case "vice_owner":
        return "부원장";
      case "staff":
        return "상담실장";
      case "teacher":
        return "강사";
      default:
        return "상담실장";
    }
  };

  // Get teacher display name with grade from linked member
  const getTeacherDisplayInfo = (teacher: Teacher): { name: string; grade: string } => {
    if (teacher.member_id) {
      const member = academyMembers.find(m => m.id === teacher.member_id);
      if (member) {
        const name = member.profile?.user_name || teacher.name;
        const grade = member.role === "owner" ? "원장" : getGradeLabel(member.grade);
        return { name, grade };
      }
    }
    return { name: teacher.name, grade: "" };
  };

  const handleSaveTeacher = async () => {
    if (!academy) return;

    // Get name from member if linked
    let finalName = teacherName;
    if (teacherMemberId) {
      const member = academyMembers.find(m => m.id === teacherMemberId);
      if (member?.profile?.user_name) {
        finalName = member.profile.user_name;
      }
    }

    // Validate input
    const validation = validateInput(teacherSchema, {
      name: finalName,
      subject: teacherSubject || null,
      bio: teacherBio || null,
      image_url: teacherImage || null,
    });

    if (!validation.success) {
      toast({ title: "오류", description: (validation as { success: false; error: string }).error, variant: "destructive" });
      return;
    }

    const validatedData = (validation as { success: true; data: { name: string; subject?: string | null; bio?: string | null; image_url?: string | null } }).data;

    try {
      if (editingTeacher) {
        const { error } = await supabase
          .from("teachers")
          .update({
            name: validatedData.name,
            subject: validatedData.subject,
            bio: validatedData.bio,
            image_url: validatedData.image_url,
            member_id: teacherMemberId || null,
          })
          .eq("id", editingTeacher.id);
        if (error) throw error;
      } else {
        const nextOrder =
          teachers.length === 0
            ? 0
            : Math.max(...teachers.map((t) => t.sort_order ?? 0)) + 1;
        const { error } = await supabase.from("teachers").insert({
          academy_id: academy.id,
          name: validatedData.name,
          subject: validatedData.subject,
          bio: validatedData.bio,
          image_url: validatedData.image_url,
          member_id: teacherMemberId || null,
          sort_order: nextOrder,
        });
        if (error) throw error;
      }

      toast({ title: "저장 완료" });
      setIsTeacherDialogOpen(false);
      resetTeacherForm();
      fetchTeachers(academy.id);
    } catch (error: unknown) {
      logError("save-teacher", error);
      const message = error instanceof Error ? error.message : undefined;
      toast({
        title: "강사 저장 실패",
        description: message || "권한이 없거나 입력을 확인해주세요.",
        variant: "destructive",
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete || !academy) return;
    setDeleteSubmitting(true);
    try {
      if (pendingDelete.kind === "teacher") {
        const { error } = await supabase.from("teachers").delete().eq("id", pendingDelete.id);
        if (error) throw error;
        await fetchTeachers(academy.id);
      } else {
        const { error } = await supabase.from("classes").delete().eq("id", pendingDelete.id);
        if (error) throw error;
        await fetchClasses(academy.id);
      }
      toast({ title: "삭제 완료" });
      setPendingDelete(null);
    } catch (error) {
      logError("profile-delete", error);
      toast({
        title: "삭제 실패",
        description: "다시 시도하거나 권한을 확인해주세요.",
        variant: "destructive",
      });
    } finally {
      setDeleteSubmitting(false);
    }
  };

  // Class CRUD
  const parseTargetGrade = (target?: string | null) => {
    let years: string[] = [];
    if (!target) return { years };

    // 1) 이미 토큰(유아, 초1, 중2, 고3, 성인 등)들이 들어있는 경우
    const tokenMatches = target.match(/(유아|성인|초[1-6]|중[1-3]|고[1-3])/g);
    if (tokenMatches) {
      years = Array.from(new Set(tokenMatches));
      return { years };
    }

    // 2) 구버전: "초등학생 초1, 초2" 형태에서 토큰만 추출
    const legacyTokenMatches = target.match(/(초[1-6]|중[1-3]|고[1-3])/g);
    if (legacyTokenMatches) {
      years = Array.from(new Set(legacyTokenMatches));
      return { years };
    }

    // 3) 더 구버전: "초등 저학년 1학년" 같은 형태
    const legacyMatch = target.match(/([1-6])학년/);
    if (legacyMatch) {
      const num = legacyMatch[1];
      if (target.includes("초등")) years = [`초${num}`];
      else if (target.includes("중")) years = [`중${Math.min(Number(num), 3)}`];
      else if (target.includes("고")) years = [`고${Math.min(Number(num), 3)}`];
    }

    return { years };
  };

  const gradeChipOptions = [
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

  const toggleClassYear = (year: string) => {
    setClassYears((prev) =>
      prev.includes(year) ? prev.filter((y) => y !== year) : [...prev, year]
    );
  };

  const resetClassForm = () => {
    setClassName("");
    setClassSubject("");
    setClassYears([]);
    setClassSchedule("");
    setClassFee("");
    setClassDescription("");
    setClassTeacherId("");
    setClassCurriculum([]);
    setClassTags([]);
    setClassNewTag("");
    setEditingClass(null);
    classInsertDefaultsRef.current = null;
  };

  const openClassDialog = (cls?: Class) => {
    classInsertDefaultsRef.current = null;
    if (cls) {
      setEditingClass(cls);
      setClassName(cls.name);
      setClassSubject(cls.subject || "");
      const { years } = parseTargetGrade(cls.target_grade || "");
      setClassYears(years || []);
      setClassSchedule(cls.schedule || "");
      setClassFee(cls.fee?.toString() || "");
      setClassDescription(cls.description || "");
      setClassTeacherId(cls.teacher_id || "");
      setClassCurriculum(cls.curriculum || []);
      setClassTags(cls.tags || []);
      setClassNewTag("");
    } else {
      resetClassForm();
    }
    setIsClassDialogOpen(true);
  };

  /** 강좌 추가와 동일한 다이얼로그에 기존 강좌 정보를 채워 넣음 (신규 저장 시 별도 행으로 insert) */
  const openClassDialogAsCopy = (cls: Class) => {
    setEditingClass(null);
    classInsertDefaultsRef.current = {
      is_recruiting: cls.is_recruiting ?? true,
      is_active: cls.is_active !== false,
    };
    setClassName(cls.name);
    setClassSubject(cls.subject || "");
    const { years } = parseTargetGrade(cls.target_grade || "");
    setClassYears(years || []);
    setClassSchedule(cls.schedule || "");
    setClassFee(cls.fee?.toString() || "");
    setClassDescription(cls.description || "");
    setClassTeacherId(cls.teacher_id || "");
    setClassCurriculum(cls.curriculum ? [...cls.curriculum] : []);
    setClassTags(cls.tags ? [...cls.tags] : []);
    setClassNewTag("");
    setIsClassDialogOpen(true);
  };

  const handleAddClassTag = () => {
    if (classNewTag.trim() && !classTags.includes(classNewTag.trim())) {
      setClassTags([...classTags, classNewTag.trim()]);
      setClassNewTag("");
    }
  };

  const handleRemoveClassTag = (tagToRemove: string) => {
    setClassTags(classTags.filter((tag) => tag !== tagToRemove));
  };

  const handleSaveClass = async () => {
    if (!academy || !className.trim()) return;

    try {
      const composedTargetGrade = classYears.length > 0 ? classYears.join(", ") : null;

      const insertDefaults = classInsertDefaultsRef.current;
      const classData = {
        name: className,
        subject: classSubject.trim() || null,
        target_grade: composedTargetGrade,
        schedule: classSchedule || null,
        fee: classFee ? parseInt(classFee) : null,
        description: classDescription || null,
        teacher_id: classTeacherId || null,
        curriculum: classCurriculum as unknown as any,
        tags: classTags,
      };

      if (editingClass) {
        const { error } = await supabase.from("classes").update(classData).eq("id", editingClass.id);
        if (error) throw error;
      } else {
        const nextClassOrder =
          classes.length === 0
            ? 0
            : Math.max(...classes.map((c) => c.sort_order ?? 0)) + 1;
        const { error } = await supabase.from("classes").insert([
          {
            ...classData,
            academy_id: academy.id,
            sort_order: nextClassOrder,
            is_recruiting: insertDefaults?.is_recruiting ?? true,
            is_active: insertDefaults?.is_active ?? true,
          },
        ]);
        if (error) throw error;
      }

      toast({ title: "저장 완료" });
      setIsClassDialogOpen(false);
      resetClassForm();
      classInsertDefaultsRef.current = null;
      await fetchClasses(academy.id);
    } catch (error) {
      console.error("Error saving class:", error);
      const message = error instanceof Error ? error.message : undefined;
      toast({ title: "오류", description: message || "강좌 저장에 실패했습니다.", variant: "destructive" });
    }
  };

  const handleToggleClassActive = async (classId: string, isActive: boolean) => {
    if (!academy) return;
    try {
      const { error } = await supabase.from("classes").update({ is_active: isActive }).eq("id", classId);
      if (error) throw error;
      setClasses((prev) =>
        prev.map((c) => (c.id === classId ? { ...c, is_active: isActive } : c))
      );
      toast({
        title: isActive ? "강좌가 활성화되었습니다" : "강좌가 비활성화되었습니다",
        description: isActive ? "학부모에게 다시 노출됩니다." : "학부모 화면에서는 더 이상 보이지 않습니다.",
      });
    } catch (error) {
      logError("toggle-class-active", error);
      toast({ title: "상태 변경 실패", variant: "destructive" });
    }
  };

  const handleToggleRecruiting = async (classId: string, isRecruiting: boolean) => {
    try {
      const { error } = await supabase
        .from("classes")
        .update({ is_recruiting: isRecruiting })
        .eq("id", classId);
      
      if (error) throw error;
      
      setClasses(prev => prev.map(cls => 
        cls.id === classId ? { ...cls, is_recruiting: isRecruiting } : cls
      ));
      
      toast({ 
        title: isRecruiting ? "모집 상태로 변경" : "마감 상태로 변경",
        description: isRecruiting ? "학생 모집이 시작되었습니다" : "학생 모집이 마감되었습니다"
      });
    } catch (error) {
      logError("toggle-recruiting", error);
      toast({ title: "오류", description: "상태 변경에 실패했습니다", variant: "destructive" });
    }
  };

  if (loading || verificationLoading || membershipLoading) {
    return (
      <div className="min-h-screen bg-app-shell flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-app-main" />
      </div>
    );
  }

  // Verification Status Card Component
  const VerificationStatusCard = () => {
    if (isVerified) {
      return (
        <Card className="shadow-card border-primary/20 bg-primary/5 mb-4">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-medium text-foreground text-sm">사업자 인증 완료</h3>
                <p className="text-xs text-muted-foreground">학원 프로필 등록 및 운영이 가능합니다</p>
              </div>
            </div>
          </CardContent>
        </Card>
      );
    }

    if (isPending) {
      return (
        <Card className="shadow-card border-warning/20 bg-warning/5 mb-4 cursor-pointer" onClick={() => navigate('/admin/verification')}>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-warning/10 flex items-center justify-center">
                <Clock className="w-5 h-5 text-warning" />
              </div>
              <div className="flex-1">
                <h3 className="font-medium text-foreground text-sm">사업자 인증 심사 중</h3>
                <p className="text-xs text-muted-foreground">영업일 1-2일 내 심사가 완료됩니다</p>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      );
    }

    return (
      <Card className="shadow-card border-destructive/20 bg-destructive/5 mb-4 cursor-pointer" onClick={() => navigate('/admin/verification')}>
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-destructive/10 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5 text-destructive" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-foreground text-sm">사업자 인증 필요</h3>
              <p className="text-xs text-muted-foreground">학원 등록을 위해 인증을 완료해주세요</p>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  };

  // Check if user has a pending membership
  const pendingMembership = memberships.find(m => m.membership.status === 'pending');

  if (!academy) {
    return (
      <div className="min-h-screen bg-app-shell pb-28">
        <AppHeader title="학원 계정 설정" showBack={false} showLogo />
        <main className="max-w-lg mx-auto px-5 py-6 space-y-4">
          {/* Pending Membership Notice */}
          {pendingMembership && (
            <div className="rounded-lg bg-app-yellow-bg p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-white">
                  <Clock className="h-5 w-5 text-app-coral" />
                </div>
                <div className="flex-1">
                  <h3 className="mb-1 text-title-md font-semibold text-app-text">승인 대기 중</h3>
                  <p className="mb-2 text-body-md text-app-gray-700">
                    <strong>{pendingMembership.name}</strong> 학원에 참여 요청을 보냈습니다.
                  </p>
                  <p className="text-body-sm text-app-gray-600">
                    학원 원장님이 승인하면 학원 관리 기능을 이용할 수 있습니다.
                  </p>
                </div>
              </div>
            </div>
          )}

          {!pendingMembership && (
            <div className="mb-6 pt-2">
              <h2 className="mb-1 text-headline font-semibold text-app-text">학원 계정을 설정해주세요</h2>
              <p className="text-body-md text-app-gray-600">
                새 학원을 등록하거나, 기존 학원에 참여할 수 있습니다
              </p>
            </div>
          )}

          {/* Option 1: Register New Academy */}
          <div
            className={`cursor-pointer rounded-lg border border-app-gray-100 bg-white transition-colors ${
              isVerified ? 'hover:border-app-green2' : 'opacity-90'
            }`}
            onClick={handleRegisterNewAcademy}
          >
            <div className="flex items-center gap-3 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-app-mint">
                <Building2 className="h-5 w-5 text-app-primary-dark" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-title-md font-medium text-app-text">새 학원 등록하기</h4>
                  {!verificationLoading && !isVerified && (
                    <Lock className="h-4 w-4 text-app-gray-500" />
                  )}
                </div>
                <p className="text-body-sm text-app-gray-600">
                  {isVerified
                    ? "원장으로서 새 학원을 등록합니다"
                    : "사업자 인증 후 등록 가능합니다"
                  }
                </p>
              </div>
              <ChevronRight className="h-5 w-5 text-app-gray-500" />
            </div>
          </div>

          {/* Divider */}
          <div className="flex items-center gap-4 py-2">
            <div className="h-px flex-1 bg-app-gray-100" />
            <span className="text-body-sm text-app-gray-500">또는</span>
            <div className="h-px flex-1 bg-app-gray-100" />
          </div>

          {/* Option 2: Join Existing Academy */}
          <div className="rounded-lg border border-app-gray-100 bg-white p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-app-mint">
                <Users className="h-5 w-5 text-app-primary-dark" />
              </div>
              <div className="flex-1">
                <h4 className="text-title-md font-medium text-app-text">기존 학원에 참여하기</h4>
                <p className="text-body-sm text-app-gray-600">
                  참여 코드로 학원 관리자가 됩니다
                </p>
              </div>
            </div>
            <div className="mt-4 space-y-3">
              <p className="text-body-md text-app-gray-700">
                학원 원장님에게 받은 6자리 참여 코드를 입력하세요.
              </p>
              <div className="flex gap-2">
                <Input
                  placeholder="참여 코드 (예: ABC123)"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  maxLength={6}
                  className={cn(ACADEMY_FIELD_CLASS, "uppercase text-center tracking-widest font-mono")}
                />
                <Button
                  onClick={handleJoinByCode}
                  disabled={joining || !joinCode.trim()}
                  className="h-11 shrink-0 px-5"
                >
                  {joining ? <Loader2 className="w-4 h-4 animate-spin" /> : "참여"}
                </Button>
              </div>
            </div>
          </div>

          {/* Business Verification Link (if not verified) */}
          {!isVerified && !verificationLoading && (
            <div
              className="cursor-pointer rounded-lg bg-app-yellow-bg transition-colors"
              onClick={() => navigate("/admin/verification")}
            >
              <div className="flex items-center gap-3 p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white">
                  <ShieldCheck className="h-5 w-5 text-app-coral" />
                </div>
                <div className="flex-1">
                  <h4 className="text-body-md font-medium text-app-text">사업자 인증하기</h4>
                  <p className="text-body-sm text-app-gray-600">
                    새 학원을 등록하려면 사업자 인증이 필요합니다
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 text-app-gray-500" />
              </div>
            </div>
          )}

          {/* Verification Status (if pending) */}
          {isPending && (
            <div
              className="cursor-pointer rounded-lg bg-app-yellow-bg"
              onClick={() => navigate("/admin/verification")}
            >
              <div className="flex items-center gap-3 p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white">
                  <Clock className="h-5 w-5 text-app-coral" />
                </div>
                <div className="flex-1">
                  <h4 className="text-body-md font-medium text-app-text">사업자 인증 심사 중</h4>
                  <p className="text-body-sm text-app-gray-600">
                    영업일 1-2일 내 심사가 완료됩니다
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 text-app-gray-500" />
              </div>
            </div>
          )}
        </main>
        <AdminBottomNavigation />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-app-shell">
      <AppHeader title="정보 수정하기" divider={false} showLogo />

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col">
        <Tabs defaultValue="profile" className="flex w-full flex-1 flex-col">
          <TabsList className={ACADEMY_TABS_LIST_CLASS}>
            <TabsTrigger value="profile" className={ACADEMY_TABS_TRIGGER_CLASS}>
              프로필
            </TabsTrigger>
            <TabsTrigger value="teachers" className={ACADEMY_TABS_TRIGGER_CLASS}>
              강사진
            </TabsTrigger>
            <TabsTrigger value="classes" className={ACADEMY_TABS_TRIGGER_CLASS}>
              개설 강좌
            </TabsTrigger>
          </TabsList>

          {/* Profile Tab */}
          <TabsContent value="profile" className={TAB_CONTENT_CLASS}>
            <div className="flex-1 px-5 pb-6 pt-5">
              <section>
                <AcademySectionTitle
                  title="로고 이미지"
                  hint="정사각형 | 프로필 목록, 검색 결과에 표시됩니다"
                />
                <div className="mt-3">
                  <ImageUpload
                    value={profileImage}
                    onChange={setProfileImage}
                    folder="academies"
                  />
                </div>
              </section>

              <AcademySectionDivider />

              <section>
                <AcademySectionTitle
                  title="배너 사진"
                  hint="직사각형 | 학원 상세 페이지 상단에 표시됩니다"
                />
                <div className="mt-3">
                  <ImageUpload
                    value={bannerImage}
                    onChange={setBannerImage}
                    folder="academies"
                  />
                </div>
              </section>

              <AcademySectionDivider />

              <section>
                <AcademySectionTitle title="학원명" />
                <div className="mt-3">
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="학원명을 입력해주세요"
                    className={ACADEMY_FIELD_CLASS}
                  />
                </div>
              </section>

              <AcademySectionDivider />

              <section>
                <AcademySectionTitle title="주소" />
                <div className="mt-3">
                  <AddressSearch
                    value={address}
                    onChange={setAddress}
                    placeholder="주소를 검색해주세요"
                  />
                </div>
              </section>

              <AcademySectionDivider />

              <section>
                <AcademySectionTitle title="학원 소개" />
                <div className="mt-3">
                  <Textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={4}
                    placeholder="소개글을 적어주세요"
                    className={ACADEMY_TEXTAREA_CLASS}
                  />
                </div>
              </section>

              <AcademySectionDivider />

              <section>
                <AcademySectionTitle title="학원 특징" hint="학원의 주요 수업과 특징을 입력해주세요" />
                {tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {tags.map((tag) => (
                      <AcademyStaticChip
                        key={tag}
                        onRemove={() => handleRemoveTag(tag)}
                        removeLabel={`${tag} 삭제`}
                      >
                        {tag}
                      </AcademyStaticChip>
                    ))}
                  </div>
                )}
                <div className="mt-3 flex gap-2">
                  <Input
                    placeholder="예) 원어민 수업"
                    value={newTag}
                    onChange={(e) => setNewTag(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddTag()}
                    className={ACADEMY_FIELD_CLASS}
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-11 w-11 shrink-0 rounded border-app-gray-100"
                    onClick={handleAddTag}
                    aria-label="특징 추가"
                  >
                    <Plus className="w-4 h-4" />
                  </Button>
                </div>
              </section>

              <AcademySectionDivider />

              {/* Target Region Selector */}
              {isProfileLocked ? (
                <section>
                  <AcademySectionTitle
                    title="타겟 설정 잠금됨"
                    trailing={<Lock className="h-4 w-4 text-app-coral" />}
                  />
                  <p className="mt-3 rounded bg-app-yellow-bg px-3 py-2.5 text-body-sm text-app-gray-700">
                    슈퍼관리자에 의해 타겟 지역 및 타겟 태그 설정이 잠금되었습니다.
                    변경이 필요하시면 슈퍼관리자에게 문의해주세요.
                  </p>
                  <div className="mt-3 space-y-2">
                    <div className="flex flex-wrap gap-x-2 gap-y-1">
                      {targetRegions.map(region => (
                        <span
                          key={region}
                          className="inline-flex items-center rounded bg-app-gray-50 px-2 py-0.5 text-body-sm text-app-gray-800"
                        >
                          <MapPin className="mr-1 h-3 w-3 text-app-gray-500" />
                          {region}
                        </span>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-x-2 gap-y-1">
                      {targetTags.map(tag => (
                        <span
                          key={tag}
                          className="inline-flex items-center rounded bg-app-gray-50 px-2 py-0.5 text-body-sm text-app-gray-800"
                        >
                          <Target className="mr-1 h-3 w-3 text-app-gray-500" />
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </section>
              ) : (
                <>
                  <TargetRegionSelector
                    selectedRegions={targetRegions}
                    onChange={setTargetRegions}
                  />

                  <AcademySectionDivider />

                  {/* Target Tags Editor for Recommendation */}
                  <AcademyTargetTagsEditor
                    selectedTags={targetTags}
                    onChange={setTargetTags}
                  />
                </>
              )}
            </div>

            <AcademyStickyBar className="px-4">
              <Button className={ACADEMY_SAVE_BUTTON_CLASS} onClick={handleSaveProfile} disabled={saving}>
                {saving ? "저장 중..." : "저장"}
              </Button>
            </AcademyStickyBar>
          </TabsContent>

          {/* Teachers Tab */}
          <TabsContent value="teachers" className={TAB_CONTENT_CLASS}>
            {teachers.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center px-5 py-20 text-center">
                <p className="text-title-md text-app-gray-600">등록된 강사가 없어요</p>
                <p className="mt-2 text-body-sm text-app-gray-500">
                  관리자 탭에서 등록된 멤버를 강사로 추가할 수 있습니다
                </p>
              </div>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleTeacherDragEnd}
              >
                <SortableContext
                  items={teachers.map((t) => t.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="flex-1">
                    {teachers.map((teacher) => {
                      const displayInfo = getTeacherDisplayInfo(teacher);
                      return (
                        <SortableProfileRow
                          key={teacher.id}
                          id={teacher.id}
                          className="relative border-b border-app-gray-100"
                        >
                          {(dragHandle) => (
                            <AcademyTeacherItem
                              imageUrl={teacher.image_url}
                              name={displayInfo.name}
                              role={displayInfo.grade || null}
                              caption={teacher.subject || "과목 미지정"}
                              bullets={splitBioLines(teacher.bio)}
                              trailing={
                                <>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className={ICON_BUTTON_CLASS}
                                    aria-label="강사 수정"
                                    onClick={() => openTeacherDialog(teacher)}
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className={ICON_BUTTON_CLASS}
                                    aria-label="강사 삭제"
                                    onClick={() => {
                                      const info = getTeacherDisplayInfo(teacher);
                                      setPendingDelete({ kind: "teacher", id: teacher.id, name: info.name });
                                    }}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                  {dragHandle}
                                </>
                              }
                            />
                          )}
                        </SortableProfileRow>
                      );
                    })}
                  </div>
                </SortableContext>
              </DndContext>
            )}

            <AcademyStickyBar>
              <Dialog open={isTeacherDialogOpen} onOpenChange={setIsTeacherDialogOpen}>
                <DialogTrigger asChild>
                  <Button
                    variant="secondary"
                    className={ACADEMY_SECONDARY_BUTTON_CLASS}
                    onClick={() => openTeacherDialog()}
                  >
                    강사 추가하기
                  </Button>
                </DialogTrigger>
                <DialogContent className={cn(DIALOG_CONTENT_CLASS, "max-w-sm")}>
                  <DialogHeader>
                    <DialogTitle className={DIALOG_TITLE_CLASS}>
                      {editingTeacher ? "강사 수정" : "강사 추가"}
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-6 pt-2">
                    {/* Link to Academy Member */}
                    <AcademyFormSection title="관리자 연동" hint="선택">
                      <Select
                        value={teacherMemberId || "none"}
                        onValueChange={(value) => {
                          const newValue = value === "none" ? "" : value;
                          setTeacherMemberId(newValue);
                          // Auto-fill name from member
                          if (newValue) {
                            const member = academyMembers.find(m => m.id === newValue);
                            if (member?.profile?.user_name) {
                              setTeacherName(member.profile.user_name);
                            }
                          }
                        }}
                      >
                        <SelectTrigger className={ACADEMY_SELECT_TRIGGER_CLASS}>
                          <SelectValue placeholder="관리자 선택 (선택사항)" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">연동 안함</SelectItem>
                          {academyMembers.map((member) => (
                            <SelectItem key={member.id} value={member.id}>
                              {getMemberDisplayName(member)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="mt-1.5 text-body-sm text-app-gray-500">
                        관리자와 연동하면 이름과 등급이 자동으로 표시됩니다
                      </p>
                    </AcademyFormSection>

                    <AcademyFormSection title="이름 *">
                      <Input
                        value={teacherName}
                        onChange={(e) => setTeacherName(e.target.value)}
                        disabled={!!teacherMemberId}
                        placeholder={teacherMemberId ? "관리자 이름이 자동 적용됩니다" : "강사 이름을 입력해주세요"}
                        className={ACADEMY_FIELD_CLASS}
                      />
                    </AcademyFormSection>
                    <AcademyFormSection title="담당 과목">
                      <Input
                        value={teacherSubject}
                        onChange={(e) => setTeacherSubject(e.target.value)}
                        placeholder="담당 과목을 입력해주세요"
                        className={ACADEMY_FIELD_CLASS}
                      />
                    </AcademyFormSection>
                    <AcademyFormSection title="이력">
                      <Textarea
                        value={teacherBio}
                        onChange={(e) => setTeacherBio(e.target.value)}
                        rows={4}
                        placeholder={"한 줄에 하나씩 입력해주세요\n예) 서울대학교 국문과 졸업\n(전) 대단한학원 원장"}
                        className={cn(ACADEMY_TEXTAREA_CLASS, "min-h-[104px]")}
                      />
                    </AcademyFormSection>
                    <AcademyFormSection title="프로필 사진">
                      <ImageUpload
                        value={teacherImage}
                        onChange={setTeacherImage}
                        folder="teachers"
                      />
                    </AcademyFormSection>
                    <Button className={ACADEMY_SAVE_BUTTON_CLASS} onClick={handleSaveTeacher}>
                      {editingTeacher ? "수정하기" : "추가하기"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </AcademyStickyBar>
          </TabsContent>

          <TabsContent value="classes" className={TAB_CONTENT_CLASS}>
            {classes.length === 0 ? (
              <div className="flex flex-1 items-center justify-center px-5 py-20 text-center">
                <p className="text-title-md text-app-gray-600">등록된 강좌가 없어요</p>
              </div>
            ) : (
              <div className="flex flex-1 flex-col">
                <div className="space-y-2 px-5 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-[13px] font-semibold text-app-text">과목별 보기</span>
                      <Select value={classListSubjectFilter} onValueChange={setClassListSubjectFilter}>
                        <SelectTrigger
                          className={cn(
                            CLASS_SUBJECT_FILTER_TRIGGER_CLASS,
                            "h-9 w-32 max-w-[42vw] shrink-0 rounded border-app-gray-100 text-body-md text-app-text"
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
                    <div className="flex items-center gap-2">
                      <Label
                        htmlFor="class-active-filter-only"
                        className="whitespace-nowrap text-body-md font-normal text-app-gray-800"
                      >
                        활성화 강좌
                      </Label>
                      <Switch
                        id="class-active-filter-only"
                        checked={classActiveFilterOnly}
                        onCheckedChange={setClassActiveFilterOnly}
                      />
                    </div>
                  </div>
                  {(classListSubjectFilter !== CLASS_SUBJECT_FILTER_ALL || classActiveFilterOnly) && (
                    <p className="text-body-sm text-app-gray-500">
                      과목 필터를 사용하거나 「활성화 강좌」만 켜 두면 순서 변경(드래그)을 사용할 수 없습니다. 전체
                      과목·비활성 강좌까지 표시하면 드래그로 순서를 바꿀 수 있습니다.
                    </p>
                  )}
                </div>
                {classesForListView.length === 0 ? (
                  <div className="flex flex-1 items-center justify-center px-5 py-20 text-center">
                    <p className="text-title-md text-app-gray-600">
                      선택한 조건에 맞는 강좌가 없어요
                    </p>
                  </div>
                ) : canReorderClasses ? (
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleClassDragEnd}
                  >
                    <SortableContext
                      items={classes.map((c) => c.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      <div className="space-y-4 p-5">
                        {classes.map((cls) => (
                          <SortableProfileRow key={cls.id} id={cls.id} className="relative">
                            {(dragHandle) => (
                              <OpenedClassCourseCard
                                cls={cls}
                                dragHandle={dragHandle}
                                onEdit={openClassDialog}
                                onCopy={openClassDialogAsCopy}
                                onRequestDelete={(c) =>
                                  setPendingDelete({ kind: "class", id: c.id, name: c.name })
                                }
                                onToggleActive={handleToggleClassActive}
                                onToggleRecruiting={handleToggleRecruiting}
                              />
                            )}
                          </SortableProfileRow>
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>
                ) : (
                  <div className="space-y-4 p-5">
                    {classesForListView.map((cls) => (
                      <OpenedClassCourseCard
                        key={cls.id}
                        cls={cls}
                        onEdit={openClassDialog}
                        onCopy={openClassDialogAsCopy}
                        onRequestDelete={(c) =>
                          setPendingDelete({ kind: "class", id: c.id, name: c.name })
                        }
                        onToggleActive={handleToggleClassActive}
                        onToggleRecruiting={handleToggleRecruiting}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            <AcademyStickyBar>
              <Dialog open={isClassDialogOpen} onOpenChange={setIsClassDialogOpen}>
                <DialogTrigger asChild>
                  <Button
                    variant="secondary"
                    className={ACADEMY_SECONDARY_BUTTON_CLASS}
                    onClick={() => openClassDialog()}
                  >
                    강좌 추가하기
                  </Button>
                </DialogTrigger>
                <DialogContent className={cn(DIALOG_CONTENT_CLASS, "max-w-md")}>
                  <DialogHeader>
                    <DialogTitle className={DIALOG_TITLE_CLASS}>
                      {editingClass ? "강좌 수정" : "강좌 추가"}
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-6 pt-2">
                    <AcademyFormSection title="강좌명 *">
                      <Input
                        value={className}
                        onChange={(e) => setClassName(e.target.value)}
                        placeholder="강좌명을 입력해주세요"
                        className={ACADEMY_FIELD_CLASS}
                      />
                    </AcademyFormSection>
                    <AcademyFormSection title="과목">
                      <Select
                        value={classSubject || "__none__"}
                        onValueChange={(v) => setClassSubject(v === "__none__" ? "" : v)}
                      >
                        <SelectTrigger className={ACADEMY_SELECT_TRIGGER_CLASS}>
                          <SelectValue placeholder="과목을 선택하세요" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__none__">선택 안 함</SelectItem>
                          {CLASS_SUBJECT_OPTIONS.map((s) => (
                            <SelectItem key={s} value={s}>
                              {s}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </AcademyFormSection>
                    <AcademyFormSection title="수강 대상">
                      <div className="flex flex-wrap gap-2">
                        {gradeChipOptions.map((year) => (
                          <AcademyChip
                            key={year}
                            selected={classYears.includes(year)}
                            onClick={() => toggleClassYear(year)}
                          >
                            {year}
                          </AcademyChip>
                        ))}
                      </div>
                    </AcademyFormSection>
                    <div>
                      <ClassScheduleInput value={classSchedule} onChange={setClassSchedule} />
                    </div>
                    <AcademyFormSection title="가격">
                      <div className="flex items-center gap-2.5">
                        <Input
                          type="number"
                          value={classFee}
                          onChange={(e) => setClassFee(e.target.value)}
                          placeholder="0"
                          className={ACADEMY_FIELD_CLASS}
                        />
                        <span className="shrink-0 text-[13.5px] font-medium text-app-text-sub">원 / 월</span>
                      </div>
                    </AcademyFormSection>
                    <AcademyFormSection title="담당 강사">
                      <Select value={classTeacherId} onValueChange={setClassTeacherId}>
                        <SelectTrigger className={ACADEMY_SELECT_TRIGGER_CLASS}>
                          <SelectValue placeholder="선택" />
                        </SelectTrigger>
                        <SelectContent>
                          {teachers.map((t) => (
                            <SelectItem key={t.id} value={t.id}>
                              {t.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </AcademyFormSection>
                    <AcademyFormSection title="강좌 특징">
                      {classTags.length > 0 && (
                        <div className="mb-2.5 flex flex-wrap gap-2">
                          {classTags.map((tag) => (
                            <AcademyStaticChip
                              key={tag}
                              onRemove={() => handleRemoveClassTag(tag)}
                              removeLabel={`${tag} 삭제`}
                            >
                              {tag}
                            </AcademyStaticChip>
                          ))}
                        </div>
                      )}
                      <div className="flex gap-2">
                        <Input
                          placeholder="예) 특강"
                          value={classNewTag}
                          onChange={(e) => setClassNewTag(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && handleAddClassTag()}
                          className={ACADEMY_FIELD_CLASS}
                        />
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-11 w-11 shrink-0 rounded border-app-gray-100"
                          onClick={handleAddClassTag}
                          aria-label="특징 추가"
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                    </AcademyFormSection>
                    <AcademyFormSection title="설명">
                      <Textarea
                        value={classDescription}
                        onChange={(e) => setClassDescription(e.target.value)}
                        rows={3}
                        placeholder="강좌 설명을 입력해주세요"
                        className={cn(ACADEMY_TEXTAREA_CLASS, "min-h-[88px]")}
                      />
                    </AcademyFormSection>

                    {/* Curriculum Editor */}
                    <div>
                      <CurriculumEditor
                        curriculum={classCurriculum}
                        onChange={setClassCurriculum}
                      />
                    </div>

                    <Button className={ACADEMY_SAVE_BUTTON_CLASS} onClick={handleSaveClass}>
                      {editingClass ? "수정하기" : "추가하기"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </AcademyStickyBar>
          </TabsContent>

        </Tabs>
      </main>

      {user && (
        <NicknameSettingsDialog
          open={isNicknameDialogOpen}
          onOpenChange={setIsNicknameDialogOpen}
          currentNickname={userProfile?.user_name || ""}
          userId={user.id}
          onSuccess={(newNickname) => setUserProfile({ user_name: newNickname })}
        />
      )}

      <AlertDialog
        open={!!pendingDelete}
        onOpenChange={(open) => {
          if (!open && !deleteSubmitting) setPendingDelete(null);
        }}
      >
        <AlertDialogContent className="max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingDelete?.kind === "teacher" ? "강사 삭제" : "강좌 삭제"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingDelete && (
                <>
                  <span className="font-medium text-app-text">{pendingDelete.name}</span> 항목을 삭제할까요?
                  삭제한 {pendingDelete.kind === "teacher" ? "강사" : "강좌"} 정보는 되돌릴 수 없어요.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteSubmitting}>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleConfirmDelete();
              }}
              disabled={deleteSubmitting}
              className="bg-app-error-bg text-app-error"
            >
              {deleteSubmitting ? "삭제 중..." : "삭제"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AdminBottomNavigation />
    </div>
  );
};

export default ProfileManagementPage;
