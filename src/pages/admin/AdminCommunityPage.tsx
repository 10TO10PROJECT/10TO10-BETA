import { useState, useEffect, useCallback } from "react";
import Logo from "@/components/Logo";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useRegion } from "@/contexts/RegionContext";
import { useToast } from "@/hooks/use-toast";
import AdminBottomNavigation from "@/components/AdminBottomNavigation";
import FeedPostCard from "@/components/FeedPostCard";
import CreatePostDialog from "@/components/CreatePostDialog";
import UnderlineTabs from "@/components/app/UnderlineTabs";
import FilterChip from "@/components/app/FilterChip";
import EmptyState from "@/components/app/EmptyState";
import { fetchCommentCounts } from "@/lib/postComments";
import { Button } from "@/components/ui/button";
import { 
  Loader2,
  Plus,
  PartyPopper, 
  Calendar, 
  GraduationCap,
  Megaphone,
  Bell,
  MessageCircle,
} from "lucide-react";

interface FeedPost {
  id: string;
  academy_id: string | null;
  type: 'notice' | 'admission' | 'seminar' | 'event' | 'academy-admission' | 'life-parenting' | 'free-talk';
  title: string;
  body: string | null;
  image_url: string | null;
  target_regions: string[];
  like_count: number;
  created_at: string;
  seminar_id?: string | null;
  academy: {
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

const academyFilterOptions = [
  { id: 'all', label: '전체', icon: null },
  { id: 'notice', label: '학원 소식', icon: Megaphone },
  { id: 'admission', label: '입시 정보', icon: GraduationCap },
  { id: 'seminar', label: '설명회', icon: Calendar },
  { id: 'event', label: '이벤트', icon: PartyPopper },
];

const parentFilterOptions = [
  { id: 'all', label: '전체', icon: null },
  { id: 'academy-admission', label: '학원·입시정보', icon: GraduationCap },
  { id: 'life-parenting', label: '생활·육아', icon: Bell },
  { id: 'free-talk', label: '자유수다', icon: MessageCircle },
];

const communityTabs = [
  { value: 'academy', label: '학원' },
  { value: 'parent', label: '학부모' },
] as const;

const AdminCommunityPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { selectedRegion } = useRegion();
  
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCommunityTab, setActiveCommunityTab] = useState<'academy' | 'parent'>('academy');
  const [activeFilter, setActiveFilter] = useState('all');
  const [userId, setUserId] = useState<string | null>(null);
  const [academyId, setAcademyId] = useState<string | null>(null);
  const [canManagePosts, setCanManagePosts] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  useEffect(() => {
    const init = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        setUserId(session.user.id);

        // Prefer academy_members 기반으로 academyId/권한을 결정 (원장 외 멤버도 지원)
        const { data: member } = await supabase
          .from("academy_members")
          .select("academy_id, role, status, permissions")
          .eq("user_id", session.user.id)
          .eq("status", "approved")
          .limit(1)
          .maybeSingle();

        if (member?.academy_id) {
          setAcademyId(member.academy_id);
          const perms = (member as any).permissions as any;
          const can = member.role === "owner" || perms?.manage_posts === true;
          setCanManagePosts(can);
          return;
        }

        // Fallback: legacy owner_id 기반
        const { data: academy } = await supabase
          .from("academies")
          .select("id")
          .eq("owner_id", session.user.id)
          .maybeSingle();

        if (academy) {
          setAcademyId(academy.id);
          setCanManagePosts(true);
        }
      }
    };
    init();
  }, []);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    try {
      let filteredPosts: FeedPost[] = [];

      if (activeCommunityTab === 'parent') {
        let parentQuery = supabase
          .from("feed_posts")
          .select("*")
          .is("academy_id", null)
          .in("type", ["academy-admission", "life-parenting", "free-talk"])
          .order("created_at", { ascending: false })
          .limit(100);

        if (activeFilter !== 'all') {
          parentQuery = parentQuery.eq("type", activeFilter);
        }

        const { data: parentPosts, error: parentError } = await parentQuery;
        if (parentError) throw parentError;

        const authorIds = [...new Set((parentPosts || []).filter((p) => p.author_id).map((p: any) => p.author_id))] as string[];
        const authorsMap: Record<string, { user_name: string | null }> = {};

        if (authorIds.length > 0) {
          const { data: profiles } = await supabase
            .from("profiles")
            .select("id, user_name")
            .in("id", authorIds);

          (profiles || []).forEach((p) => {
            authorsMap[p.id] = { user_name: p.user_name };
          });
        }

        // 관리자 화면에서는 user_roles RLS로 인해 role 기반 필터가 비어버릴 수 있어,
        // 학부모 탭은 academy_id=null 글을 그대로 노출한다. (표시 라벨은 "학부모"로 고정)
        filteredPosts = (parentPosts || []).map((post: any) => ({
          ...(post as FeedPost),
          academy: null,
          author: { user_name: post.author_id ? authorsMap[post.author_id]?.user_name || "학부모" : "학부모" },
          author_role_label: "학부모",
        }));
      } else {
        let academyQuery = supabase
          .from("feed_posts")
          .select(`
            *,
            academy:academies!inner(id, name, profile_image)
          `)
          .not("academy_id", "is", null)
          .order("created_at", { ascending: false })
          .limit(50);

        if (activeFilter !== 'all') {
          academyQuery = academyQuery.eq("type", activeFilter);
        }

        const { data, error } = await academyQuery;
        if (error) throw error;
        filteredPosts = (data || []) as unknown as FeedPost[];
      }

      // Check which posts the user has liked
      if (userId && filteredPosts.length > 0) {
        const postIds = filteredPosts.map(p => p.id);
        const { data: likes } = await supabase
          .from("post_likes")
          .select("post_id")
          .eq("user_id", userId)
          .in("post_id", postIds);

        const likedPostIds = new Set(likes?.map(l => l.post_id) || []);
        filteredPosts = filteredPosts.map(post => ({
          ...post,
          is_liked: likedPostIds.has(post.id)
        }));
      }

      if (filteredPosts.length > 0) {
        const commentCounts = await fetchCommentCounts(filteredPosts.map((post) => post.id));
        filteredPosts = filteredPosts.map((post) => ({
          ...post,
          comment_count: commentCounts[post.id] || 0,
        }));
      }

      setPosts(filteredPosts);
    } catch (error) {
      console.error("Error fetching posts:", error);
      toast({ title: "오류", description: "소식을 불러오지 못했습니다", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  }, [activeCommunityTab, activeFilter, selectedRegion, userId, toast]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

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

  const handlePostCreated = () => {
    setIsCreateDialogOpen(false);
    fetchPosts();
    toast({ title: "등록 완료", description: "소식이 등록되었습니다" });
  };

  const currentFilterOptions = activeCommunityTab === 'academy' ? academyFilterOptions : parentFilterOptions;

  const canWrite = activeCommunityTab === 'academy' && !!academyId && canManagePosts;

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      {/* 제목 줄 + 학원/학부모 탭 + 카테고리 칩 */}
      <div className="sticky top-0 z-40">
        <div className="mx-auto max-w-lg bg-white">
          <header className="flex items-center justify-between px-5 py-2.5">
            <h1 className="text-headline font-semibold text-app-text">커뮤니티</h1>
            <Logo size="sm" showText={false} />
          </header>

          <UnderlineTabs
            tabs={communityTabs}
            value={activeCommunityTab}
            onChange={(tab) => {
              setActiveCommunityTab(tab);
              setActiveFilter("all");
            }}
          />

          <div className="flex items-center gap-1.5 overflow-x-auto border-b border-app-gray-100 px-5 pb-2 pt-3 scrollbar-hide">
            {currentFilterOptions.map((option) => (
              <FilterChip
                key={option.id}
                selected={activeFilter === option.id}
                onClick={() => setActiveFilter(option.id)}
              >
                {option.label}
              </FilterChip>
            ))}
          </div>
        </div>
      </div>

      {/* 게시글 목록 */}
      <main className="mx-auto max-w-lg">
        {loading ? (
          <div className="flex justify-center py-24">
            <Loader2 className="h-7 w-7 animate-spin text-app-green2" />
          </div>
        ) : posts.length === 0 ? (
          <EmptyState
            message={activeCommunityTab === 'academy' ? '아직 작성한 소식이 없어요' : '아직 게시글이 없어요.'}
            className="py-[120px] [&>p]:text-title-md"
            action={
              canWrite ? (
                <Button onClick={() => setIsCreateDialogOpen(true)} className="gap-2 px-6">
                  <Plus className="h-4 w-4" />
                  소식 작성하기
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="divide-y divide-app-gray-100 border-b border-app-gray-100 pt-2">
            {posts.map((post) => (
              <FeedPostCard
                key={post.id}
                post={post}
                onLikeToggle={handleLikeToggle}
                onAcademyClick={(id) => navigate(`/p/academy/${id}`)}
                onCardClick={() => navigate(`/admin/community/post/${post.id}`, { state: { post } })}
              />
            ))}
          </div>
        )}
      </main>

      {/* 글쓰기 FAB (하단 탭 위) */}
      {canWrite && (
        <div className="pointer-events-none fixed inset-x-0 bottom-28 z-40">
          <div className="mx-auto flex max-w-lg justify-end px-5">
            <button
              type="button"
              aria-label="소식 작성"
              onClick={() => setIsCreateDialogOpen(true)}
              className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full bg-app-mint text-app-gray-900 shadow-[0_2px_6px_rgba(0,0,0,0.16)]"
            >
              <Plus className="h-7 w-7" />
            </button>
          </div>
        </div>
      )}

      {canWrite && academyId && (
        <CreatePostDialog
          open={isCreateDialogOpen}
          onOpenChange={setIsCreateDialogOpen}
          academyId={academyId}
          onSuccess={handlePostCreated}
        />
      )}

      <AdminBottomNavigation />
    </div>
  );
};

export default AdminCommunityPage;
