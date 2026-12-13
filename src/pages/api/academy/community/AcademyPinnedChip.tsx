// 앱 community/widgets/academy_pinned_chip.dart
import { Pin } from "lucide-react";

/** 고정된 게시글에 붙는 민트색 핀 아이콘 + `고정` 칩 */
const AcademyPinnedChip = () => (
  <span className="inline-flex items-center gap-[3px] rounded bg-app-mint px-2 py-[3px] text-caption-ss font-medium text-app-primary-dark">
    <Pin size={12} aria-hidden />
    고정
  </span>
);

export default AcademyPinnedChip;
