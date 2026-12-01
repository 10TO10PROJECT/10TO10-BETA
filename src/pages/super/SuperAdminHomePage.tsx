import { useNavigate } from "react-router-dom";
import { Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import Logo from "@/components/Logo";
import AppTag from "@/components/app/AppTag";
import SuperAdminBottomNavigation from "@/components/SuperAdminBottomNavigation";
import textLogo from "@/assets/app/common/textlogo-black.png";

const SuperAdminHomePage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      {/* 학원 홈과 같은 헤더: 로고 + 텍스트 로고, 오른쪽 역할 라벨 */}
      <header className="sticky top-0 z-40 bg-white">
        <div className="mx-auto flex max-w-lg items-center justify-between px-5 pb-5 pt-3">
          <div className="flex items-center gap-2">
            <Logo size="sm" showText={false} />
            <img src={textLogo} alt="10to10" className="h-[22px] w-auto object-contain" />
          </div>
          <AppTag tone="mint">슈퍼관리자</AppTag>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-5">
        {/* 인사말 */}
        <div className="mb-7 flex items-center gap-3.5">
          <span className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full bg-app-mint">
            <Shield className="h-7 w-7 text-app-green2" strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <h2 className="text-headline font-semibold text-app-gray-900">슈퍼관리자님 환영합니다</h2>
            <p className="mt-1 text-body-md text-app-text-sub">
              플랫폼 전체를 관리할 수 있는 권한이 있습니다
            </p>
          </div>
        </div>

        {/* 슈퍼관리자 센터 진입 버튼 */}
        <Button
          size="lg"
          className="w-full gap-2"
          onClick={() => navigate("/super/center")}
        >
          <Shield className="h-5 w-5" />
          슈퍼관리자 센터
        </Button>
      </main>

      <SuperAdminBottomNavigation />
    </div>
  );
};

export default SuperAdminHomePage;
