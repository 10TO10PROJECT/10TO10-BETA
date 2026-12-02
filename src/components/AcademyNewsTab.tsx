import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useRoutePrefix } from "@/hooks/useRoutePrefix";
import { Skeleton } from "@/components/ui/skeleton";
import AppTag from "@/components/app/AppTag";
import { formatDistanceToNow } from "date-fns";
import { ko } from "date-fns/locale";
import { Heart, ChevronRight, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { fetchCommentCounts } from "@/lib/postComments";

interface FeedPost {
  id: string;
  academy_id: string;
  type: 'notice' | 'seminar' | 'event';
  title: string;
  body: string | null;
  image_url: string | null;
  like_count: number;
  created_at: string;
  seminar_id?: string | null;
  academy: {
    id: string;
    name: string;
    profile_image: string | null;
  };
  is_liked?: boolean;
  comment_count?: number;
}

interface AcademyNewsTabProps {
  academyId: string;
  academyName: string;
  academyProfileImage: string | null;
}

const typeConfig = {
  notice: { label: '소식', tone: 'gray' },
  seminar: { label: '설명회', tone: 'upcoming' },
  event: { label: '이벤트', tone: 'purple' },
} as const;

const AcademyNewsTab = ({ academyId, academyName, academyProfileImage }: AcademyNewsTabProps) => {
  const navigate = useNavigate();
  const prefix = useRoutePrefix();
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUserId(session.user.id);
      }
    };
    init();
  }, []);

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        const { data, error } = await supabase
          .from("feed_posts")
          .select("id, academy_id, type, title, body, image_url, like_count, created_at, seminar_id")
          .eq("academy_id", academyId)
          .order("created_at", { ascending: false })
          .limit(20);

        if (error) throw error;
        
        // Add academy info and check likes
        let postsWithAcademy = (data || []).map(post => ({
          ...post,
          academy: {
            id: academyId,
            name: academyName,
            profile_image: academyProfileImage,
          },
          is_liked: false,
        })) as FeedPost[];

        // Check likes
        if (userId && postsWithAcademy.length > 0) {
          const postIds = postsWithAcademy.map(p => p.id);
          const { data: likes } = await supabase
            .from("post_likes")
            .select("post_id")
            .eq("user_id", userId)
            .in("post_id", postIds);

          const likedPostIds = new Set(likes?.map(l => l.post_id) || []);
          postsWithAcademy = postsWithAcademy.map(post => ({
            ...post,
            is_liked: likedPostIds.has(post.id)
          }));
        }

        if (postsWithAcademy.length > 0) {
          const commentCounts = await fetchCommentCounts(postsWithAcademy.map((post) => post.id));
          postsWithAcademy = postsWithAcademy.map((post) => ({
            ...post,
            comment_count: commentCounts[post.id] || 0,
          }));
        }

        setPosts(postsWithAcademy);
      } catch (error) {
        console.error("Error fetching academy posts:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPosts();
  }, [academyId, academyName, academyProfileImage, userId]);

  const getImageUrls = (imageUrl: string | null): string[] => {
    if (!imageUrl) return [];
    try {
      const parsed = JSON.parse(imageUrl);
      return Array.isArray(parsed) ? parsed : [imageUrl];
    } catch {
      return [imageUrl];
    }
  };

  const handleSeminarClick = (seminarId: string) => {
    navigate(`${prefix}/seminar/${seminarId}`);
  };

  const handleLikeToggle = async (postId: string, isLiked: boolean) => {
    if (!userId) return;

    try {
      if (isLiked) {
        await supabase
          .from("post_likes")
          .delete()
          .eq("user_id", userId)
          .eq("post_id", postId);
      } else {
        await supabase
          .from("post_likes")
          .insert({ user_id: userId, post_id: postId });
      }

      setPosts(prev => prev.map(post => {
        if (post.id === postId) {
          return {
            ...post,
            is_liked: !isLiked,
            like_count: post.like_count + (isLiked ? -1 : 1)
          };
        }
        return post;
      }));

    } catch (error) {
      console.error("Error toggling like:", error);
    }
  };

  if (loading) {
    return (
      <div className="divide-y divide-app-gray-100">
        {[1, 2, 3].map(i => (
          <div key={i} className="px-5 py-4">
            <Skeleton className="h-5 w-3/4 mb-2" />
            <Skeleton className="h-4 w-full mb-1" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ))}
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <p className="px-5 py-16 text-center text-body-md text-app-text-sub">등록된 소식이 없습니다.</p>
    );
  }

  return (
    <>
      <div className="divide-y divide-app-gray-100 pb-4">
        {posts.map((post) => {
          const config = typeConfig[post.type];
          const imageUrls = getImageUrls(post.image_url);

          return (
            <div
              key={post.id} 
              className="cursor-pointer px-5 py-4 active:bg-app-gray-50"
              onClick={() => navigate(`${prefix}/community/post/${post.id}`, { state: { post } })}
            >
              <AppTag tone={config.tone} className="py-[3px] text-[10px] leading-[14px]">
                {config.label}
              </AppTag>

              <h4 className="mt-2 line-clamp-2 text-title-md font-semibold text-app-gray-900">
                {post.title}
              </h4>

              {post.body && (
                <p className="mt-1.5 line-clamp-2 text-body-md text-app-gray-600">
                  {post.body}
                </p>
              )}

              {/* 첨부 이미지 미리보기 */}
              {imageUrls.length > 0 && (
                <img
                  src={imageUrls[0]}
                  alt={post.title}
                  className="mt-3 h-32 w-full rounded-lg object-cover"
                />
              )}

              {/* 메타 줄: 학원명 | 시간 · 좋아요 · 댓글 */}
              <div className="mt-2.5 flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2 text-body-sm text-app-gray-500">
                  <span className="truncate">
                    {post.academy.name}
                    {"  |  "}
                    {formatDistanceToNow(new Date(post.created_at), { addSuffix: true, locale: ko })}
                  </span>
                  <span className="flex shrink-0 items-center gap-0.5">
                    <Heart className={cn("h-3.5 w-3.5", post.is_liked && "fill-app-favorite text-app-favorite")} />
                    {post.like_count}
                  </span>
                  <span className="flex shrink-0 items-center gap-0.5">
                    <MessageCircle className="h-3.5 w-3.5" />
                    {post.comment_count || 0}
                  </span>
                </div>

                {/* 설명회 글이면 설명회 상세로 바로 이동 */}
                {post.type === 'seminar' && post.seminar_id && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSeminarClick(post.seminar_id!);
                    }}
                    className="inline-flex h-7 shrink-0 items-center gap-0.5 rounded-lg border border-app-gray-800 pl-3 pr-2 text-body-sm font-medium text-app-gray-800"
                  >
                    설명회 신청하기
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
};

export default AcademyNewsTab;
