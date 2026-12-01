import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useSuperAdmin } from "@/hooks/useSuperAdmin";
import AppHeader from "@/components/app/AppHeader";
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
import {
  B_SUPER_DANGER_ICON_BUTTON_CLASS,
  B_SUPER_ICON_BUTTON_CLASS,
  BSuperAccessDenied,
  BSuperLoading,
} from "@/components/app/super/BSuperParts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import MultiImageUpload from "@/components/MultiImageUpload";
import { 
  Loader2,
  Plus,
  Trash2,
  Edit,
  ChevronRight,
} from "lucide-react";
import type { SurveyField } from "@/types/surveyField";
import SurveyFormBuilder from "@/components/SurveyFormBuilder";
import AddressSearch from "@/components/AddressSearch";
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
import { toast } from "sonner";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import clockIcon from "@/assets/app/common/clock.png";
import participantIcon from "@/assets/app/academy/seminar_participant.png";

const CARD_ACTION_BUTTON_CLASS = "h-10 flex-1 rounded-lg border-app-gray-100 text-body-md font-medium text-app-gray-800";

interface Seminar {
  id: string;
  title: string;
  description: string | null;
  date: string;
  location: string | null;
  image_url: string | null;
  capacity: number | null;
  status: 'recruiting' | 'closed';
  subject: string | null;
  target_grade: string | null;
  author_id: string | null;
  academy_id: string | null;
  custom_questions: string[] | null;
  application_count?: number;
  author?: {
    user_name: string | null;
  };
}




const gradeOptions = [
  { value: '초등', label: '초등학생' },
  { value: '중등', label: '중학생' },
  { value: '고등', label: '고등학생' },
  { value: '전체', label: '전체' },
  { value: '기타', label: '기타' },
];

const subjectOptions = [
  { value: '수학', label: '수학' },
  { value: '영어', label: '영어' },
  { value: '국어', label: '국어' },
  { value: '과학', label: '과학' },
  { value: '코딩', label: '코딩' },
  { value: '입시설명회', label: '입시설명회' },
  { value: '기타', label: '기타' },
];

const hourOptions = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'));
const minuteOptions = ['00', '15', '30', '45'];

const SuperAdminSeminarPage = () => {
  const navigate = useNavigate();
  const { isSuperAdmin, loading } = useSuperAdmin();
  const [seminars, setSeminars] = useState<Seminar[]>([]);
  const [seminarsLoading, setSeminarsLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSeminar, setEditingSeminar] = useState<Seminar | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  
  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [hour, setHour] = useState('10');
  const [minute, setMinute] = useState('00');
  const [locationName, setLocationName] = useState('');
  const [locationDetail, setLocationDetail] = useState('');
  const [locationAddress, setLocationAddress] = useState('');
  const [capacity, setCapacity] = useState(30);
  const [subject, setSubject] = useState('');
  const [targetGrade, setTargetGrade] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [surveyFields, setSurveyFields] = useState<SurveyField[]>([]);
  const [confirmationMode, setConfirmationMode] = useState("auto");
  const [completionMessage, setCompletionMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && isSuperAdmin) {
      fetchSeminars();
    }
  }, [loading, isSuperAdmin]);

  const fetchSeminars = async () => {
    try {
      const { data, error } = await supabase
        .from('seminars')
        .select('*')
        .is('academy_id', null)
        .order('date', { ascending: false });

      if (error) throw error;

      // Fetch author names
      const authorIds = [...new Set((data || []).filter(s => s.author_id).map(s => s.author_id))];
      let authorsMap: Record<string, string> = {};
      
      if (authorIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, user_name')
          .in('id', authorIds);
        
        if (profiles) {
          authorsMap = profiles.reduce((acc, p) => {
            acc[p.id] = p.user_name || '운영자';
            return acc;
          }, {} as Record<string, string>);
        }
      }

      // Get application counts
      const seminarsWithCounts = await Promise.all(
        (data || []).map(async (seminar) => {
          const { count } = await supabase
            .from("seminar_applications")
            .select("*", { count: "exact", head: true })
            .eq("seminar_id", seminar.id)
            .neq("status", "rejected");

          return {
            ...seminar,
            application_count: count || 0,
            author: { user_name: seminar.author_id ? authorsMap[seminar.author_id] || '운영자' : '운영자' }
          };
        })
      );

      setSeminars(seminarsWithCounts as Seminar[]);
    } catch (error) {
      console.error('Error fetching seminars:', error);
      toast.error('설명회를 불러오는데 실패했습니다');
    } finally {
      setSeminarsLoading(false);
    }
  };


  const resetForm = () => {
    setTitle('');
    setDescription('');
    setDate('');
    setHour('10');
    setMinute('00');
    setLocationName('');
    setLocationDetail('');
    setLocationAddress('');
    setCapacity(30);
    setSubject('');
    setTargetGrade('');
    setImageUrls([]);
    setSurveyFields([]);
    setConfirmationMode("auto");
    setCompletionMessage("");
    setEditingSeminar(null);
  };

  const handleOpenDialog = (seminar?: Seminar) => {
    if (seminar) {
      setEditingSeminar(seminar);
      setTitle(seminar.title);
      setDescription(seminar.description || '');
      const seminarDate = new Date(seminar.date);
      setDate(format(seminarDate, 'yyyy-MM-dd'));
      setHour(format(seminarDate, 'HH'));
      const mins = seminarDate.getMinutes();
      const roundedMins = ['00', '15', '30', '45'].reduce((prev, curr) => 
        Math.abs(parseInt(curr) - mins) < Math.abs(parseInt(prev) - mins) ? curr : prev
      );
      setMinute(roundedMins);
      if (seminar.location) {
        try {
          const parsed = JSON.parse(seminar.location);
          setLocationName(parsed.name || '');
          setLocationDetail(parsed.detail || '');
          setLocationAddress(parsed.address || '');
        } catch {
          setLocationName(seminar.location);
          setLocationDetail('');
          setLocationAddress('');
        }
      } else {
        setLocationName('');
        setLocationDetail('');
        setLocationAddress('');
      }
      setCapacity(seminar.capacity || 30);
      setSubject(seminar.subject || '');
      setTargetGrade(seminar.target_grade || '');
      try {
        const parsed = seminar.image_url ? JSON.parse(seminar.image_url) : [];
        setImageUrls(Array.isArray(parsed) ? parsed : seminar.image_url ? [seminar.image_url] : []);
      } catch {
        setImageUrls(seminar.image_url ? [seminar.image_url] : []);
      }
      const rawFields = (seminar as any).survey_fields;
      setSurveyFields(Array.isArray(rawFields) ? rawFields : []);
      setConfirmationMode((seminar as any).confirmation_mode || "auto");
      setCompletionMessage((seminar as any).completion_message || "");
    } else {
      resetForm();
    }
    setDialogOpen(true);
  };


  const handleSubmit = async () => {
    if (!title.trim() || !date) {
      toast.error('필수 항목을 입력해주세요');
      return;
    }

    setSubmitting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        toast.error('로그인이 필요합니다');
        return;
      }

      const seminarDate = new Date(`${date}T${hour}:${minute}`);
      const validFields = surveyFields.filter(f => f.label?.trim() || f.consentText?.trim());

      const seminarData = {
        title: title.trim(),
        description: description.trim() || null,
        date: seminarDate.toISOString(),
        location: (locationName.trim() || locationDetail.trim() || locationAddress.trim())
          ? JSON.stringify({ name: locationName.trim(), detail: locationDetail.trim(), address: locationAddress.trim() })
          : null,
        capacity,
        subject: subject.trim() || null,
        target_grade: targetGrade || null,
        image_url: imageUrls.length > 0 ? JSON.stringify(imageUrls) : null,
        author_id: session.user.id,
        academy_id: null,
        status: 'recruiting' as const,
        survey_fields: (validFields.length > 0 ? validFields : null) as any,
        confirmation_mode: "manual",
        completion_message: completionMessage.trim() || null,
        updated_at: new Date().toISOString(),
      };

      if (editingSeminar) {
        const { error } = await supabase
          .from('seminars')
          .update(seminarData)
          .eq('id', editingSeminar.id);

        if (error) throw error;
        toast.success('설명회가 수정되었습니다');
      } else {
        const { error } = await supabase
          .from('seminars')
          .insert(seminarData);

        if (error) throw error;
        toast.success('설명회가 등록되었습니다');
      }

      setDialogOpen(false);
      resetForm();
      fetchSeminars();
    } catch (error) {
      console.error('Error saving seminar:', error);
      toast.error('설명회 저장에 실패했습니다');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    try {
      const { error } = await supabase
        .from('seminars')
        .delete()
        .eq('id', deleteId);

      if (error) throw error;
      toast.success('설명회가 삭제되었습니다');
      setSeminars((prev) => prev.filter((s) => s.id !== deleteId));
    } catch (error) {
      console.error('Error deleting seminar:', error);
      toast.error('설명회 삭제에 실패했습니다');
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

  const isExpired = (dateString: string) => {
    return new Date(dateString) < new Date();
  };

  const getEffectiveStatus = (seminar: Seminar) => {
    if (isExpired(seminar.date)) return "closed";
    return seminar.status;
  };

  if (loading) {
    return <BSuperLoading />;
  }

  if (!isSuperAdmin) {
    return <BSuperAccessDenied actionLabel="돌아가기" onAction={() => navigate('/admin/home')} />;
  }

  return (
    <div className="min-h-screen bg-app-shell pb-10">
      <AppHeader title="설명회 관리" onBack={() => navigate('/admin/super')} showLogo />

      <main className="mx-auto max-w-lg px-5 pb-6 pt-4">
        <Button onClick={() => handleOpenDialog()} size="lg" className="w-full gap-2">
          <Plus className="h-4 w-4" />
          새 설명회 등록
        </Button>

        {seminarsLoading ? (
          <AcademyLoading />
        ) : seminars.length === 0 ? (
          <AcademyEmptyText className="pt-10">등록된 설명회가 없습니다</AcademyEmptyText>
        ) : (
          <div className="mt-4 space-y-3">
            {seminars.map((seminar) => {
              const effectiveStatus = getEffectiveStatus(seminar);
              const expired = isExpired(seminar.date);
              return (
                <div key={seminar.id} className="rounded-xl border border-app-gray-100 bg-white p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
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
                      <h4 className="mt-2 text-[15px] font-bold leading-[1.35] text-app-text">
                        {seminar.title}
                      </h4>
                      <p className="mt-1 text-body-sm text-app-gray-500">
                        등록자: {seminar.author?.user_name || '운영자'}
                      </p>
                    </div>
                    <div className="-mr-2 -mt-2 flex shrink-0 items-center">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="설명회 수정"
                        className={B_SUPER_ICON_BUTTON_CLASS}
                        onClick={() => handleOpenDialog(seminar)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="설명회 삭제"
                        className={B_SUPER_DANGER_ICON_BUTTON_CLASS}
                        onClick={() => setDeleteId(seminar.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="mt-2.5 space-y-1.5">
                    <AcademyInfoLine icon={clockIcon}>
                      {format(new Date(seminar.date), 'M/d HH:mm', { locale: ko })}
                    </AcademyInfoLine>
                    <AcademyInfoLine icon={participantIcon}>
                      {seminar.application_count}/{seminar.capacity || 30}명
                    </AcademyInfoLine>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleStatus(seminar)}
                      className={CARD_ACTION_BUTTON_CLASS}
                      disabled={expired}
                    >
                      {expired ? "기간 종료" : (effectiveStatus === "recruiting" ? "마감하기" : "모집 재개")}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className={CARD_ACTION_BUTTON_CLASS}
                      onClick={() => navigate(`/admin/super/seminars/${seminar.id}/applicants`)}
                    >
                      신청자 명단
                      <ChevronRight className="ml-1 h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={(open) => {
        setDialogOpen(open);
        if (!open) resetForm();
      }}>
        <DialogContent className="flex h-[100dvh] max-h-[100dvh] w-full max-w-lg flex-col gap-0 rounded-none border-0 bg-white p-0 sm:rounded-none">
          <div className="flex h-12 shrink-0 items-center justify-center border-b border-app-gray-100">
            <DialogTitle className="text-title-md font-medium text-app-text">
              {editingSeminar ? '설명회 수정' : '새 설명회 등록'}
            </DialogTitle>
            <DialogDescription className="sr-only">설명회 정보를 입력합니다</DialogDescription>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="space-y-[18px] px-5 pb-5 pt-5">
              <AcademyFormSection title="제목 *">
                <Input
                  placeholder="설명회 제목"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={100}
                  className={ACADEMY_FIELD_CLASS}
                />
              </AcademyFormSection>

              <AcademyFormSection title="날짜 *">
                <Input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={ACADEMY_FIELD_CLASS}
                />
              </AcademyFormSection>

              <AcademyFormSection title="시간 *">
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
              </AcademyFormSection>

              <AcademyFormSection title="위치">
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

              <div className="grid grid-cols-2 gap-2.5">
                <AcademyFormSection title="정원">
                  <Input
                    type="number"
                    value={capacity}
                    onChange={(e) => setCapacity(parseInt(e.target.value) || 30)}
                    min={1}
                    className={ACADEMY_FIELD_CLASS}
                  />
                </AcademyFormSection>
                <AcademyFormSection title="대상 학년">
                  <Select value={targetGrade} onValueChange={setTargetGrade}>
                    <SelectTrigger className={ACADEMY_FIELD_CLASS}>
                      <SelectValue placeholder="선택" />
                    </SelectTrigger>
                    <SelectContent>
                      {gradeOptions.map(opt => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </AcademyFormSection>
              </div>

              <AcademyFormSection title="과목/주제">
                <Select value={subject} onValueChange={setSubject}>
                  <SelectTrigger className={ACADEMY_FIELD_CLASS}>
                    <SelectValue placeholder="선택" />
                  </SelectTrigger>
                  <SelectContent>
                    {subjectOptions.map(opt => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </AcademyFormSection>

              <AcademyFormSection title="설명회 안내">
                <AcademyFieldHint className="mb-2">
                  **텍스트**로 볼드체를 적용할 수 있습니다.
                </AcademyFieldHint>
                <Textarea
                  placeholder="설명회 상세 내용을 입력하세요. **볼드체** 사용 가능"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={6}
                  maxLength={2000}
                  className={ACADEMY_TEXTAREA_CLASS}
                />
              </AcademyFormSection>

              <AcademyFormSection title="포스터 이미지 (선택, 최대 10장)">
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
              <AcademyFieldHint className="mb-4">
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
            <AcademySaveButton
              onClick={handleSubmit}
              disabled={submitting || !title.trim() || !date}
            >
              {submitting && <Loader2 className="h-5 w-5 animate-spin" />}
              {submitting ? '저장 중...' : editingSeminar ? '수정' : '등록'}
            </AcademySaveButton>
          </div>
        </DialogContent>
      </Dialog>


      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>설명회 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              이 설명회를 삭제하시겠습니까? 관련 신청 데이터도 함께 삭제됩니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-app-error-bg text-app-error">
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default SuperAdminSeminarPage;
