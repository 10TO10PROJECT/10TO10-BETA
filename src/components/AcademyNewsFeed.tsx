import { useNavigate } from "react-router-dom";
import AppTag from "@/components/app/AppTag";
import { format } from "date-fns";

interface Post {
  id: string;
  title: string;
  category: string;
  created_at: string;
  image_url: string | null;
  academy: {
    id: string;
    name: string;
    profile_image: string | null;
  };
}

interface AcademyNewsFeedProps {
  posts: Post[];
  loading: boolean;
  onPostClick: (post: Post) => void;
}

type CategoryTone = "gray" | "mint" | "purple";

const categoryConfig: Record<string, { label: string; tone: CategoryTone }> = {
  notice: { label: "공지", tone: "mint" },
  news: { label: "소식", tone: "gray" },
  event: { label: "이벤트", tone: "purple" },
};

const SECTION_HEADER_CLASS = "flex items-center justify-between px-5 pb-1 pt-7";
const SECTION_TITLE_CLASS = "py-2 text-title-lg font-semibold text-app-gray-900";
const CARD_CLASS = "flex h-[123px] w-[220px] shrink-0 flex-col rounded-xl border border-app-gray-100 bg-white p-3 text-left";

const AcademyNewsFeed = ({ posts, loading, onPostClick }: AcademyNewsFeedProps) => {
  const navigate = useNavigate();

  if (loading) {
    return (
      <section>
        <div className={SECTION_HEADER_CLASS}>
          <h2 className={SECTION_TITLE_CLASS}>학원 소식</h2>
        </div>
        <div className="flex gap-3 overflow-x-auto px-5 scrollbar-hide">
          {[1, 2, 3].map((i) => (
            <div key={i} className={`${CARD_CLASS} animate-pulse`}>
              <div className="h-4 w-24 rounded bg-app-gray-100" />
              <div className="mt-2 h-5 w-full rounded bg-app-gray-100" />
              <div className="mt-2 h-4 w-12 rounded bg-app-gray-100" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section>
      <div className={SECTION_HEADER_CLASS}>
        <h2 className={SECTION_TITLE_CLASS}>학원 소식</h2>
      </div>

      {posts.length === 0 && (
        <div className="flex h-[123px] items-center justify-center">
          <p className="text-body-md text-app-gray-400">학원 소식이 없어요</p>
        </div>
      )}

      <div className="flex gap-3 overflow-x-auto px-5 scrollbar-hide">
        {posts.map((post) => {
          const config = categoryConfig[post.category] || categoryConfig.news;
          
          return (
            <button
              key={post.id}
              type="button"
              onClick={() => onPostClick(post)}
              className={CARD_CLASS}
            >
              <div className="flex w-full items-center">
                <div className="flex h-4 w-4 shrink-0 items-center justify-center overflow-hidden rounded-full bg-app-mint">
                  {post.academy.profile_image ? (
                    <img 
                      src={post.academy.profile_image} 
                      alt={post.academy.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-[6px] font-semibold leading-none text-app-gray-900">
                      {post.academy.name.charAt(0)}
                    </span>
                  )}
                </div>
                <span className="ml-1 min-w-0 flex-1 truncate text-body-sm font-medium text-app-gray-700">
                  {post.academy.name}
                </span>
              </div>

              <h3 className="mt-2 w-full truncate text-title-md font-medium text-app-text">
                {post.title}
              </h3>

              {/* 앱의 본문 한 줄 자리에 WEB 전용 분류 태그를 둔다 */}
              <div className="mt-1 flex-1">
                <AppTag tone={config.tone}>{config.label}</AppTag>
              </div>

              <p className="mt-1 text-caption-ss font-medium text-app-gray-500">
                {format(new Date(post.created_at), "yyyy. MM. dd. HH:mm")}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export default AcademyNewsFeed;
