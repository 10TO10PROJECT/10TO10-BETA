import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Phone } from "lucide-react";
import { toast } from "sonner";

import AppBottomBar from "@/components/app/AppBottomBar";
import AppHeader from "@/components/app/AppHeader";
import CouponCard from "@/components/app/coupon/CouponCard";
import { Button } from "@/components/ui/button";
import {
  fetchCouponById,
  formatValidUntil,
  getCouponDday,
  isCouponUsable,
} from "@/lib/digitalCoupon";
import { logError } from "@/lib/errorLogger";
import type { DigitalCouponWithAcademy } from "@/types/digitalCoupon";

const SECTION_TITLE_CLASS = "text-title-md font-semibold text-app-gray-900";
const SECTION_BOX_CLASS = "mt-3 rounded-lg border border-app-gray-100 bg-white px-4 py-3.5";

const ParentCouponDetailPage = () => {
  const { couponId } = useParams<{ couponId: string }>();
  const navigate = useNavigate();

  const [coupon, setCoupon] = useState<DigitalCouponWithAcademy | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!couponId) {
      navigate("/p/coupons", { replace: true });
      return;
    }

    fetchCouponById(couponId)
      .then((data) => {
        if (!data) {
          toast.error("쿠폰을 찾을 수 없습니다.");
          navigate("/p/coupons", { replace: true });
          return;
        }
        setCoupon(data);
      })
      .catch((error) => {
        logError("fetch-coupon-detail", error);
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

  const usable = isCouponUsable(coupon);
  const dDay = getCouponDday(coupon.valid_until);
  const validUntilLabel = formatValidUntil(coupon.valid_until);
  const academyPhone = coupon.academy?.owner?.phone?.trim() || null;
  const statusLabel =
    coupon.status === "used" ? "사용 완료" : usable ? null : "만료됨";

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <AppHeader title="쿠폰 상세" onBack={() => navigate("/p/coupons")} />

      <main className="max-w-lg mx-auto px-5 py-6 space-y-7">
        <CouponCard coupon={coupon} badge={statusLabel ?? dDay} dimmed={!usable} />

        <section>
          <h2 className={SECTION_TITLE_CLASS}>사용 조건</h2>
          <div className={SECTION_BOX_CLASS}>
            <p className="text-body-md text-app-gray-800 whitespace-pre-wrap line-clamp-3">
              {coupon.usage_condition?.trim() || "학원 등록 시 사용 가능합니다."}
            </p>
          </div>
        </section>

        <section>
          <h2 className={SECTION_TITLE_CLASS}>유효기간</h2>
          <div className={SECTION_BOX_CLASS}>
            <p className="text-body-md text-app-gray-800">{validUntilLabel}까지</p>
          </div>
        </section>

        {academyPhone && (
          <section>
            <h2 className={SECTION_TITLE_CLASS}>학원 문의</h2>
            <a
              href={`tel:${academyPhone.replace(/\D/g, "")}`}
              className={`flex items-center gap-2.5 active:bg-app-gray-50 ${SECTION_BOX_CLASS}`}
            >
              <Phone className="h-[18px] w-[18px] text-app-green2" />
              <span className="text-body-md font-medium text-app-gray-900">{academyPhone}</span>
            </a>
          </section>
        )}
      </main>

      <AppBottomBar>
        <Button
          className="w-full"
          size="lg"
          disabled={!usable}
          onClick={() => navigate(`/p/coupons/${coupon.id}/use`)}
        >
          {statusLabel ?? "사용하기"}
        </Button>
      </AppBottomBar>
    </div>
  );
};

export default ParentCouponDetailPage;
