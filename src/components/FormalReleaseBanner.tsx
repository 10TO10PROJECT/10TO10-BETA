import { Link, useLocation } from "react-router-dom";
import { Megaphone, CalendarCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * 정식 출시 전 안내 가림 배너.
 * 로그인 후 설명회 관련이 아닌 경로에서만 표시되며, 화면을 덮고 안내 문구를 보여줍니다.
 */
const FormalReleaseBanner = () => {
  const location = useLocation();
  const pathname = location.pathname;

  // 역할별 홈 경로 (설명회 목록이 있는 곳으로 이동)
  const getHomePath = () => {
    if (pathname.startsWith("/s/")) return "/s/home";
    if (pathname.startsWith("/admin")) return "/admin/home";
    if (pathname.startsWith("/super")) return "/super/home";
    if (pathname.startsWith("/academy")) return "/academy/dashboard";
    return "/p/home";
  };

  return (
    <div
      className="fixed inset-0 z-[9999] bg-app-shell"
      aria-modal="true"
      role="dialog"
      aria-label="정식 출시 안내"
    >
      <div className="mx-auto flex h-full max-w-lg flex-col bg-white px-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <Megaphone className="h-12 w-12 text-app-green2" strokeWidth={1.75} />
          <h2 className="mt-4 text-title-lg font-semibold text-app-gray-900">정식 출시 준비 중입니다</h2>
          <p className="mt-2 text-body-md text-app-gray-600">
            현재 <strong className="font-semibold text-app-gray-800">커뮤니티를 제외한 기능들만</strong> 이용 가능합니다.
            <br />
            커뮤니티 기능은 정식 출시 후 이용해 주세요.
          </p>
        </div>
        <Button asChild size="lg" className="w-full gap-2 font-medium">
          <Link to={getHomePath()}>
            <CalendarCheck className="h-4 w-4" />
            홈으로 돌아가기
          </Link>
        </Button>
      </div>
    </div>
  );
};

export default FormalReleaseBanner;