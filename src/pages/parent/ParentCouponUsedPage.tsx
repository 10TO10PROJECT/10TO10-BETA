import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

import AppBottomBar from "@/components/app/AppBottomBar";
import { Button } from "@/components/ui/button";
import { fetchCouponById, formatUsedAt } from "@/lib/digitalCoupon";
import { logError } from "@/lib/errorLogger";
import type { DigitalCouponWithAcademy } from "@/types/digitalCoupon";

const ParentCouponUsedPage = () => {
  const { couponId } = useParams<{ couponId: string }>();
  const navigate = useNavigate();

  const [coupon, setCoupon] = useState<DigitalCouponWithAcademy | null>(null);
  const [loading, setLoading] = useState(true);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    if (!couponId) {
      navigate("/p/coupons", { replace: true });
      return;
    }

    fetchCouponById(couponId)
      .then((data) => {
        if (!data || data.status !== "used") {
          toast.error("사용 완료된 쿠폰을 찾을 수 없습니다.");
          navigate("/p/coupons", { replace: true });
          return;
        }
        setCoupon(data);
        requestAnimationFrame(() => setShowSuccess(true));
      })
      .catch((error) => {
        logError("fetch-used-coupon", error);
        toast.error("쿠폰 정보를 불러올 수 없습니다.");
        navigate("/p/coupons", { replace: true });
      })
      .finally(() => setLoading(false));
  }, [couponId, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-app-shell flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-app-green2" />
      </div>
    );
  }

  if (!coupon) return null;

  const usedAtLabel = coupon.used_at ? formatUsedAt(coupon.used_at) : null;

  return (
    <div className="min-h-screen bg-app-shell">
      <main className="mx-auto flex min-h-screen w-full max-w-lg flex-col bg-white px-6 pb-28 pt-16">
        <div
          className={`transition-all duration-700 ${
            showSuccess ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          <h1 className="text-headline-main font-semibold text-app-text">사용 완료</h1>
          <p className="mt-2 text-body-sm text-app-gray-600">문의가 있다면 학원에 연락하세요.</p>
        </div>

        <div
          className={`flex flex-1 flex-col items-center justify-center text-center transition-all duration-700 delay-150 ${
            showSuccess ? "opacity-100 scale-100" : "opacity-0 scale-75"
          }`}
        >
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-app-mint">
            <CheckCircle2 className="h-12 w-12 text-app-green2" strokeWidth={1.75} />
          </div>
          <p className="mt-6 text-title-lg font-semibold text-app-gray-900">
            {coupon.academy?.name ?? "학원"}
          </p>
          {usedAtLabel && <p className="mt-1 text-body-md text-app-gray-600">{usedAtLabel}</p>}
        </div>
      </main>

      <AppBottomBar>
        <Button
          className="w-full"
          size="lg"
          onClick={() => navigate("/p/coupons", { replace: true })}
        >
          쿠폰함으로
        </Button>
      </AppBottomBar>
    </div>
  );
};

export default ParentCouponUsedPage;
