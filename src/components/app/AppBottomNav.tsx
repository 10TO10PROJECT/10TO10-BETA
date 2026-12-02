import { useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

export interface AppBottomNavItem {
  label: string;
  path: string;
  /** 앱 탭바 아이콘(src/assets/app/tabbar/*.png). 단색 PNG 를 마스크로 써서 색을 입힌다. */
  icon: string;
  showBadge?: boolean;
}

interface AppBottomNavProps {
  items: AppBottomNavItem[];
  hasUnread?: boolean;
}

const ACTIVE_COLOR = "#50E3C2";
const INACTIVE_COLOR = "#BABCBE";

/**
 * 앱 CustomBottomNavBar 와 같은 떠 있는 알약형 하단 탭.
 * 높이 72px, 좌우 16px·아래 24px 여백, radius 36px, 반투명 흰 배경 + 블러.
 * 이 내비게이션을 쓰는 화면은 본문 아래에 `pb-28` 이상을 확보해야 한다.
 */
const AppBottomNav = ({ items, hasUnread = false }: AppBottomNavProps) => {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav className="pointer-events-none fixed bottom-0 left-0 right-0 z-[60] px-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
      <div className="pointer-events-auto mx-auto flex h-[72px] max-w-[30rem] items-stretch rounded-[36px] border-[0.5px] border-black/[0.06] bg-white/65 px-1.5 py-2 shadow-[0_4px_12px_rgba(0,0,0,0.08)] backdrop-blur-2xl">
        {items.map((item) => {
          const isActive = location.pathname === item.path;
          const color = isActive ? ACTIVE_COLOR : INACTIVE_COLOR;

          return (
            <button
              key={item.path}
              type="button"
              aria-current={isActive ? "page" : undefined}
              onClick={() => navigate(item.path)}
              className={cn(
                "mx-0.5 flex flex-1 flex-col items-center justify-center rounded-[28px] px-2 py-1.5 transition-colors duration-300",
                isActive ? "bg-black/[0.08]" : "bg-transparent",
              )}
            >
              <span className="relative">
                <span
                  aria-hidden
                  className="block h-5 w-5"
                  style={{
                    backgroundColor: color,
                    WebkitMaskImage: `url(${item.icon})`,
                    maskImage: `url(${item.icon})`,
                    WebkitMaskSize: "contain",
                    maskSize: "contain",
                    WebkitMaskRepeat: "no-repeat",
                    maskRepeat: "no-repeat",
                    WebkitMaskPosition: "center",
                    maskPosition: "center",
                  }}
                />
                {item.showBadge && hasUnread && (
                  <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-app-favorite" />
                )}
              </span>
              <span
                className={cn(
                  "mt-0.5 max-w-full truncate text-caption-ss",
                  isActive ? "font-semibold" : "font-medium",
                )}
                style={{ color }}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default AppBottomNav;
