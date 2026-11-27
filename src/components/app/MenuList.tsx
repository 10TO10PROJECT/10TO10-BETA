import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MenuListItem {
  /** 22px 아이콘. 앱 에셋(src/assets/app/**) 이미지 경로 또는 임의 노드 */
  icon: string | ReactNode;
  label: string;
  onClick?: () => void;
  /** 로그아웃 행: 화살표가 없고 누르면 붉게 표시된다. */
  isLogout?: boolean;
  /** 화살표 왼쪽에 붙는 보조 내용(건수 등) */
  trailing?: ReactNode;
}

interface MenuSectionProps {
  title: string;
  items: MenuListItem[];
}

const MenuTile = ({ item }: { item: MenuListItem }) => (
  <div className="px-4">
    <button
      type="button"
      onClick={item.onClick}
      className={cn(
        "flex w-full items-center px-1 py-2.5 text-left",
        item.isLogout
          ? "text-app-text active:bg-app-error-bg active:text-app-error"
          : "text-app-text active:bg-app-gray-50",
      )}
    >
      <span className="flex h-[22px] w-[22px] items-center justify-center text-app-gray-600">
        {typeof item.icon === "string" ? (
          <img src={item.icon} alt="" className="h-[22px] w-[22px] object-contain" />
        ) : (
          item.icon
        )}
      </span>
      <span className="ml-3.5 flex-1 truncate text-title-md font-medium">{item.label}</span>
      {item.trailing}
      {!item.isLogout && <ChevronRight className="h-6 w-6 text-app-gray-500" strokeWidth={1.75} />}
    </button>
  </div>
);

/** 앱 MenuSection: 회색 소제목(14px) + 메뉴 행 목록. 마이 화면에서 쓴다. */
const MenuSection = ({ title, items }: MenuSectionProps) => (
  <section>
    <h2 className="px-5 pb-1 pt-5 text-body-md text-app-gray-700">{title}</h2>
    {items.map((item) => (
      <MenuTile key={item.label} item={item} />
    ))}
  </section>
);

export { MenuSection, MenuTile };
