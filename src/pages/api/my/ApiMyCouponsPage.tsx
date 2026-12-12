import { useQuery } from "@tanstack/react-query";
import { fetchMyCoupons } from "@/lib/api/my";
import type { MyCoupon } from "@/lib/api/myModels";
import { AsyncList, MySubPage, myKeys } from "./parts";

const AVAILABLE = "AVAILABLE";
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})/;

/** `2026-04-25` → `26.04.25`. 형식이 다르면 그대로 둔다. */
function shortDate(date: string): string {
  const match = ISO_DATE_PATTERN.exec(date);
  return match ? `${match[1].slice(2)}.${match[2]}.${match[3]}` : date;
}

/** 남은 일수 배지. dDay 가 없으면 상태 라벨을 쓴다. */
function badgeLabel(coupon: MyCoupon): string {
  if (coupon.dDay == null) return coupon.statusLabel;
  return coupon.dDay === 0 ? "D-DAY" : `D-${coupon.dDay}`;
}

/** 쿠폰 오른쪽 사용 안내 (오프라인 · 학원 데스크에서 코드 제시) */
const UsageGuide = () => (
  <div className="flex w-[108px] shrink-0 flex-col items-center justify-center text-center text-body-md">
    <span className="rounded-[10px] border border-app-gray-100 bg-app-gray-50 px-3.5 py-1.5 text-app-gray-800">
      오프라인
    </span>
    <span className="mt-3.5 text-app-primary-deep">학원 데스크에서</span>
    <span className="mt-0.5 text-app-gray-900">코드 제시</span>
  </div>
);

const CouponCard = ({ coupon }: { coupon: MyCoupon }) => {
  const badge = badgeLabel(coupon);
  const description = coupon.description?.trim() ?? "";

  return (
    <div className="flex items-stretch rounded-xl border border-app-gray-100 bg-white pb-6 pl-5 pr-4 pt-5">
      <div className="min-w-0 flex-1">
        {badge !== "" && (
          <span className="mb-3 inline-flex rounded bg-app-mint px-2.5 py-[3px] text-body-sm font-medium text-app-gray-800">
            {badge}
          </span>
        )}
        <p className="break-keep text-headline-main font-bold text-app-gray-900">{coupon.title}</p>
        <p className="mt-3 text-title-lg font-medium text-app-gray-900">{coupon.organizationName}</p>
        <p className="mt-1 text-body-md text-app-gray-700">
          {shortDate(coupon.validFrom)} - {shortDate(coupon.validTo)}
        </p>
        {description !== "" && <p className="mt-2 text-body-sm text-app-gray-500">{description}</p>}
      </div>
      <div className="mx-3 my-7 w-px shrink-0 bg-app-gray-100" />
      <UsageGuide />
    </div>
  );
};

/** 앱 MyCouponsPage: 마이 > 쿠폰함. 사용 가능한 쿠폰만 보여 준다. */
const ApiMyCouponsPage = () => {
  const query = useQuery({ queryKey: myKeys.coupons(AVAILABLE), queryFn: () => fetchMyCoupons(AVAILABLE) });

  return (
    <MySubPage title="쿠폰함">
      <AsyncList
        query={query}
        items={query.data ?? []}
        itemKey={(coupon) => coupon.id}
        emptyMessage="사용할 수 있는 쿠폰이 없어요."
        separated={false}
        className="space-y-5 px-5 pt-6"
        renderItem={(coupon) => <CouponCard coupon={coupon} />}
      />
    </MySubPage>
  );
};

export default ApiMyCouponsPage;
