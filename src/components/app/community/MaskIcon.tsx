import { cn } from "@/lib/utils";

interface MaskIconProps {
  src: string;
  /** 한 변 길이(px) */
  size: number;
  /** 색을 정하는 배경 클래스 (예: bg-app-gray-500) */
  className?: string;
}

/** PNG 에셋을 마스크로 써서 원하는 색으로 칠한 아이콘 (앱의 Image.asset(color: ...) 대응). */
const MaskIcon = ({ src, size, className }: MaskIconProps) => (
  <span
    aria-hidden
    className={cn("inline-block shrink-0", className)}
    style={{
      width: size,
      height: size,
      WebkitMaskImage: `url(${src})`,
      maskImage: `url(${src})`,
      WebkitMaskSize: "contain",
      maskSize: "contain",
      WebkitMaskRepeat: "no-repeat",
      maskRepeat: "no-repeat",
      WebkitMaskPosition: "center",
      maskPosition: "center",
    }}
  />
);

export default MaskIcon;
