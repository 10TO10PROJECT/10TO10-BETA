import { Building2 } from "lucide-react";

import { cn } from "@/lib/utils";
import type { DigitalCoupon } from "@/types/digitalCoupon";

interface CouponCardAcademy {
  name: string;
  profile_image: string | null;
}

interface CouponCardProps {
  coupon: DigitalCoupon & { academy?: CouponCardAcademy | null };
  /** 왼쪽 위 라벨(D-day·상태). 비어 있으면 그리지 않는다. */
  badge?: string | null;
  /** 만료·사용 완료 쿠폰은 흐리게 보인다. */
  dimmed?: boolean;
  className?: string;
}

/** `2026-04-25T..` → `26.04.25`. 날짜로 읽을 수 없으면 그대로 둔다. */
function formatShortDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${pad(date.getFullYear() % 100)}.${pad(date.getMonth() + 1)}.${pad(date.getDate())}`;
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

/** 쿠폰함(앱 my_coupons_page)의 쿠폰 카드와 같은 모양. 학원 프로필 이미지를 학원명 앞에 함께 보여 준다. */
const CouponCard = ({ coupon, badge, dimmed = false, className }: CouponCardProps) => {
  const academyName = coupon.academy?.name ?? "학원";
  const usageCondition = coupon.usage_condition?.trim();

  return (
    <div
      className={cn(
        "flex w-full items-stretch rounded-xl border border-app-gray-100 bg-white pb-6 pl-5 pr-4 pt-5 text-left",
        dimmed && "opacity-60",
        className,
      )}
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
        <div className="mt-3 flex items-center gap-2">
          <div className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-app-gray-50 text-app-gray-400">
            {coupon.academy?.profile_image ? (
              <img
                src={coupon.academy.profile_image}
                alt={academyName}
                className="h-full w-full object-cover"
              />
            ) : (
              <Building2 className="h-3.5 w-3.5" />
            )}
          </div>
          <p className="truncate text-title-lg font-medium text-app-gray-900">{academyName}</p>
        </div>
        <p className="mt-1 text-body-md text-app-gray-700">
          {formatShortDate(coupon.issued_at)} - {formatShortDate(coupon.valid_until)}
        </p>
        {usageCondition && (
          <p className="mt-2 text-body-sm text-app-gray-500">{usageCondition}</p>
        )}
      </div>
      <div className="mx-3 my-7 w-px shrink-0 bg-app-gray-100" />
      <UsageGuide />
    </div>
  );
};

export default CouponCard;
