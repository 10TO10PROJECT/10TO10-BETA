import { useState } from "react";
import { useNavigate } from "react-router-dom";
import BottomNavigation from "@/components/BottomNavigation";
import ResearchFeedPanel from "@/components/app/home/ResearchFeedPanel";
import { ApiRegionSelector, useApiRegion } from "@/lib/api/region";
import ResearchProfileNotice from "@/pages/api/research/ResearchProfileNotice";
import reservationIcon from "@/assets/app/home/reservation.png";
import myClassIcon from "@/assets/app/home/myclass.png";
import timetableIcon from "@/assets/app/home/timetable.png";
import eventIcon from "@/assets/app/home/event.png";
import noticeIcon from "@/assets/app/home/notice.png";

// 앱 홈의 단축 메뉴 5개
const SHORTCUTS: readonly { label: string; icon: string; path: string }[] = [
  { label: "내 예약", icon: reservationIcon, path: "/p/my/reservations" },
  { label: "MY CLASS", icon: myClassIcon, path: "/p/my/classes" },
  { label: "시간표", icon: timetableIcon, path: "/p/timetable" },
  { label: "이벤트", icon: eventIcon, path: "/p/events" },
  { label: "고객센터", icon: noticeIcon, path: "/p/customer-service" },
];

/**
 * 앱 HomePage: 지역 선택 → 단축 메뉴 → 구분선 → 글 목록(입시뉴스·학원소식·설명회).
 * 앱 백엔드 로그인 방식에서 `/p/home` 에 연결된다.
 */
const ApiHomePage = () => {
  const navigate = useNavigate();
  const { region } = useApiRegion();
  // 학년 확인을 저장하면 글 목록을 처음부터 다시 읽게 한다.
  const [feedVersion, setFeedVersion] = useState(0);
  const regionId = region.subRegionId ?? region.regionId;

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <div className="mx-auto min-h-screen max-w-lg bg-white">
        <header className="flex items-center px-5 py-2.5">
          <ApiRegionSelector />
        </header>

        <nav className="flex justify-between px-5 py-4">
          {SHORTCUTS.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => navigate(item.path)}
              className="flex flex-col items-center"
            >
              <span className="block h-14 w-14 rounded-xl bg-app-gray-50 p-2.5">
                <img src={item.icon} alt="" className="h-full w-full object-contain" />
              </span>
              <span className="mt-1 max-w-14 truncate text-center text-caption-ss font-medium text-app-gray-800">
                {item.label}
              </span>
            </button>
          ))}
        </nav>

        <hr className="mb-4 border-app-gray-100" />
        <ResearchFeedPanel key={feedVersion} regionId={regionId === null ? null : String(regionId)} />
        <ResearchProfileNotice onChanged={() => setFeedVersion((version) => version + 1)} />
      </div>
      <BottomNavigation />
    </div>
  );
};

export default ApiHomePage;
