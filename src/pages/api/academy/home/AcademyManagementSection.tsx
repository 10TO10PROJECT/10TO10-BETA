// 앱 academy_home_page.dart 의 `학원 관리` 메뉴 4칸(_buildManagementSection · _ManagementCard).
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import type { AcademyHomeMenus } from "@/lib/api/academyHome";
import { cn } from "@/lib/utils";
import profileImage from "@/assets/app/academy/home_profile.png";
import seminarImage from "@/assets/app/academy/home_seminar.png";
import reservationImage from "@/assets/app/academy/home_reservation.png";
import chatImage from "@/assets/app/academy/home_chat.png";

const NO_PERMISSION_MESSAGE = "이 메뉴를 사용할 권한이 없어요";

interface ManagementItem {
  /** 서버 menus 의 키. false 면 흐리게 표시하고 누르면 권한 안내를 띄운다. */
  menu: keyof AcademyHomeMenus;
  label: string;
  path: string;
  image: string;
  imageWidth: number;
  imageHeight: number;
}

const MANAGEMENT_ITEMS: readonly ManagementItem[] = [
  { menu: "profile", label: "학원 프로필", path: "/admin/profile", image: profileImage, imageWidth: 65, imageHeight: 65 },
  { menu: "seminar", label: "설명회", path: "/admin/seminars", image: seminarImage, imageWidth: 90, imageHeight: 72 },
  {
    menu: "consultation",
    label: "상담 예약",
    path: "/admin/reservations",
    image: reservationImage,
    imageWidth: 94,
    imageHeight: 94,
  },
  { menu: "chat", label: "학원 채팅", path: "/admin/chat-management", image: chatImage, imageWidth: 94, imageHeight: 94 },
];

interface ManagementCardProps {
  item: ManagementItem;
  enabled: boolean;
  onTap: () => void;
}

const ManagementCard = ({ item, enabled, onTap }: ManagementCardProps) => (
  <button type="button" onClick={onTap} className={cn("flex flex-col items-stretch", !enabled && "opacity-40")}>
    <span className="flex aspect-square w-full items-center justify-center rounded-[20px] bg-app-gray-50">
      <img
        src={item.image}
        alt=""
        className="object-contain"
        style={{ width: item.imageWidth, height: item.imageHeight }}
      />
    </span>
    <span className="mt-2.5 text-center text-body-md font-medium text-app-gray-900">{item.label}</span>
  </button>
);

/** `학원 관리` 제목 + 2×2 메뉴 카드(가로 간격 37 · 세로 간격 20) */
export const AcademyManagementSection = ({ menus }: { menus: AcademyHomeMenus }) => {
  const navigate = useNavigate();

  return (
    <section>
      <h2 className="text-title-md font-semibold text-app-gray-900">학원 관리</h2>
      <div className="mt-4 grid grid-cols-2 gap-x-[37px] gap-y-5">
        {MANAGEMENT_ITEMS.map((item) => {
          const enabled = menus[item.menu];
          return (
            <ManagementCard
              key={item.menu}
              item={item}
              enabled={enabled}
              onTap={() => (enabled ? navigate(item.path) : toast(NO_PERMISSION_MESSAGE))}
            />
          );
        })}
      </div>
    </section>
  );
};
