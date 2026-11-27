import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Download } from "lucide-react";
import { toast } from "sonner";

import AppHeader from "@/components/app/AppHeader";
import {
  AcademyEmptyText,
  AcademyLoading,
  AcademySaveBar,
  AcademySectionDivider,
  AcademyStatsBar,
  AcademyStatusBadge,
} from "@/components/app/academy-seminar/AcademyUi";
import {
  downloadSessionReportCsv,
  fetchSessionReport,
  formatSessionDateTime,
  markCouponEnrolled,
  resolveAdminAcademyId,
  type SessionReport,
  type SessionReportRow,
} from "@/lib/academySession";
import { logError } from "@/lib/errorLogger";
import { supabase } from "@/integrations/supabase/client";

function formatReportDate(dateString: string) {
  return new Date(dateString).toLocaleDateString("ko-KR", {
    month: "short",
    day: "numeric",
  });
}

const AcademySessionReportPage = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();

  const [report, setReport] = useState<SessionReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrollingId, setEnrollingId] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    if (!sessionId) return;

    try {
      const data = await fetchSessionReport(sessionId);
      setReport(data);
    } catch (error) {
      logError("fetch-session-report", error);
      toast.error("리포트를 불러올 수 없습니다.");
      navigate(`/admin/sessions/${sessionId}`, { replace: true });
    } finally {
      setLoading(false);
    }
  }, [navigate, sessionId]);

  useEffect(() => {
    if (!sessionId) {
      navigate("/admin/sessions", { replace: true });
      return;
    }

    const init = async () => {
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

      await loadReport();
    };

    init();
  }, [loadReport, navigate, sessionId]);

  const handleEnroll = async (row: SessionReportRow) => {
    if (!sessionId || row.enrolled_at) return;

    setEnrollingId(row.coupon_id);
    try {
      await markCouponEnrolled(row.coupon_id, sessionId);
      toast.success("등록 처리되었습니다.");
      await loadReport();
    } catch (error) {
      logError("mark-coupon-enrolled", error);
      toast.error("등록 처리에 실패했습니다.");
    } finally {
      setEnrollingId(null);
    }
  };

  const handleDownloadCsv = () => {
    if (!report) return;
    downloadSessionReportCsv(report);
    toast.success("CSV 파일을 다운로드했습니다.");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-app-shell flex items-center justify-center">
        <AcademyLoading />
      </div>
    );
  }

  if (!report) return null;

  const { summary } = report;

  return (
    <div className="min-h-screen bg-app-shell pb-32">
      <AppHeader title="사후 리포트" onBack={() => navigate(`/admin/sessions/${sessionId}`)} />

      <main className="max-w-lg mx-auto">
        <div className="p-5">
          <h2 className="text-[18px] font-semibold leading-[26px] text-app-text">{report.seminar_title}</h2>
          <p className="mt-0.5 text-[14px] leading-5 text-app-text">
            {formatSessionDateTime(report.seminar_date)}
          </p>

          <div className="mt-4 space-y-2">
            <AcademyStatsBar
              items={[
                { label: "발급", value: summary.issued },
                { label: "사용", value: summary.used, valueClassName: "text-app-green2" },
                { label: "만료", value: summary.expired, valueClassName: "text-app-gray-500" },
              ]}
            />
            <AcademyStatsBar
              items={[
                { label: "등록 전환률", value: `${summary.conversion_rate}%` },
                { label: "등록", value: `${summary.enrolled}명` },
              ]}
            />
          </div>
        </div>

        <AcademySectionDivider />

        <div className="pt-5">
          <p className="px-5 text-[16px] font-bold leading-[22px] text-app-text">학부모 목록</p>

          {report.rows.length === 0 ? (
            <AcademyEmptyText className="py-[60px] font-normal">발급된 쿠폰이 없습니다.</AcademyEmptyText>
          ) : (
            <div className="mt-1.5">
              {report.rows.map((row) => (
                <div key={row.coupon_id} className="flex items-center gap-2.5 px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[16px] font-semibold leading-[22px] text-app-text">
                      {row.parent_name_masked}
                    </p>
                    <p className="truncate text-[12px] leading-[18px] text-app-gray-500">
                      ***-{row.phone_suffix} | {formatReportDate(row.issued_at)} 발급
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <AcademyStatusBadge size="md" tone={row.status === "used" ? "upcoming" : "closed"}>
                      {row.status === "used" ? "사용" : row.is_expired ? "만료" : "미사용"}
                    </AcademyStatusBadge>
                    {row.enrolled_at ? (
                      <AcademyStatusBadge size="md" tone="ongoing">등록됨</AcademyStatusBadge>
                    ) : (
                      <button
                        type="button"
                        className="inline-flex h-[34px] items-center justify-center rounded border border-app-gray-300 bg-app-mint px-3 text-[12px] font-semibold text-app-gray-800 disabled:opacity-40"
                        disabled={enrollingId === row.coupon_id}
                        onClick={() => handleEnroll(row)}
                      >
                        {enrollingId === row.coupon_id ? "처리 중..." : "등록 처리"}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <AcademySaveBar disabled={!report.rows.length} onClick={handleDownloadCsv}>
        <Download className="h-5 w-5" />
        CSV 다운로드
      </AcademySaveBar>
    </div>
  );
};

export default AcademySessionReportPage;
