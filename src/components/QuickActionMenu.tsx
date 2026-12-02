import { useNavigate } from "react-router-dom";
import reservationIcon from "@/assets/app/home/reservation.png";
import noticeIcon from "@/assets/app/home/notice.png";
import timetableIcon from "@/assets/app/home/timetable.png";
import eventIcon from "@/assets/app/home/event.png";

interface QuickActionMenuProps {
  isStudent?: boolean;
}

/** 앱 홈의 단축 메뉴: 61px 회색 타일(radius 12) + 10px 라벨. */
const QuickActionMenu = ({ isStudent = false }: QuickActionMenuProps) => {
  const navigate = useNavigate();

  const prefix = isStudent ? "/s" : "/p";

  const actions = [
    { name: "내 예약", icon: reservationIcon, path: `${prefix}/my/reservations` },
    { name: "공지사항", icon: noticeIcon, path: `${prefix}/announcements` },
    { name: "시간표", icon: timetableIcon, path: `${prefix}/timetable` },
    { name: "이벤트", icon: eventIcon, path: `${prefix}/events` },
  ];

  return (
    <div className="flex justify-between px-5 py-4">
      {actions.map((action) => (
        <button
          key={action.name}
          type="button"
          onClick={() => navigate(action.path)}
          className="flex flex-col items-center"
        >
          <div className="h-[61px] w-[61px] rounded-xl bg-app-gray-50 p-2.5">
            <img src={action.icon} alt="" className="h-full w-full object-contain" />
          </div>
          <span className="mt-1 max-w-[61px] truncate text-center text-caption-ss font-medium text-app-gray-800">
            {action.name}
          </span>
        </button>
      ))}
    </div>
  );
};

export default QuickActionMenu;
