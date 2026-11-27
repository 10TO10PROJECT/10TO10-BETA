import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import QRCode from "react-qr-code";
import { BarChart3, MoreHorizontal } from "lucide-react";
import { toast } from "sonner";

import AppHeader from "@/components/app/AppHeader";
import AcademyActionSheet from "@/components/app/academy-seminar/AcademyActionSheet";
import {
  AcademyBenefitCard,
  AcademyFieldHint,
  AcademyInfoLine,
  AcademyLoading,
  AcademySaveBar,
  AcademyStatsBar,
} from "@/components/app/academy-seminar/AcademyUi";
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
import { supabase } from "@/integrations/supabase/client";
import {
  deleteAcademySession,
  fetchAcademySessions,
  fetchSeminarBenefits,
  formatSessionDateTime,
  getParentCheckInUrl,
  parseSessionLocation,
  resolveAdminAcademyId,
  type AcademySessionRow,
  type SessionBenefitRow,
} from "@/lib/academySession";
import { logError } from "@/lib/errorLogger";
import clockIcon from "@/assets/app/common/clock.png";
import locationIcon from "@/assets/app/common/location.png";
import editIcon from "@/assets/app/academy/seminar_edit.png";
import deleteIcon from "@/assets/app/academy/seminar_delete.png";

const AcademySessionDetailPage = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();

  const [session, setSession] = useState<AcademySessionRow | null>(null);
  const [benefits, setBenefits] = useState<SessionBenefitRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // 헤더 더보기 액션시트
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!sessionId) {
      navigate("/admin/sessions", { replace: true });
      return;
    }

    const load = async () => {
      try {
        const { data: { session: authSession } } = await supabase.auth.getSession();
        const user = authSession?.user;
        if (!user) {
          navigate("/auth?role=admin&mode=email", { replace: true });
          return;
        }

        const academyId = await resolveAdminAcademyId(user.id);
        if (!academyId) {
          toast.error("학원 정보를 찾을 수 없습니다.");
          navigate("/admin/home", { replace: true });
          return;
        }

        const sessions = await fetchAcademySessions(academyId);
        const found = sessions.find((item) => item.id === sessionId) ?? null;
        if (!found) {
          toast.error("설명회를 찾을 수 없습니다.");
          navigate("/admin/sessions", { replace: true });
          return;
        }

        setSession(found);
        setBenefits(await fetchSeminarBenefits(sessionId));
      } catch (error) {
        logError("fetch-academy-session-detail", error);
        toast.error("설명회 정보를 불러올 수 없습니다.");
        navigate("/admin/sessions", { replace: true });
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [navigate, sessionId]);

  const checkInUrl = useMemo(
    () => (sessionId ? getParentCheckInUrl(sessionId) : ""),
    [sessionId],
  );

  const handleDelete = async () => {
    if (!sessionId) return;

    setDeleting(true);
    try {
      await deleteAcademySession(sessionId);
      toast.success("설명회가 삭제되었습니다.");
      navigate("/admin/sessions", { replace: true });
    } catch (error) {
      logError("delete-academy-session", error);
      toast.error("설명회 삭제에 실패했습니다.");
    } finally {
      setDeleting(false);
      setDeleteOpen(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-app-shell flex items-center justify-center">
        <AcademyLoading />
      </div>
    );
  }

  if (!session) return null;

  const location = parseSessionLocation(session.location);
  const displayBenefits =
    benefits.length > 0
      ? benefits
      : session.coupon_benefit_label
        ? [{
            id: "legacy",
            benefitLabel: session.coupon_benefit_label,
            discountValue: session.coupon_discount_value ?? "",
          }]
        : [];

  return (
    <div className="min-h-screen bg-app-shell pb-40">
      <AppHeader
        title="체크인 코드"
        onBack={() => navigate("/admin/sessions")}
        trailing={
          <button
            type="button"
            aria-label="더보기"
            onClick={() => setMenuOpen(true)}
            className="flex h-9 w-9 items-center justify-center text-app-gray-900"
          >
            <MoreHorizontal className="h-6 w-6" strokeWidth={1.75} />
          </button>
        }
      />

      <main className="max-w-lg mx-auto px-5 pt-6 pb-6">
        <h2 className="text-[18px] font-bold leading-[26px] text-app-text">{session.title}</h2>
        <div className="mt-2 space-y-1.5">
          <AcademyInfoLine icon={clockIcon}>{formatSessionDateTime(session.date)}</AcademyInfoLine>
          {location.name && <AcademyInfoLine icon={locationIcon}>{location.name}</AcademyInfoLine>}
        </div>

        <div className="flex flex-col items-center py-10">
          <QRCode value={checkInUrl} size={176} />
          {session.check_in_code && (
            <p className="mt-3 text-[15px] font-semibold leading-[22px] text-app-text">
              {session.check_in_code}
            </p>
          )}
        </div>

        <AcademyStatsBar
          items={[
            { label: "발급", value: session.issued_count ?? 0 },
            { label: "사용", value: session.used_count ?? 0, valueClassName: "text-app-green2" },
            { label: "만료", value: session.expired_count ?? 0, valueClassName: "text-app-gray-500" },
          ]}
        />

        <div className="mt-7">
          <p className="text-[16px] font-bold leading-[22px] text-app-text">
            참석자 혜택 {displayBenefits.length > 0 ? `${displayBenefits.length}개` : ""}
          </p>
          <div className="mt-3.5 space-y-3">
            {displayBenefits.map((benefit) => (
              <AcademyBenefitCard
                key={benefit.id}
                title={benefit.benefitLabel}
                value={benefit.discountValue}
              />
            ))}
          </div>
          {session.coupon_usage_condition && (
            <AcademyFieldHint className="mt-4">{session.coupon_usage_condition}</AcademyFieldHint>
          )}
        </div>
      </main>

      <AcademySaveBar
        onClick={() => navigate(`/admin/sessions/${session.id}/redeem`)}
        footer={
          <button
            type="button"
            className="mt-2 flex h-9 w-full items-center justify-center text-[13px] font-medium text-app-gray-600"
            onClick={() => navigate(`/admin/sessions/${session.id}/report`)}
          >
            리포트 보기
          </button>
        }
      >
        쿠폰 사용 처리
      </AcademySaveBar>

      <AcademyActionSheet
        open={menuOpen}
        onOpenChange={setMenuOpen}
        title={session.title}
        items={[
          {
            asset: editIcon,
            label: "수정하기",
            onSelect: () => navigate(`/admin/sessions/${session.id}/edit`),
          },
          {
            icon: <BarChart3 />,
            label: "리포트 보기",
            onSelect: () => navigate(`/admin/sessions/${session.id}/report`),
          },
          {
            asset: deleteIcon,
            label: "삭제하기",
            destructive: true,
            onSelect: () => setDeleteOpen(true),
          },
        ]}
      />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>설명회를 삭제할까요?</AlertDialogTitle>
            <AlertDialogDescription>
              발급된 쿠폰과 사용 기록도 함께 삭제됩니다. 이 작업은 되돌릴 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-app-error-bg text-app-error"
            >
              {deleting ? "삭제 중..." : "삭제하기"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default AcademySessionDetailPage;
