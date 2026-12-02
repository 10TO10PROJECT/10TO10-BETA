import { useNavigate } from "react-router-dom";
import { format, differenceInDays } from "date-fns";
import { ko } from "date-fns/locale";
import { useRoutePrefix } from "@/hooks/useRoutePrefix";

interface Seminar {
  id: string;
  title: string;
  date: string;
  image_url: string | null;
  academy_id?: string | null;
  academy?: {
    name: string;
  } | null;
  author?: {
    user_name: string | null;
  } | null;
}

const SECTION_HEADER_CLASS = "flex items-center justify-between px-5 pb-1 pt-7";
const SECTION_TITLE_CLASS = "text-title-lg font-semibold text-app-gray-900";
const SEE_ALL_CLASS = "py-2 pl-3 text-body-sm text-app-gray-500";

interface SeminarCarouselProps {
  seminars: Seminar[];
  loading: boolean;
}

const SeminarCarousel = ({ seminars, loading }: SeminarCarouselProps) => {
  const navigate = useNavigate();
  const prefix = useRoutePrefix();

  const getDDay = (dateStr: string) => {
    const targetDate = new Date(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    targetDate.setHours(0, 0, 0, 0);
    const diff = differenceInDays(targetDate, today);
    if (diff === 0) return "D-Day";
    if (diff > 0) return `D-${diff}`;
    return "종료";
  };

  if (loading) {
    return (
      <section>
        <div className={SECTION_HEADER_CLASS}>
          <h3 className={SECTION_TITLE_CLASS}>지금 신청 가능한 설명회</h3>
          <span className={SEE_ALL_CLASS}>전체보기</span>
        </div>
        <div className="flex gap-3 overflow-x-auto px-5 scrollbar-hide">
          {[1, 2, 3].map((i) => (
            <div key={i} className="w-[220px] shrink-0 animate-pulse">
              <div className="h-36 rounded-xl bg-app-gray-100" />
              <div className="mt-2.5 h-3 w-20 rounded bg-app-gray-100" />
              <div className="mt-2 h-4 w-full rounded bg-app-gray-100" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section>
      <div className={SECTION_HEADER_CLASS}>
        <h3 className={SECTION_TITLE_CLASS}>지금 신청 가능한 설명회</h3>
        <button 
          type="button"
          onClick={() => navigate(`${prefix}/explore?tab=seminars`)}
          className={SEE_ALL_CLASS}
        >
          전체보기
        </button>
      </div>
      {seminars.length === 0 && (
        <div className="flex h-[209px] items-center justify-center">
          <p className="text-body-md text-app-gray-400">신청 가능한 설명회가 없어요</p>
        </div>
      )}
      <div className="flex gap-3 overflow-x-auto px-5 scrollbar-hide">
        {seminars.map((seminar) => {
          const dDay = getDDay(seminar.date);

          // Parse image URL - could be JSON array or single URL
          const getFirstImageUrl = (): string | null => {
            if (!seminar.image_url) return null;
            
            // First, check if it's already a valid URL (not JSON)
            if (seminar.image_url.startsWith('http://') || seminar.image_url.startsWith('https://')) {
              return seminar.image_url;
            }
            
            try {
              const parsed = JSON.parse(seminar.image_url);
              if (Array.isArray(parsed) && parsed.length > 0) {
                return parsed[0];
              }
              return typeof parsed === 'string' ? parsed : seminar.image_url;
            } catch {
              return seminar.image_url;
            }
          };

          const thumbnailUrl = getFirstImageUrl();
          const organizerName =
            seminar.academy_id && seminar.academy
              ? seminar.academy.name
              : (seminar.author?.user_name || "운영자");

          return (
            <button
              key={seminar.id}
              type="button"
              className="w-[220px] shrink-0 text-left"
              onClick={() => navigate(`${prefix}/seminar/${seminar.id}`)}
            >
              {/* Thumbnail */}
              <div className="relative h-36 w-[220px] overflow-hidden rounded-xl bg-gradient-to-br from-[#69D5FF] to-app-blue">
                {thumbnailUrl && (
                  <img
                    src={thumbnailUrl}
                    alt={seminar.title}
                    className="h-full w-full object-cover"
                  />
                )}
                {/* D-Day Badge */}
                <span className="absolute left-2.5 top-2.5 rounded-[20px] bg-app-favorite px-2.5 py-1 text-body-sm font-semibold text-white">
                  {dDay}
                </span>
              </div>

              {/* Content */}
              <div className="mt-2.5 flex items-center">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-app-mint text-[8px] font-semibold leading-none text-app-gray-800">
                  {organizerName.charAt(0)}
                </span>
                <span className="ml-1 min-w-0 flex-1 truncate text-body-sm font-medium text-app-gray-700">
                  {organizerName}
                </span>
              </div>
              <h4 className="mt-1 line-clamp-2 text-title-md font-medium text-app-gray-900">
                {seminar.title}
              </h4>
              <p className="mt-1 text-body-sm text-app-gray-500">
                {format(new Date(seminar.date), "M/d(EEE) a h시", { locale: ko })}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export default SeminarCarousel;
