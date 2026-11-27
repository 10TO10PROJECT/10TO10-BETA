import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import AdminBottomNavigation from "@/components/AdminBottomNavigation";
import SurveyFormBuilder from "@/components/SurveyFormBuilder";
import MultiImageUpload from "@/components/MultiImageUpload";
import AppHeader from "@/components/app/AppHeader";
import AcademyActionSheet from "@/components/app/academy-seminar/AcademyActionSheet";
import AcademyTimeline, {
  AcademySeminarCard,
  formatKoreanTime,
  groupByMonth,
} from "@/components/app/academy-seminar/AcademyTimeline";
import {
  ACADEMY_FIELD_CLASS,
  ACADEMY_TEXTAREA_CLASS,
  AcademyEmptyText,
  AcademyFieldHint,
  AcademyFormSection,
  AcademyInfoLine,
  AcademyLoading,
  AcademySaveButton,
  AcademySectionDivider,
  AcademyStatusBadge,
} from "@/components/app/academy-seminar/AcademyUi";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus } from "lucide-react";
import type { SurveyField } from "@/types/surveyField";
import AddressSearch from "@/components/AddressSearch";
import { toast } from "sonner";
import clockIcon from "@/assets/app/common/clock.png";
import locationIcon from "@/assets/app/common/location.png";
import editIcon from "@/assets/app/academy/seminar_edit.png";
import participantIcon from "@/assets/app/academy/seminar_participant.png";
import finishIcon from "@/assets/app/academy/seminar_finish.png";
import deleteIcon from "@/assets/app/academy/seminar_delete.png";

interface Seminar {
  id: string;
  title: string;
  description: string | null;
  date: string;
  location: string | null;
  capacity: number | null;
  status: "recruiting" | "closed";
  subject: string | null;
  target_grade: string | null;
  image_url: string | null;
  custom_questions: string[] | null;
  application_count?: number;
}




const hourOptions = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'));
const minuteOptions = ['00', '15', '30', '45'];

// 카드에 보여 줄 장소 이름. location 은 JSON({name, detail, address}) 또는 옛 평문이다.
const getLocationLabel = (location: string | null): string => {
  if (!location) return "";
  try {
    const parsed: unknown = JSON.parse(location);
    if (typeof parsed !== "object" || parsed === null) return location;
    const { name, address } = parsed as { name?: string; address?: string };
    return name || address || "";
  } catch {
    return location;
  }
};

const SeminarManagementPage = () => {
  const navigate = useNavigate();
  const [seminars, setSeminars] = useState<Seminar[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [academyId, setAcademyId] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingSeminar, setEditingSeminar] = useState<Seminar | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  // 카드를 누르면 여는 액션시트의 대상
  const [actionSeminar, setActionSeminar] = useState<Seminar | null>(null);

  // Form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [hour, setHour] = useState("10");
  const [minute, setMinute] = useState("00");
  const [locationName, setLocationName] = useState("");
  const [locationDetail, setLocationDetail] = useState("");
  const [locationAddress, setLocationAddress] = useState("");
  const [capacity, setCapacity] = useState(30);
  const [subject, setSubject] = useState("");
  const [targetGrade, setTargetGrade] = useState("");
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [surveyFields, setSurveyFields] = useState<SurveyField[]>([]);
  const [confirmationMode, setConfirmationMode] = useState("auto");
  const [completionMessage, setCompletionMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) {
        fetchAcademyAndSeminars(session.user.id);
      }
    });
  }, []);

  const fetchAcademyAndSeminars = async (userId: string) => {
    try {
      // Check if user has approved academy membership
      const { data: memberData } = await supabase
        .from("academy_members")
        .select("academy_id")
        .eq("user_id", userId)
        .eq("status", "approved")
        .maybeSingle();

      let academyData = memberData?.academy_id ? { id: memberData.academy_id } : null;

      if (!academyData) {
        // Fallback: check if user is owner
        const { data: ownerData } = await supabase
          .from("academies")
          .select("id")
          .eq("owner_id", userId)
          .maybeSingle();
        academyData = ownerData;
      }

      if (academyData) {
        setAcademyId(academyData.id);
        fetchSeminars(academyData.id);
      } else {
        setLoading(false);
      }
    } catch (error) {
      console.error("Error:", error);
      setLoading(false);
    }
  };

  const fetchSeminars = async (academyId: string) => {
    try {
      const { data, error } = await supabase
        .from("seminars")
        .select("*")
        .eq("academy_id", academyId)
        .order("date", { ascending: true });

      if (error) throw error;

      // Get application counts
      const seminarsWithCounts = await Promise.all(
        (data || []).map(async (seminar) => {
          const { count } = await supabase
            .from("seminar_applications")
            .select("*", { count: "exact", head: true })
            .eq("seminar_id", seminar.id)
            .neq("status", "rejected");

          return { ...seminar, application_count: count || 0 };
        })
      );

      setSeminars(seminarsWithCounts as Seminar[]);
    } catch (error) {
      console.error("Error fetching seminars:", error);
    } finally {
      setLoading(false);
    }
  };



  const resetForm = () => {
    setTitle("");
    setDescription("");
    setDate("");
    setHour("10");
    setMinute("00");
    setLocationName("");
    setLocationDetail("");
    setLocationAddress("");
    setCapacity(30);
    setSubject("");
    setTargetGrade("");
    setImageUrls([]);
    setSurveyFields([]);
    setConfirmationMode("auto");
    setCompletionMessage("");
    setEditingSeminar(null);
  };

  const openEditDialog = (seminar: Seminar) => {
    setEditingSeminar(seminar);
    setTitle(seminar.title);
    setDescription(seminar.description || "");
    const seminarDate = new Date(seminar.date);
    setDate(seminarDate.toISOString().split("T")[0]);
    setHour(seminarDate.getHours().toString().padStart(2, '0'));
    // Round minute to nearest 15
    const mins = seminarDate.getMinutes();
    const roundedMins = ['00', '15', '30', '45'].reduce((prev, curr) =>
      Math.abs(parseInt(curr) - mins) < Math.abs(parseInt(prev) - mins) ? curr : prev
    );
    setMinute(roundedMins);
    // Parse location JSON
    if (seminar.location) {
      try {
        const parsed = JSON.parse(seminar.location);
        setLocationName(parsed.name || "");
        setLocationDetail(parsed.detail || "");
        setLocationAddress(parsed.address || "");
      } catch {
        setLocationName(seminar.location);
        setLocationDetail("");
        setLocationAddress("");
      }
    } else {
      setLocationName("");
      setLocationDetail("");
      setLocationAddress("");
    }
    setCapacity(seminar.capacity || 30);
    setSubject(seminar.subject || "");
    setTargetGrade(seminar.target_grade || "");
    // Parse image_url - could be JSON array or single URL
    try {
      const parsed = seminar.image_url ? JSON.parse(seminar.image_url) : [];
      setImageUrls(Array.isArray(parsed) ? parsed : seminar.image_url ? [seminar.image_url] : []);
    } catch {
      setImageUrls(seminar.image_url ? [seminar.image_url] : []);
    }
    // Load survey_fields from seminar (cast from Json)
    const rawFields = (seminar as any).survey_fields;
    setSurveyFields(Array.isArray(rawFields) ? rawFields : []);
    setConfirmationMode((seminar as any).confirmation_mode || "auto");
    setCompletionMessage((seminar as any).completion_message || "");
    setIsDialogOpen(true);
  };

  const openCreateDialog = () => {
    resetForm();
    setIsDialogOpen(true);
  };

  const handleSaveSeminar = async () => {
    if (!academyId) {
      toast.error("학원 정보가 없습니다");
      return;
    }

    if (!title.trim() || !date) {
      toast.error("제목과 날짜를 입력해주세요");
      return;
    }

    setSubmitting(true);
    try {
      const dateTime = new Date(`${date}T${hour}:${minute}`).toISOString();

      // Filter survey fields with labels
      const validFields = surveyFields.filter(f => f.label?.trim() || f.consentText?.trim());

      const seminarData = {
        title,
        description: description || null,
        date: dateTime,
        location: (locationName.trim() || locationDetail.trim() || locationAddress.trim())
          ? JSON.stringify({ name: locationName.trim(), detail: locationDetail.trim(), address: locationAddress.trim() })
          : null,
        capacity,
        subject: subject || null,
        target_grade: targetGrade || null,
        image_url: imageUrls.length > 0 ? JSON.stringify(imageUrls) : null,
        survey_fields: (validFields.length > 0 ? validFields : null) as any,
        confirmation_mode: "manual",
        completion_message: completionMessage.trim() || null,
      };

      if (editingSeminar) {
        const { error } = await supabase
          .from("seminars")
          .update(seminarData)
          .eq("id", editingSeminar.id);

        if (error) throw error;
        toast.success("설명회가 수정되었습니다");
      } else {
        const { data: newSeminar, error } = await supabase.from("seminars").insert({
          academy_id: academyId,
          ...seminarData,
          status: "recruiting",
        }).select('id').single();

        if (error) throw error;

        // 쏘다 알림톡 발송 (fire-and-forget) - 신규 등록 시에만
        if (newSeminar?.id) {
          supabase.functions.invoke('notify-seminar-event', {
            body: { eventType: 'seminar_published', seminarId: newSeminar.id },
          }).catch(() => {});
        }

        toast.success("설명회가 등록되었습니다");
      }

      setIsDialogOpen(false);
      resetForm();
      fetchSeminars(academyId);
    } catch (error) {
      console.error("Error saving seminar:", error);
      toast.error("저장에 실패했습니다");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSeminar = async () => {
    if (!deleteId || !academyId) return;

    try {
      const { error } = await supabase
        .from("seminars")
        .delete()
        .eq("id", deleteId);

      if (error) throw error;

      setSeminars((prev) => prev.filter((s) => s.id !== deleteId));
      toast.success("설명회가 삭제되었습니다");
    } catch (error) {
      console.error("Error deleting seminar:", error);
      toast.error("삭제에 실패했습니다");
    } finally {
      setDeleteId(null);
    }
  };

  const toggleStatus = async (seminar: Seminar) => {
    try {
      const newStatus = seminar.status === "recruiting" ? "closed" : "recruiting";
      const { error } = await supabase
        .from("seminars")
        .update({ status: newStatus })
        .eq("id", seminar.id);

      if (error) throw error;

      setSeminars((prev) =>
        prev.map((s) => (s.id === seminar.id ? { ...s, status: newStatus } : s))
      );
      toast.success(newStatus === "closed" ? "마감되었습니다" : "모집이 재개되었습니다");
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("상태 변경에 실패했습니다");
    }
  };

  // Check if seminar date has passed (auto-close)
  const isExpired = (dateString: string) => {
    return new Date(dateString) < new Date();
  };

  // Get effective status considering expiration
  const getEffectiveStatus = (seminar: Seminar) => {
    if (isExpired(seminar.date)) return "closed";
    return seminar.status;
  };

  const getToggleLabel = (seminar: Seminar) => {
    if (isExpired(seminar.date)) return "기간 종료";
    return getEffectiveStatus(seminar) === "recruiting" ? "마감하기" : "모집 재개";
  };

  const renderSeminarCard = (seminar: Seminar) => {
    const effectiveStatus = getEffectiveStatus(seminar);
    const expired = isExpired(seminar.date);
    const locationLabel = getLocationLabel(seminar.location);
    return (
      <AcademySeminarCard onClick={() => setActionSeminar(seminar)}>
        <div className="flex flex-wrap items-center gap-1.5">
          {effectiveStatus === "recruiting" && (
            <AcademyStatusBadge tone="upcoming">모집중</AcademyStatusBadge>
          )}
          {effectiveStatus === "closed" && (
            <AcademyStatusBadge tone="closed">{expired ? "기간 마감" : "마감"}</AcademyStatusBadge>
          )}
          {seminar.subject && (
            <span className="inline-flex h-5 items-center rounded-full border border-app-gray-100 px-2 text-[10.5px] font-bold text-app-gray-600">
              {seminar.subject}
            </span>
          )}
        </div>
        <p className="mt-2 text-[15px] font-bold leading-[1.35] text-app-text">{seminar.title}</p>
        <p className="mt-1.5 text-[13px] font-medium leading-[18px] text-app-text">
          {seminar.application_count} / {seminar.capacity || 30}명 신청
        </p>
        <div className="mt-2.5 space-y-1.5">
          <AcademyInfoLine icon={clockIcon}>{formatKoreanTime(new Date(seminar.date))}</AcademyInfoLine>
          {locationLabel && <AcademyInfoLine icon={locationIcon}>{locationLabel}</AcademyInfoLine>}
        </div>
      </AcademySeminarCard>
    );
  };

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <AppHeader
        title="설명회"
        onBack={() => navigate("/admin/home")}
        trailing={
          <button
            type="button"
            aria-label="새 설명회 등록"
            onClick={openCreateDialog}
            className="flex h-9 w-9 items-center justify-center text-app-gray-900"
          >
            <Plus className="h-6 w-6" strokeWidth={1.75} />
          </button>
        }
      />

      <main className="max-w-lg mx-auto px-5 pt-5 pb-6">
        {loading ? (
          <AcademyLoading />
        ) : !academyId ? (
          <AcademyEmptyText className="pt-10">먼저 학원을 등록해주세요</AcademyEmptyText>
        ) : seminars.length === 0 ? (
          <AcademyEmptyText className="pt-10">설명회가 없습니다</AcademyEmptyText>
        ) : (
          <AcademyTimeline
            groups={groupByMonth(seminars, (seminar) => new Date(seminar.date))}
            getDate={(seminar) => new Date(seminar.date)}
            getKey={(seminar) => seminar.id}
            renderCard={renderSeminarCard}
          />
        )}
      </main>

      {/* 카드 더보기 액션시트 */}
      <AcademyActionSheet
        open={!!actionSeminar}
        onOpenChange={(open) => !open && setActionSeminar(null)}
        title={actionSeminar?.title ?? ""}
        items={
          actionSeminar
            ? [
                {
                  asset: editIcon,
                  label: "수정하기",
                  onSelect: () => openEditDialog(actionSeminar),
                },
                {
                  asset: participantIcon,
                  label: "신청자 관리",
                  onSelect: () => navigate(`/admin/seminars/${actionSeminar.id}/applicants`),
                },
                {
                  asset: finishIcon,
                  label: getToggleLabel(actionSeminar),
                  disabled: isExpired(actionSeminar.date),
                  onSelect: () => toggleStatus(actionSeminar),
                },
                {
                  asset: deleteIcon,
                  label: "삭제하기",
                  destructive: true,
                  onSelect: () => setDeleteId(actionSeminar.id),
                },
              ]
            : []
        }
      />

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={(open) => {
        setIsDialogOpen(open);
        if (!open) resetForm();
      }}>
        <DialogContent className="flex h-[100dvh] max-h-[100dvh] max-w-lg flex-col gap-0 border-0 bg-white p-0 sm:rounded-none">
          <div className="flex h-12 shrink-0 items-center justify-center border-b border-app-gray-100">
            <DialogTitle className="text-title-md font-medium text-app-text">
              {editingSeminar ? "설명회 수정" : "설명회 등록"}
            </DialogTitle>
            <DialogDescription className="sr-only">설명회 정보를 입력합니다</DialogDescription>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="space-y-[18px] px-5 pb-5 pt-5">
              <AcademyFormSection title="설명회 제목">
                <Input
                  placeholder="설명회를 입력해주세요"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={ACADEMY_FIELD_CLASS}
                />
              </AcademyFormSection>
              <AcademyFormSection title="설명회 일시">
                <Input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={ACADEMY_FIELD_CLASS}
                />
              </AcademyFormSection>
              <div>
                <p className="mb-1.5 text-[12px] font-medium leading-[18px] text-app-gray-600">시작 시간</p>
                <div className="grid grid-cols-2 gap-2.5">
                  <Select value={hour} onValueChange={setHour}>
                    <SelectTrigger className={ACADEMY_FIELD_CLASS}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {hourOptions.map(h => (
                        <SelectItem key={h} value={h}>{h}시</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={minute} onValueChange={setMinute}>
                    <SelectTrigger className={ACADEMY_FIELD_CLASS}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {minuteOptions.map(m => (
                        <SelectItem key={m} value={m}>{m}분</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <AcademyFormSection title="장소">
                <Input
                  placeholder="예) 서울역 컨벤션홀"
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  className={ACADEMY_FIELD_CLASS}
                />
              </AcademyFormSection>
              <AcademyFormSection title="도로명주소">
                <AddressSearch
                  value={locationAddress}
                  onChange={setLocationAddress}
                  placeholder="주소를 입력하세요"
                />
              </AcademyFormSection>
              <AcademyFormSection title="정원">
                <Input
                  type="number"
                  min={1}
                  value={capacity}
                  onChange={(e) => setCapacity(Number(e.target.value))}
                  className={ACADEMY_FIELD_CLASS}
                />
              </AcademyFormSection>
              <div className="grid grid-cols-2 gap-2.5">
                <AcademyFormSection title="과목">
                  <Select value={subject} onValueChange={setSubject}>
                    <SelectTrigger className={ACADEMY_FIELD_CLASS}>
                      <SelectValue placeholder="선택" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="수학">수학</SelectItem>
                      <SelectItem value="영어">영어</SelectItem>
                      <SelectItem value="국어">국어</SelectItem>
                      <SelectItem value="과학">과학</SelectItem>
                      <SelectItem value="코딩">코딩</SelectItem>
                      <SelectItem value="기타">기타</SelectItem>
                    </SelectContent>
                  </Select>
                </AcademyFormSection>
                <AcademyFormSection title="대상">
                  <Select value={targetGrade} onValueChange={setTargetGrade}>
                    <SelectTrigger className={ACADEMY_FIELD_CLASS}>
                      <SelectValue placeholder="선택" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="초등학생">초등학생</SelectItem>
                      <SelectItem value="중학생">중학생</SelectItem>
                      <SelectItem value="고등학생">고등학생</SelectItem>
                      <SelectItem value="기타">기타</SelectItem>
                    </SelectContent>
                  </Select>
                </AcademyFormSection>
              </div>
              <AcademyFormSection title="설명회 설명 (선택)">
                <AcademyFieldHint className="mb-2">
                  **텍스트**로 볼드체를 적용할 수 있습니다.
                </AcademyFieldHint>
                <Textarea
                  placeholder="설명회 상세 내용을 입력하세요. **볼드체** 사용 가능"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={6}
                  className={ACADEMY_TEXTAREA_CLASS}
                />
              </AcademyFormSection>
              <AcademyFormSection title="포스터 이미지 (선택)">
                <MultiImageUpload
                  values={imageUrls}
                  onChange={setImageUrls}
                  folder="seminars"
                  maxImages={10}
                />
              </AcademyFormSection>
            </div>

            <AcademySectionDivider />

            {/* Survey Fields Section */}
            <div className="px-5 py-5">
              <p className="text-[14px] font-semibold leading-5 text-app-text">신청자 설문</p>
              <AcademyFieldHint className="mb-4 mt-1">
                설문 질문에도 **텍스트**로 볼드체를 적용할 수 있습니다.
              </AcademyFieldHint>
              <SurveyFormBuilder
                fields={surveyFields}
                onChange={setSurveyFields}
                maxFields={20}
              />
            </div>

            <AcademySectionDivider />

            {/* Completion Message */}
            <div className="px-5 pb-6 pt-5">
              <AcademyFormSection title="신청 완료 안내 메시지">
                <Textarea
                  placeholder="예: 신청이 완료되었습니다. 당일 10분 전까지 입장해주세요."
                  value={completionMessage}
                  onChange={(e) => setCompletionMessage(e.target.value)}
                  rows={3}
                  maxLength={500}
                  className={ACADEMY_TEXTAREA_CLASS}
                />
                <AcademyFieldHint className="mt-1.5">
                  신청 완료 후 학부모에게 표시됩니다.
                </AcademyFieldHint>
              </AcademyFormSection>
            </div>
          </div>

          <div className="shrink-0 border-t border-app-gray-100 bg-white px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3">
            <AcademySaveButton onClick={handleSaveSeminar} disabled={submitting}>
              {submitting ? "저장 중..." : (editingSeminar ? "수정하기" : "등록하기")}
            </AcademySaveButton>
          </div>
        </DialogContent>
      </Dialog>


      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>설명회를 삭제할까요?</AlertDialogTitle>
            <AlertDialogDescription>
              삭제한 설명회는 되돌릴 수 없어요. 관련 신청 데이터도 함께 삭제됩니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteSeminar} className="bg-app-error-bg text-app-error">
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AdminBottomNavigation />
    </div>
  );
};

export default SeminarManagementPage;
