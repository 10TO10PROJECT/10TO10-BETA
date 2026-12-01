import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";

import {
  fetchCouponById,
  fetchCouponStatus,
  formatCountdown,
  getSecondsUntilExpiry,
  isCouponUsable,
  issueCouponUseCode,
} from "@/lib/digitalCoupon";
import { logError } from "@/lib/errorLogger";
import { supabase } from "@/integrations/supabase/client";
import type { CouponUseCode } from "@/types/couponUseCode";

const ParentCouponUseCodePage = () => {
  const { couponId } = useParams<{ couponId: string }>();
  const navigate = useNavigate();

  const [useCode, setUseCode] = useState<CouponUseCode | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [reissuing, setReissuing] = useState(false);
  const [academyName, setAcademyName] = useState("학원");
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  const isExpired = secondsLeft <= 0;

  const loadCode = useCallback(
    async (forceNew = false) => {
      if (!couponId) return;

      const coupon = await fetchCouponById(couponId);
      if (!coupon || !isCouponUsable(coupon)) {
        toast.error("사용할 수 없는 쿠폰입니다.");
        navigate(`/p/coupons/${couponId}`, { replace: true });
        return;
      }

      setAcademyName(coupon.academy?.name ?? "학원");
      const issued = await issueCouponUseCode(couponId, forceNew);
      setUseCode(issued);
      setSecondsLeft(getSecondsUntilExpiry(issued.expires_at));
    },
    [couponId, navigate],
  );

  useEffect(() => {
    if (!couponId) {
      navigate("/p/coupons", { replace: true });
      return;
    }

    loadCode()
      .catch((error) => {
        logError("issue-coupon-use-code", error);
        toast.error("사용 코드 발급에 실패했습니다.");
        navigate(`/p/coupons/${couponId}`, { replace: true });
      })
      .finally(() => setLoading(false));
  }, [couponId, loadCode, navigate]);

  useEffect(() => {
    if (!useCode || isExpired) return;

    const timer = setInterval(() => {
      setSecondsLeft(getSecondsUntilExpiry(useCode.expires_at));
    }, 1000);

    return () => clearInterval(timer);
  }, [useCode, isExpired]);

  useEffect(() => {
    if (!couponId) return;

    const goToComplete = () => {
      navigate(`/p/coupons/${couponId}/complete`, { replace: true });
    };

    const channel = supabase
      .channel(`coupon-status:${couponId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "digital_coupons",
          filter: `id=eq.${couponId}`,
        },
        (payload) => {
          const updated = payload.new as { status?: string };
          if (updated.status === "used") {
            goToComplete();
          }
        },
      )
      .subscribe();

    const fallbackPoll = setInterval(async () => {
      try {
        const status = await fetchCouponStatus(couponId);
        if (status === "used") {
          goToComplete();
        }
      } catch {
        // 폴링 실패는 무시
      }
    }, 10000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(fallbackPoll);
    };
  }, [couponId, navigate]);

  useEffect(() => {
    if (!("wakeLock" in navigator)) return;

    navigator.wakeLock
      .request("screen")
      .then((lock) => {
        wakeLockRef.current = lock;
      })
      .catch(() => {});

    return () => {
      wakeLockRef.current?.release().catch(() => {});
      wakeLockRef.current = null;
    };
  }, []);

  const handleReissue = async () => {
    if (!couponId || reissuing) return;

    setReissuing(true);
    try {
      await loadCode(true);
      toast.success("새 사용 코드가 발급되었습니다.");
    } catch (error) {
      logError("reissue-coupon-use-code", error);
      toast.error("코드 재발급에 실패했습니다.");
    } finally {
      setReissuing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-app-shell flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-app-green2" />
      </div>
    );
  }

  if (!useCode) return null;

  return (
    <div className="min-h-screen bg-app-shell">
      <div className="mx-auto flex min-h-screen w-full max-w-lg flex-col bg-white">
        <main className="flex flex-1 flex-col px-5 pt-16">
          <p className="text-body-md text-app-gray-600">{academyName}</p>
          <h1 className="mt-1 text-title-lg font-bold text-app-text">학원에 코드를 보여주세요</h1>

          <div className="flex flex-1 flex-col items-center justify-center pb-10 text-center">
            <div
              className={`w-full rounded-xl border px-4 py-10 transition-opacity ${
                isExpired
                  ? "border-app-gray-100 bg-app-gray-50 opacity-40"
                  : "border-app-main bg-app-mint-light"
              }`}
            >
              <p
                className="pl-[0.3em] text-[44px] font-bold leading-[52px] tracking-[0.3em] text-app-gray-900 tabular-nums"
                aria-label={`사용 코드 ${useCode.code.split("").join(" ")}`}
              >
                {useCode.code}
              </p>
            </div>

            <p
              className={`mt-6 text-headline-main font-bold tabular-nums ${
                isExpired ? "text-app-gray-400" : "text-app-green2"
              }`}
            >
              {formatCountdown(secondsLeft)}
            </p>

            <p className="mt-2 text-body-md text-app-gray-600">
              {isExpired
                ? "코드가 만료되었습니다. 새 코드를 발급해주세요."
                : "5분간 유효합니다."}
            </p>
          </div>
        </main>

        <div className="px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center">
          {isExpired ? (
            <button
              type="button"
              onClick={handleReissue}
              disabled={reissuing}
              className="inline-flex h-7 items-center rounded-lg border border-app-gray-200 bg-app-gray-50 px-2.5 text-caption-lg font-medium text-app-gray-800 disabled:opacity-40"
            >
              {reissuing ? "발급 중..." : "새로 발급"}
            </button>
          ) : (
            <p className="text-body-sm text-app-gray-500">코드 입력이 완료되면 자동으로 이동합니다.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ParentCouponUseCodePage;
