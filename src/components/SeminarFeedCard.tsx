import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Clock, MapPin, Heart, Share2, ChevronRight, Image as ImageIcon } from "lucide-react";
import AppTag from "@/components/app/AppTag";
import { useState } from "react";
import { toast } from "sonner";
import { useRoutePrefix } from "@/hooks/useRoutePrefix";

interface SeminarFeedCardProps {
  id: string;
  title: string;
  date: string;
  location: string | null;
  imageUrl: string | null;
  subject: string | null;
  targetGrade: string | null;
  status: "recruiting" | "closed";
  academy?: {
    name: string;
    profile_image?: string | null;
  } | null;
}

const SeminarFeedCard = ({
  id,
  title,
  date,
  location,
  imageUrl,
  subject,
  targetGrade,
  status,
  academy,
}: SeminarFeedCardProps) => {
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const [isLiked, setIsLiked] = useState(false);

  // Calculate D-Day
  const getDDay = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const seminarDate = new Date(date);
    seminarDate.setHours(0, 0, 0, 0);
    const diffTime = seminarDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return "D-Day";
    if (diffDays > 0 && diffDays <= 7) return `D-${diffDays}`;
    return null;
  };

  const formatDate = (dateString: string) => {
    const dateObj = new Date(dateString);
    return dateObj.toLocaleDateString("ko-KR", {
      month: "long",
      day: "numeric",
    });
  };

  const formatTime = (dateString: string) => {
    const dateObj = new Date(dateString);
    return dateObj.toLocaleTimeString("ko-KR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const dDay = getDDay();
  const isUrgent = dDay && dDay !== "D-Day" && parseInt(dDay.replace("D-", "")) <= 3;

  const handleLike = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsLiked(!isLiked);
    toast.success(isLiked ? "찜 목록에서 삭제되었습니다" : "찜 목록에 추가되었습니다");
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      if (navigator.share) {
        await navigator.share({
          title: title,
          text: `${academy?.name || "학원"} - ${title}`,
          url: window.location.origin + `/seminar/${id}`,
        });
      } else {
        await navigator.clipboard.writeText(window.location.origin + `/seminar/${id}`);
        toast.success("링크가 복사되었습니다");
      }
    } catch (error) {
      console.error("Share failed:", error);
    }
  };

  const handleDetail = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigate(`${prefix}/seminar/${id}`);
  };

  // Generate tags
  const tags: string[] = [];
  if (targetGrade) tags.push(`#${targetGrade}`);
  if (subject) tags.push(`#${subject}`);

  // Parse image URL - could be JSON array or single URL
  const getFirstImageUrl = (): string | null => {
    if (!imageUrl) return null;
    
    // First, check if it's already a valid URL (not JSON)
    if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
      return imageUrl;
    }
    
    try {
      const parsed = JSON.parse(imageUrl);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed[0];
      }
      // If parsed but not array, return original
      return typeof parsed === 'string' ? parsed : imageUrl;
    } catch {
      // Not JSON, return as-is
      return imageUrl;
    }
  };

  const firstImageUrl = getFirstImageUrl();

  const statusLabel = status === "recruiting" ? (isUrgent ? "마감임박" : "모집중") : "마감";

  // 앱 탐색 화면의 _SeminarListTile 과 같은 행: 72×96 포스터 + 태그·제목·일시·학원명
  return (
    <article
      className="cursor-pointer bg-white px-5 py-4"
      onClick={() => navigate(`${prefix}/seminar/${id}`)}
    >
      <div className="flex items-center">
        <div className="flex h-24 w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-app-gray-100">
          {firstImageUrl ? (
            <img src={firstImageUrl} alt={title} className="h-full w-full object-cover" />
          ) : (
            <ImageIcon className="h-7 w-7 text-app-gray-400" />
          )}
        </div>

        <div className="ml-3 min-w-0 flex-1">
          <div className="flex flex-wrap gap-1">
            {dDay && (
              <span
                className={`rounded px-2 py-0.5 text-body-sm font-medium text-white ${
                  dDay === "D-Day" || isUrgent ? "bg-app-error-strong" : "bg-app-blue"
                }`}
              >
                {dDay}
              </span>
            )}
            <span className="rounded bg-app-blue-bg px-2 py-0.5 text-body-sm font-medium text-app-gray-800">
              {statusLabel}
            </span>
          </div>

          <h3 className="mt-1.5 line-clamp-2 text-title-md font-medium text-app-gray-900">
            {title}
          </h3>

          <div className="mt-1 flex items-center text-body-sm text-app-gray-700">
            <Clock className="h-3.5 w-3.5 shrink-0 text-app-gray-500" />
            <span className="ml-1 truncate">
              {formatDate(date)} {formatTime(date)}
            </span>
          </div>

          {location && (
            <div className="mt-1 flex items-center text-body-sm text-app-gray-700">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-app-gray-500" />
              <span className="ml-1 truncate">{location}</span>
            </div>
          )}

          {academy && (
            <p className="mt-1 truncate text-body-sm text-app-gray-700">{academy.name}</p>
          )}
        </div>
      </div>

      {/* Tags */}
      {tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {tags.map((tag, idx) => (
            <AppTag key={idx}>{tag}</AppTag>
          ))}
        </div>
      )}

      {/* Action Buttons */}
      <div className="mt-3 flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          className={`gap-1.5 px-2 ${isLiked ? "text-app-favorite" : "text-app-gray-600"}`}
          onClick={handleLike}
        >
          <Heart className={`w-4 h-4 ${isLiked ? "fill-current" : ""}`} />
          <span className="text-body-sm">찜</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 px-2 text-app-gray-600"
          onClick={handleShare}
        >
          <Share2 className="w-4 h-4" />
          <span className="text-body-sm">공유</span>
        </Button>
        <Button
          variant="default"
          size="sm"
          className="ml-auto gap-1"
          onClick={handleDetail}
        >
          상세보기
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </article>
  );
};

export default SeminarFeedCard;
