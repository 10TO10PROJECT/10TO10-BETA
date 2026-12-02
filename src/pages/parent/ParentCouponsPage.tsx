import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import AppHeader from "@/components/app/AppHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import {
  fetchUserCoupons,
  getCouponDday,
  isCouponExpired,
} from "@/lib/digitalCoupon";
import { logError } from "@/lib/errorLogger";
import type { DigitalCouponWithAcademy } from "@/types/digitalCoupon";

const TAB_LIST_CLASS =
  "grid h-auto w-full grid-cols-2 rounded-none border-b border-app-gray-200 bg-white p-0";
const TAB_TRIGGER_CLASS =
  "-mb-px h-12 rounded-none border-b-2 border-transparent px-0 py-0 text-title-md font-medium text-app-gray-500 data-[state=active]:border-app-gray-900 data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-app-gray-900 data-[state=active]:shadow-none";

/** `2026-04-25T..` → `26.04.25`. 날짜로 읽을 수 없으면 그대로 둔다. */
function formatShortDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${pad(date.getFullYear() % 100)}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}`;
}

/** 남은 일수 배지. 만료 탭에서는 상태 라벨을 쓴다. */
function getCouponBadge(coupon: DigitalCouponWithAcademy, expired: boolean): string {
  if (!expired) return getCouponDday(coupon.valid_until) ?? "";
  return coupon.status === "used" ? "사용 완료" : "만료";
}

/** 앱 쿠폰 오른쪽 사용 안내 (오프라인 · 학원 데스크에서 코드 제시) */
const UsageGuide = () => (
  <div className="flex w-[108px] shrink-0 flex-col items-center justify-center text-center text-body-md">
    <span className="rounded-[10px] border border-app-gray-100 bg-app-gray-50 px-3.5 py-1.5 text-app-gray-800">
      오프라인
    </span>
    <span className="mt-3.5 text-app-primary-deep">학원 데스크에서</span>
    <span className="mt-0.5 text-app-gray-900">코드 제시</span>
  </div>
);

const ParentCouponsPage = () => {
  const navigate = useNavigate();
  const [coupons, setCoupons] = useState<DigitalCouponWithAcademy[]>([]);
  const [loading, setLoading] = useState(true);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session?.user) {
        navigate("/auth?redirect=/p/coupons", { replace: true });
        return;
      }
      setAuthChecked(true);
    });
  }, [navigate]);

  useEffect(() => {
    if (!authChecked) return;

    fetchUserCoupons()
      .then(setCoupons)
      .catch((error) => {
        logError("fetch-user-coupons", error);
        toast.error("쿠폰함을 불러올 수 없습니다.");
      })
      .finally(() => setLoading(false));
  }, [authChecked]);

  const { activeCoupons, expiredCoupons } = useMemo(() => {
    const active: DigitalCouponWithAcademy[] = [];
    const expired: DigitalCouponWithAcademy[] = [];

    coupons.forEach((coupon) => {
      if (isCouponExpired(coupon)) {
        expired.push(coupon);
      } else {
        active.push(coupon);
      }
    });

    return { activeCoupons: active, expiredCoupons: expired };
  }, [coupons]);

  const renderCouponList = (
    items: DigitalCouponWithAcademy[],
    emptyMessage: string,
    showScanLink: boolean,
  ) => {
    if (loading) {
      return (
        <div className="flex justify-center py-24">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-app-green2" />
        </div>
      );
    }

    if (items.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center px-5 py-24 text-center">
          <p className="text-body-md text-app-gray-500">{emptyMessage}</p>
          {showScanLink && (
            <button
              type="button"
              onClick={() => navigate("/p/check-in")}
              className="mt-6 flex h-11 items-center rounded-lg border border-app-primary-dark/35 bg-app-mint px-10 text-title-md font-medium text-app-primary-dark"
            >
              설명회 QR 스캔하기
            </button>
          )}
        </div>
      );
    }

    return (
      <div className="px-5 pt-6">
        {items.map((coupon) => {
          // 사용 가능 탭(QR 안내가 붙는 탭)이 아니면 만료·사용 완료 쿠폰이다.
          const badge = getCouponBadge(coupon, !showScanLink);
          return (
            <button
              key={coupon.id}
              type="button"
              onClick={() => navigate(`/p/coupons/${coupon.id}`)}
              className={`mb-5 flex w-full items-stretch rounded-xl border border-app-gray-100 bg-white pb-6 pl-5 pr-4 pt-5 text-left active:bg-app-gray-50 ${showScanLink ? "" : "opacity-60"}`}
            >
              <div className="min-w-0 flex-1">
                {badge && (
                  <span className="mb-3 inline-flex rounded bg-app-mint px-2.5 py-[3px] text-body-sm font-medium text-app-gray-800">
                    {badge}
                  </span>
                )}
                <p className="break-keep text-headline-main font-bold text-app-gray-900">
                  {coupon.benefit_label}
                </p>
                <p className="mt-1 text-title-md font-semibold text-app-primary-dark">
                  {coupon.discount_value}
                </p>
                <p className="mt-3 truncate text-title-lg font-medium text-app-gray-900">
                  {coupon.academy?.name ?? "학원"}
                </p>
                <p className="mt-1 text-body-md text-app-gray-700">
                  {formatShortDate(coupon.issued_at)} - {formatShortDate(coupon.valid_until)}
                </p>
                {coupon.usage_condition?.trim() && (
                  <p className="mt-2 text-body-sm text-app-gray-500">{coupon.usage_condition.trim()}</p>
                )}
              </div>
              <div className="mx-3 my-7 w-px shrink-0 bg-app-gray-100" />
              <UsageGuide />
            </button>
          );
        })}
      </div>
    );
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-app-shell flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-app-green2" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-app-shell">
      <AppHeader title="쿠폰함" divider={false} />

      <main className="max-w-lg mx-auto pb-6">
        <Tabs defaultValue="active">
          <TabsList className={TAB_LIST_CLASS}>
            <TabsTrigger value="active" className={TAB_TRIGGER_CLASS}>사용 가능</TabsTrigger>
            <TabsTrigger value="expired" className={TAB_TRIGGER_CLASS}>만료</TabsTrigger>
          </TabsList>
          <TabsContent value="active" className="mt-0">
            {renderCouponList(activeCoupons, "사용할 수 있는 쿠폰이 없어요.", true)}
          </TabsContent>
          <TabsContent value="expired" className="mt-0">
            {renderCouponList(expiredCoupons, "만료된 쿠폰이 없어요.", false)}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default ParentCouponsPage;
