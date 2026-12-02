import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

import AppBottomBar from "@/components/app/AppBottomBar";
import CouponCard from "@/components/app/coupon/CouponCard";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import {
  formatValidUntil,
  getCouponDday,
  issueSeminarCoupons,
} from "@/lib/digitalCoupon";
import { logError } from "@/lib/errorLogger";
import type { DigitalCoupon } from "@/types/digitalCoupon";

interface CouponView extends DigitalCoupon {
  academy?: {
    name: string;
    profile_image: string | null;
  } | null;
}

const ParentCheckInCompletePage = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();

  const [coupons, setCoupons] = useState<CouponView[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    if (!sessionId) {
      navigate("/p/check-in", { replace: true });
      return;
    }

    const issueCoupons = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) {
          navigate(`/p/check-in/${sessionId}/verify`, { replace: true });
          return;
        }

        const issued = await issueSeminarCoupons(sessionId);
        const couponIds = issued.map((coupon) => coupon.id);
        const { data: enriched, error } = await supabase
          .from("digital_coupons")
          .select("*, academy:academies(name, profile_image)")
          .in("id", couponIds)
          .order("created_at", { ascending: true });

        if (error) throw error;
        setCoupons((enriched ?? issued) as CouponView[]);
        requestAnimationFrame(() => setShowSuccess(true));
      } catch (error) {
        logError("check-in-issue-coupon", error);
        toast.error("쿠폰 발급에 실패했습니다. 다시 시도해주세요.");
        navigate(`/p/check-in/${sessionId}/verify`, { replace: true });
      } finally {
        setLoading(false);
      }
    };

    issueCoupons();
  }, [navigate, sessionId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-app-shell flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-app-green2" />
      </div>
    );
  }

  if (coupons.length === 0) return null;

  const primaryCoupon = coupons[0];
  const validUntilLabel = formatValidUntil(primaryCoupon.valid_until);
  const dDay = getCouponDday(primaryCoupon.valid_until);

  return (
    <div className="min-h-screen bg-app-shell">
      <main className="mx-auto flex min-h-screen w-full max-w-lg flex-col bg-white px-6 pb-28 pt-16">
        <div
          className={`transition-all duration-700 ${
            showSuccess ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          <CheckCircle2 className="h-10 w-10 text-app-green2" strokeWidth={1.75} />
          <h1 className="mt-4 whitespace-pre-line text-headline-main font-semibold text-app-text">
            {`참석 확인이 완료됐어요\n쿠폰 ${coupons.length}개가 발급되었습니다`}
          </h1>
          <p className="mt-2 text-body-sm text-app-gray-600">{validUntilLabel}까지 사용 가능</p>
        </div>

        <div
          className={`mt-8 space-y-5 transition-all duration-700 delay-150 ${
            showSuccess ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          {coupons.map((coupon) => (
            <CouponCard
              key={coupon.id}
              coupon={coupon}
              badge={coupons.length === 1 ? dDay : null}
            />
          ))}
        </div>
      </main>

      <AppBottomBar>
        <Button
          className="w-full"
          size="lg"
          onClick={() => navigate("/p/coupons", { replace: true })}
        >
          내 쿠폰함으로
        </Button>
      </AppBottomBar>
    </div>
  );
};

export default ParentCheckInCompletePage;
