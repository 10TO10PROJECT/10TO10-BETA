import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import AppHeader from "@/components/app/AppHeader";
import { AcademySheetFrame } from "@/components/app/academy-seminar/AcademyActionSheet";
import {
  ACADEMY_FIELD_CLASS,
  AcademyEmptyText,
  AcademyFormSection,
  AcademyLoading,
  AcademySaveButton,
  AcademySectionDivider,
  AcademyStatusBadge,
  AcademyTintedIcon,
} from "@/components/app/academy-seminar/AcademyUi";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ArrowUpDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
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
import type { SurveyField, SurveyAnswer } from "@/types/surveyField";
import deleteIcon from "@/assets/app/academy/seminar_delete.png";

interface Application {
  id: string;
  student_name: string;
  student_grade: string | null;
  attendee_count: number | null;
  message: string | null;
  custom_answers: Record<string, any> | null;
  created_at: string;
  user_id: string;
  status: string;
  profile?: {
    phone: string | null;
    user_name: string | null;
  };
}

interface SeminarInfo {
  id: string;
  title: string;
  survey_fields: SurveyField[] | null;
  confirmation_mode: string;
}

// 앱 신청자 행의 34px 버튼 공통 규격
const ROW_BUTTON_CLASS =
  "inline-flex h-[34px] shrink-0 items-center justify-center rounded text-[12px] leading-none";

const SeminarApplicantsPage = () => {
  const { seminarId } = useParams<{ seminarId: string }>();
  const navigate = useNavigate();
  const [applications, setApplications] = useState<Application[]>([]);
  const [seminar, setSeminar] = useState<SeminarInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [deleteTarget, setDeleteTarget] = useState<Application | null>(null);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [addForm, setAddForm] = useState({ name: "", phone: "", memo: "" });
  const [addSubmitting, setAddSubmitting] = useState(false);

  useEffect(() => {
    if (seminarId) fetchData();
  }, [seminarId]);

  const fetchData = async () => {
    try {
      const { data: seminarData } = await supabase
        .from("seminars")
        .select("id, title, survey_fields, confirmation_mode")
        .eq("id", seminarId)
        .maybeSingle();

      if (seminarData) {
        setSeminar({
          ...seminarData,
          survey_fields: Array.isArray(seminarData.survey_fields) ? seminarData.survey_fields as any : null,
        });
      }

      const { data, error } = await supabase
        .from("seminar_applications")
        .select("*")
        .eq("seminar_id", seminarId)
        .order("created_at", { ascending: false });

      if (error) throw error;

      if (data && data.length > 0) {
        const userIds = data.map((app) => app.user_id);
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, phone, user_name")
          .in("id", userIds);

        const appsWithProfiles = data.map((app) => ({
          ...app,
          profile: profiles?.find((p) => p.id === app.user_id),
        }));

        setApplications(appsWithProfiles as Application[]);
      } else {
        setApplications([]);
      }
    } catch (error) {
      console.error("Error fetching applicants:", error);
    } finally {
      setLoading(false);
    }
  };

  const updateApplicationStatus = async (appId: string, status: string) => {
    try {
      const { error } = await supabase
        .from("seminar_applications")
        .update({ status })
        .eq("id", appId);

      if (error) throw error;

      setApplications((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, status } : a))
      );
      toast.success(status === "confirmed" ? "승인되었습니다" : "거절되었습니다");
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("상태 변경에 실패했습니다");
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("ko-KR", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getParentPhone = (app: Application) => {
    return app.custom_answers?._parentPhone || app.profile?.phone || null;
  };

  const getAttendeeBreakdown = (app: Application) => {
    const parentCount = Number(app.custom_answers?._parentCount);
    const studentCount = Number(app.custom_answers?._studentCount);
    if (!Number.isFinite(parentCount) && !Number.isFinite(studentCount)) return null;
    return {
      parent: Number.isFinite(parentCount) ? parentCount : 0,
      student: Number.isFinite(studentCount) ? studentCount : 0,
    };
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <AcademyStatusBadge size="md" tone="waiting">대기중</AcademyStatusBadge>;
      case "confirmed":
        return <AcademyStatusBadge size="md" tone="upcoming">참석 확정</AcademyStatusBadge>;
      case "rejected":
        return <AcademyStatusBadge size="md" tone="closed">거절</AcademyStatusBadge>;
      default:
        return (
          <AcademyStatusBadge size="md" tone="closed" className="max-w-20 truncate">
            {status}
          </AcademyStatusBadge>
        );
    }
  };

  const sortedApplications = [...applications].sort((a, b) => {
    const dateA = new Date(a.created_at).getTime();
    const dateB = new Date(b.created_at).getTime();
    return sortOrder === "asc" ? dateA - dateB : dateB - dateA;
  });

  const deleteApplication = async (appId: string) => {
    try {
      const { error } = await supabase
        .from("seminar_applications")
        .delete()
        .eq("id", appId);

      if (error) throw error;

      setApplications((prev) => prev.filter((a) => a.id !== appId));
      setDeleteTarget(null);
      setSelectedApp(null);
      toast.success("신청이 삭제되었습니다");
    } catch (error) {
      console.error("Error deleting application:", error);
      toast.error("삭제에 실패했습니다");
    }
  };

  const handleManualAdd = async () => {
    if (!addForm.name.trim()) {
      toast.error("이름을 입력해주세요");
      return;
    }
    setAddSubmitting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        toast.error("로그인이 필요합니다");
        return;
      }

      const { error } = await supabase.from("seminar_applications").insert({
        seminar_id: seminarId,
        user_id: session.user.id,
        student_name: addForm.name.trim(),
        status: "confirmed",
        custom_answers: {
          _parentPhone: addForm.phone.trim() || null,
          _manualEntry: true,
          _memo: addForm.memo.trim() || null,
        } as any,
      } as any);

      if (error) throw error;

      toast.success("신청이 수동 추가되었습니다");
      setAddDialogOpen(false);
      setAddForm({ name: "", phone: "", memo: "" });
      fetchData();
    } catch (error) {
      console.error("Error adding application:", error);
      toast.error("추가에 실패했습니다");
    } finally {
      setAddSubmitting(false);
    }
  };

  // 앱 ApplicantSummaryRow 의 한 줄 정보: 연락처 | 참석 인원 | 신청일
  const getMetaLine = (app: Application) =>
    [
      getParentPhone(app),
      (app.attendee_count ?? 0) > 1 ? `참석 ${app.attendee_count}명` : null,
      formatDate(app.created_at),
    ]
      .filter(Boolean)
      .join(" | ");

  // 앱 _AnswerBlock: 질문(14px Medium, #9B9B9B) + 4px + 응답(16px Medium)
  const renderAnswerBlock = (key: string, question: React.ReactNode, value: React.ReactNode) => (
    <div key={key}>
      <p className="whitespace-pre-wrap text-[14px] font-medium leading-5 text-app-gray-500">{question}</p>
      <p className="mt-1 whitespace-pre-wrap text-[16px] font-medium leading-[1.45] text-app-text">{value}</p>
    </div>
  );

  // Render detail sheet ordered by survey_fields
  const renderDetailContent = (app: Application) => {
    const surveyFields = seminar?.survey_fields || [];
    const customAnswers = app.custom_answers || {};
    const breakdown = getAttendeeBreakdown(app);
    const totalAttendees = app.attendee_count ?? (breakdown ? breakdown.parent + breakdown.student : 0);

    const surveyBlocks = surveyFields
      .map((field) => {
        if (field.type === "static_text") return null;
        const answer = customAnswers[field.id];
        if (!answer) return null;

        const label = field.label || field.consentText || field.id;
        const value = renderAnswerValue(answer);

        return renderAnswerBlock(
          field.id,
          label.split(/(\*\*[^*]+\*\*)/).map((part: string, i: number) =>
            part.startsWith("**") && part.endsWith("**")
              ? <strong key={i}>{part.slice(2, -2)}</strong>
              : part
          ),
          value,
        );
      })
      .filter(Boolean);

    return (
      <div>
        {/* Basic info */}
        <div className="space-y-5 p-5">
          {renderAnswerBlock("name", "신청자 이름", app.student_name)}
          {totalAttendees >= 1 &&
            renderAnswerBlock(
              "attendees",
              "참석 인원",
              <>
                {totalAttendees}명
                {breakdown && (
                  <span className="text-app-gray-500">
                    {" "}(학부모 {breakdown.parent}명 · 학생 {breakdown.student}명)
                  </span>
                )}
              </>,
            )}
          {getParentPhone(app) && renderAnswerBlock("phone", "신청자 연락처", getParentPhone(app))}
          {app.profile?.user_name && renderAnswerBlock("account", "계정", app.profile.user_name)}
          {renderAnswerBlock("createdAt", "신청일", formatDate(app.created_at))}
        </div>

        {/* Survey answers in form order */}
        {surveyBlocks.length > 0 && (
          <>
            <AcademySectionDivider />
            <div className="space-y-5 p-5">{surveyBlocks}</div>
          </>
        )}

        {/* Legacy message */}
        {app.message && (
          <>
            <AcademySectionDivider />
            <div className="p-5">{renderAnswerBlock("message", "메시지", app.message)}</div>
          </>
        )}

        {/* Approve/reject in detail sheet */}
        {app.status === "pending" && (
          <div className="flex gap-2.5 border-t border-app-gray-100 px-5 pt-3">
            <button
              type="button"
              className="h-12 rounded-lg border border-app-gray-200 bg-white px-6 text-[16px] font-semibold text-app-error"
              onClick={() => {
                updateApplicationStatus(app.id, "rejected");
                setSelectedApp(null);
              }}
            >
              거절
            </button>
            <AcademySaveButton
              className="h-12 flex-1 text-[16px] font-bold"
              onClick={() => {
                updateApplicationStatus(app.id, "confirmed");
                setSelectedApp(null);
              }}
            >
              참석 확정
            </AcademySaveButton>
          </div>
        )}
      </div>
    );
  };

  const renderAnswerValue = (value: any): string => {
    if (typeof value === "object" && value !== null && "value" in value) {
      const v = value.value;
      if (Array.isArray(v)) return v.join(", ");
      if (typeof v === "boolean") return v ? "동의" : "미동의";
      return String(v);
    }
    if (Array.isArray(value)) return value.join(", ");
    if (typeof value === "boolean") return value ? "동의" : "미동의";
    return String(value);
  };

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <AppHeader title="신청자 관리" />

      <main className="max-w-lg mx-auto">
        {/* 요약: 설명회 제목 · 신청 인원 · 수동 추가 */}
        <div className="flex items-end gap-3.5 p-5">
          <div className="min-w-0 flex-1">
            <p className="text-[18px] font-semibold leading-[26px] text-app-text">
              {seminar?.title ?? "신청자 명단"}
            </p>
            <p className="mt-0.5 text-[14px] leading-5 text-app-text">
              신청 {applications.reduce((sum, app) => sum + (app.attendee_count || 1), 0)}명
            </p>
          </div>
          <button
            type="button"
            className="inline-flex h-7 shrink-0 items-center justify-center rounded-lg border border-app-gray-800 bg-white px-[18px] text-[12px] font-semibold text-app-gray-800"
            onClick={() => setAddDialogOpen(true)}
          >
            수동 추가
          </button>
        </div>
        <AcademySectionDivider />

        {/* Sort toggle */}
        {applications.length > 1 && (
          <div className="flex justify-end px-5 pt-3">
            <button
              type="button"
              className="inline-flex items-center gap-1 text-[12px] font-medium leading-[18px] text-app-gray-600"
              onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              {sortOrder === "asc" ? "오래된순" : "최신순"}
            </button>
          </div>
        )}
        {loading ? (
          <AcademyLoading className="py-[60px]" />
        ) : applications.length === 0 ? (
          <AcademyEmptyText className="py-[60px] font-normal">아직 신청자가 없어요</AcademyEmptyText>
        ) : (
          <div>
            {sortedApplications.map((app, index) => (
              <div key={app.id} className="px-5 py-3.5">
                <div className="flex items-center">
                  {/* Profile circle */}
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black text-[14px] font-bold text-white">
                    {index + 1}
                  </div>

                  {/* Name & meta */}
                  <div className="ml-3 min-w-0 flex-1">
                    <p className="truncate text-[16px] font-semibold leading-[22px] text-app-text">
                      {app.student_name}
                    </p>
                    <p className="truncate text-[12px] leading-[18px] text-app-gray-500">{getMetaLine(app)}</p>
                  </div>

                  {/* Status & actions */}
                  <div className="ml-2.5 flex shrink-0 items-center gap-1.5">
                    {getStatusBadge(app.status)}
                    <button
                      type="button"
                      className={`${ROW_BUTTON_CLASS} bg-app-gray-50 px-3.5 font-medium text-app-gray-800`}
                      onClick={() => setSelectedApp(app)}
                    >
                      설문 응답
                    </button>
                    {app.status === "confirmed" && (
                      <button
                        type="button"
                        aria-label="신청 삭제"
                        className="p-1.5 text-app-gray-700"
                        onClick={() => setDeleteTarget(app)}
                      >
                        <AcademyTintedIcon src={deleteIcon} size={18} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Approve/reject buttons */}
                {app.status === "pending" && (
                  <div className="mt-2.5 flex justify-end gap-1.5">
                    <button
                      type="button"
                      className={`${ROW_BUTTON_CLASS} border border-app-gray-300 bg-app-mint px-3 font-semibold text-app-gray-800`}
                      onClick={() => updateApplicationStatus(app.id, "confirmed")}
                    >
                      참석 확정
                    </button>
                    <button
                      type="button"
                      className={`${ROW_BUTTON_CLASS} border border-app-gray-200 bg-white px-3 font-semibold text-app-error`}
                      onClick={() => updateApplicationStatus(app.id, "rejected")}
                    >
                      거절
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>

        {/* Detail Sheet */}
        <AcademySheetFrame
          open={!!selectedApp}
          onOpenChange={(open) => !open && setSelectedApp(null)}
          label="설문 응답"
          className="max-h-[80vh]"
        >
          <div className="flex shrink-0 items-center justify-between px-5 pb-1">
            <p className="text-[18px] font-bold leading-[26px] text-app-text">설문 응답</p>
            {selectedApp && getStatusBadge(selectedApp.status)}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {selectedApp && renderDetailContent(selectedApp)}
            {/* Delete button for confirmed */}
            {selectedApp && selectedApp.status === "confirmed" && (
              <div className="border-t border-app-gray-100 px-5 pt-3">
                <button
                  type="button"
                  className="flex h-12 w-full items-center justify-center gap-1.5 rounded-lg bg-app-error-bg text-[16px] font-semibold text-app-error"
                  onClick={() => setDeleteTarget(selectedApp)}
                >
                  <AcademyTintedIcon src={deleteIcon} size={18} />
                  신청 삭제
                </button>
              </div>
            )}
          </div>
        </AcademySheetFrame>

        {/* Delete confirmation */}
        <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>신청을 삭제할까요?</AlertDialogTitle>
              <AlertDialogDescription>
                {deleteTarget?.student_name}님의 신청을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>취소</AlertDialogCancel>
              <AlertDialogAction
                className="bg-app-error-bg text-app-error"
                onClick={() => deleteTarget && deleteApplication(deleteTarget.id)}
              >
                삭제
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Manual Add Dialog */}
        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogContent className="max-w-sm rounded-[20px] border-0 bg-white">
            <DialogHeader>
              <DialogTitle className="text-left text-[16px] font-bold leading-[22px] text-app-text">
                수동 신청 추가
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-[18px]">
              <AcademyFormSection title="이름" htmlFor="manual-name">
                <Input
                  id="manual-name"
                  value={addForm.name}
                  onChange={(e) => setAddForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="신청자 이름"
                  className={ACADEMY_FIELD_CLASS}
                />
              </AcademyFormSection>
              <AcademyFormSection title="전화번호 (선택)" htmlFor="manual-phone">
                <Input
                  id="manual-phone"
                  value={addForm.phone}
                  onChange={(e) => setAddForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="010-0000-0000"
                  className={ACADEMY_FIELD_CLASS}
                />
              </AcademyFormSection>
              <AcademyFormSection title="메모 (선택)" htmlFor="manual-memo">
                <Input
                  id="manual-memo"
                  value={addForm.memo}
                  onChange={(e) => setAddForm((p) => ({ ...p, memo: e.target.value }))}
                  placeholder="메모 (선택)"
                  className={ACADEMY_FIELD_CLASS}
                />
              </AcademyFormSection>
              <AcademySaveButton className="h-[52px] text-[16px] font-bold" onClick={handleManualAdd} disabled={addSubmitting}>
                {addSubmitting ? "추가 중..." : "추가하기"}
              </AcademySaveButton>
            </div>
          </DialogContent>
        </Dialog>
    </div>
  );
};

export default SeminarApplicantsPage;
