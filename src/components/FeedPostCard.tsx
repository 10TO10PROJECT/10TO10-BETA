import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import ImageViewer from "@/components/ImageViewer";
import AppTag from "@/components/app/AppTag";
import MaskIcon from "@/components/app/community/MaskIcon";
import { PostListTile, PostMetaRow } from "@/components/app/community/PostListTile";
import { useRoutePrefix } from "@/hooks/useRoutePrefix";
import shareIcon from "@/assets/app/community/share.png";

interface FeedPost {
  id: string;
  academy_id: string | null;
  type: 'notice' | 'admission' | 'seminar' | 'event' | 'academy-admission' | 'life-parenting' | 'free-talk';
  title: string;
  body: string | null;
  image_url: string | null;
  like_count: number;
  created_at: string;
  seminar_id?: string | null;
  author_id?: string | null;
  academy?: {
    id: string;
    name: string;
    profile_image: string | null;
  } | null;
  author?: {
    user_name: string | null;
  } | null;
  author_role_label?: string | null;
  is_liked?: boolean;
  comment_count?: number;
}

interface FeedPostCardProps {
  post: FeedPost;
  onLikeToggle: (postId: string, isLiked: boolean) => void;
  onAcademyClick: (academyId: string) => void;
  onCardClick?: () => void;
}

const typeLabels: Record<FeedPost["type"], string> = {
  notice: '학원 소식',
  admission: '입시 정보',
  seminar: '설명회',
  event: '이벤트',
  'academy-admission': '학원·입시정보',
  'life-parenting': '생활·육아',
  'free-talk': '자유수다',
};

const CHIP_CLASS = "px-2 py-[3px] text-caption-ss font-medium";

const formatPostTimestamp = (createdAt: string) => {
  const createdAtDate = new Date(createdAt);
  const diffMs = Date.now() - createdAtDate.getTime();
  const diffMinutes = Math.max(1, Math.floor(diffMs / (1000 * 60)));

  if (diffMinutes < 60) {
    return `${diffMinutes}분 전`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours}시간 전`;
  }

  return format(createdAtDate, "M월 d일 HH:mm", { locale: ko });
};

const FeedPostCard = ({ post, onLikeToggle, onAcademyClick, onCardClick }: FeedPostCardProps) => {
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const typeLabel = typeLabels[post.type] ?? typeLabels.notice;
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerIndex, setViewerIndex] = useState(0);

  const handleSeminarClick = () => {
    if (post.seminar_id) {
      navigate(`${prefix}/seminar/${post.seminar_id}`);
    }
  };

  // Parse image URLs - support both single URL string and JSON array
  const getImageUrls = (): string[] => {
    if (!post.image_url) return [];
    try {
      // Try parsing as JSON array first
      const parsed = JSON.parse(post.image_url);
      return Array.isArray(parsed) ? parsed : [post.image_url];
    } catch {
      // If not JSON, treat as single URL
      return [post.image_url];
    }
  };

  const imageUrls = getImageUrls();

  const handleImageClick = (index: number) => {
    setViewerIndex(index);
    setViewerOpen(true);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: post.title,
          text: `${post.academy?.name || post.author?.user_name || "운영자"}의 새 소식: ${post.title}`,
          url: window.location.href,
        });
      } catch {
        // 사용자가 공유를 취소한 경우 — 처리할 것이 없다.
      }
    }
  };

  // Academy post vs non-academy post(parent/super admin)
  const isAcademyPost = !!post.academy_id && !!post.academy;
  const displayName = isAcademyPost
    ? (post.academy?.name || '학원')
    : (post.author?.user_name || '운영자');
  const authorLabel = isAcademyPost ? '학원' : (post.author_role_label || '운영자');

  const hasSeminarLink = post.type === 'seminar' && !!post.seminar_id;

  return (
    <>
      <PostListTile
        header={
          <div className="flex flex-wrap items-center gap-1">
            <AppTag className={`${CHIP_CLASS} text-app-gray-800`}>{typeLabel}</AppTag>
            <AppTag tone={isAcademyPost ? "mint" : "gray"} className={CHIP_CLASS}>
              {authorLabel}
            </AppTag>
            {hasSeminarLink && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleSeminarClick();
                }}
                className="ml-auto inline-flex h-6 items-center gap-0.5 rounded-full bg-app-mint pl-2.5 pr-1.5 text-body-sm font-semibold text-app-primary-dark"
              >
                신청하기
                <ChevronRight className="h-3 w-3" />
              </button>
            )}
          </div>
        }
        title={post.title}
        preview={post.body}
        previewMaxLines={imageUrls.length > 0 ? 2 : 4}
        meta={
          <PostMetaRow
            texts={[displayName, formatPostTimestamp(post.created_at)]}
            onFirstTextClick={
              isAcademyPost && post.academy
                ? () => onAcademyClick(post.academy!.id)
                : undefined
            }
            likeCount={post.like_count}
            commentCount={post.comment_count || 0}
            isLiked={post.is_liked || false}
            onLikeClick={() => onLikeToggle(post.id, post.is_liked || false)}
            onCommentClick={onCardClick}
            trailing={
              <button
                type="button"
                aria-label="공유"
                onClick={(e) => {
                  e.stopPropagation();
                  handleShare();
                }}
                className="flex h-[18px] items-center"
              >
                <MaskIcon src={shareIcon} size={16} className="bg-app-gray-500" />
              </button>
            }
          />
        }
        thumbnail={
          imageUrls.length > 0 ? (
            <button
              type="button"
              aria-label="이미지 크게 보기"
              onClick={(e) => {
                e.stopPropagation();
                handleImageClick(0);
              }}
              className="relative block h-[92px] w-[92px] overflow-hidden rounded-lg bg-app-gray-100"
            >
              <img src={imageUrls[0]} alt={post.title} className="h-full w-full object-cover" />
              {imageUrls.length > 1 && (
                <span className="absolute bottom-1 right-1 rounded bg-black/50 px-1 text-caption-ss font-medium text-white">
                  +{imageUrls.length - 1}
                </span>
              )}
            </button>
          ) : undefined
        }
        onClick={onCardClick}
      />

      <ImageViewer
        images={imageUrls}
        initialIndex={viewerIndex}
        open={viewerOpen}
        onClose={() => setViewerOpen(false)}
      />
    </>
  );
};

export default FeedPostCard;
