import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useSuperAdmin } from "@/hooks/useSuperAdmin";
import AppHeader from "@/components/app/AppHeader";
import AppTag from "@/components/app/AppTag";
import EmptyState from "@/components/app/EmptyState";
import { PostListTile, PostMetaRow } from "@/components/app/community/PostListTile";
import {
  B_SUPER_DANGER_ICON_BUTTON_CLASS,
  BSuperAccessDenied,
  BSuperListSkeleton,
  BSuperLoading,
  BSuperSearchField,
  BSuperStatChip,
} from "@/components/app/super/BSuperParts";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { 
  Trash2,
  Bell,
  Calendar,
  PartyPopper,
  Building2,
  GraduationCap,
  MessageCircle,
  Users,
  type LucideIcon,
} from "lucide-react";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import { useToast } from "@/hooks/use-toast";

interface FeedPost {
  id: string;
  academy_id: string | null;
  author_id: string | null;
  type: string;
  title: string;
  body: string | null;
  like_count: number;
  created_at: string;
  academy: {
    id: string;
    name: string;
    profile_image: string | null;
  } | null;
  /** 학원 없이 작성된 글의 표시용 (profiles.user_name) */
  authorName: string | null;
}

type TypeTone = "gray" | "mint" | "open" | "waiting" | "upcoming" | "danger" | "purple";

type TypeStyle = { label: string; icon: LucideIcon; tone: TypeTone };

const typeConfig: Record<string, TypeStyle> = {
  notice: { label: '공지', icon: Bell, tone: 'upcoming' },
  seminar: { label: '설명회', icon: Calendar, tone: 'waiting' },
  event: { label: '이벤트', icon: PartyPopper, tone: 'purple' },
  admission: { label: '입시', icon: GraduationCap, tone: 'open' },
  'academy-admission': { label: '학원·입학', icon: Building2, tone: 'mint' },
  'life-parenting': { label: '육아·생활', icon: Users, tone: 'danger' },
  'free-talk': { label: '자유수다', icon: MessageCircle, tone: 'gray' },
};

const defaultTypeStyle: TypeStyle = {
  label: '게시물',
  icon: MessageCircle,
  tone: 'gray',
};

const getTypeStyle = (type: string): TypeStyle =>
  typeConfig[type] ?? defaultTypeStyle;

const COMMUNITY_TYPES = new Set([
  'admission',
  'academy-admission',
  'life-parenting',
  'free-talk',
]);

const SuperAdminPostsPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { isSuperAdmin, loading } = useSuperAdmin();
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [deletePostId, setDeletePostId] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && isSuperAdmin) {
      fetchPosts();
    }
  }, [loading, isSuperAdmin]);

  const fetchPosts = async () => {
    try {
      const { data, error } = await supabase
        .from("feed_posts")
        .select(`
          id, academy_id, author_id, type, title, body, like_count, created_at,
          academy:academies(id, name, profile_image)
        `)
        .order("created_at", { ascending: false })
        .limit(100);

      if (error) throw error;

      const rows = (data || []) as Array<{
        id: string;
        academy_id: string | null;
        author_id: string | null;
        type: string;
        title: string;
        body: string | null;
        like_count: number;
        created_at: string;
        academy:
          | { id: string; name: string; profile_image: string | null }
          | { id: string; name: string; profile_image: string | null }[]
          | null;
      }>;

      const authorIds = [
        ...new Set(
          rows
            .filter((r) => !r.academy_id && r.author_id)
            .map((r) => r.author_id as string)
        ),
      ];

      let authorsMap: Record<string, string | null> = {};
      if (authorIds.length > 0) {
        const { data: profilesData } = await supabase
          .from("profiles")
          .select("id, user_name")
          .in("id", authorIds);

        if (profilesData) {
          authorsMap = profilesData.reduce(
            (acc, profile) => {
              acc[profile.id] = profile.user_name;
              return acc;
            },
            {} as Record<string, string | null>
          );
        }
      }

      const normalized: FeedPost[] = rows.map((row) => {
        const rawAcademy = row.academy;
        const academy = Array.isArray(rawAcademy)
          ? rawAcademy[0] ?? null
          : rawAcademy;

        return {
          id: row.id,
          academy_id: row.academy_id,
          author_id: row.author_id,
          type: row.type,
          title: row.title,
          body: row.body,
          like_count: row.like_count,
          created_at: row.created_at,
          academy,
          authorName:
            row.author_id && !row.academy_id
              ? authorsMap[row.author_id] ?? null
              : null,
        };
      });

      setPosts(normalized);
    } catch (error) {
      console.error("Error fetching posts:", error);
    } finally {
      setPostsLoading(false);
    }
  };

  const handleDeletePost = async () => {
    if (!deletePostId) return;

    try {
      const { error } = await supabase
        .from("feed_posts")
        .delete()
        .eq("id", deletePostId);

      if (error) throw error;

      setPosts(prev => prev.filter(p => p.id !== deletePostId));
      toast({ title: "삭제 완료", description: "게시물이 삭제되었습니다." });
    } catch (error) {
      console.error("Error deleting post:", error);
      toast({ title: "오류", description: "삭제에 실패했습니다.", variant: "destructive" });
    } finally {
      setDeletePostId(null);
    }
  };

  const q = searchQuery.toLowerCase();
  const filteredPosts = posts.filter(
    (post) =>
      post.title.toLowerCase().includes(q) ||
      (post.academy?.name ?? "").toLowerCase().includes(q) ||
      (post.authorName ?? "").toLowerCase().includes(q)
  );

  const backPath = location.pathname.startsWith("/super")
    ? "/super/center"
    : "/admin/super";

  if (loading) {
    return <BSuperLoading />;
  }

  if (!isSuperAdmin) {
    return (
      <BSuperAccessDenied
        description="이 페이지는 슈퍼관리자만 접근할 수 있습니다."
        actionLabel="관리자 홈으로 돌아가기"
        onAction={() => navigate('/admin/home')}
      />
    );
  }

  return (
    <div className="min-h-screen bg-app-shell pb-10">
      <AppHeader title="게시물 관리" onBack={() => navigate(backPath)} showLogo />

      <main className="mx-auto max-w-lg">
        <div className="space-y-3 px-5 pb-3 pt-4">
          {/* Search */}
          <BSuperSearchField
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="게시물 또는 학원명 검색..."
          />

          {/* Stats */}
          <div className="flex flex-wrap gap-2">
            <BSuperStatChip icon={<Bell />}>
              공지 {posts.filter((p) => p.type === "notice").length}
            </BSuperStatChip>
            <BSuperStatChip icon={<Calendar />}>
              설명회 {posts.filter((p) => p.type === "seminar").length}
            </BSuperStatChip>
            <BSuperStatChip icon={<PartyPopper />}>
              이벤트 {posts.filter((p) => p.type === "event").length}
            </BSuperStatChip>
            <BSuperStatChip icon={<MessageCircle />}>
              커뮤니티{" "}
              {posts.filter((p) => COMMUNITY_TYPES.has(p.type)).length}
            </BSuperStatChip>
          </div>
        </div>

        {/* Posts List */}
        {postsLoading ? (
          <BSuperListSkeleton />
        ) : filteredPosts.length === 0 ? (
          <EmptyState message="게시물이 없습니다" className="py-[120px] [&>p]:text-title-md" />
        ) : (
          <div className="divide-y divide-app-gray-100 border-y border-app-gray-100">
            {filteredPosts.map((post) => {
              const config = getTypeStyle(post.type);
              const TypeIcon = config.icon;
              const sourceLabel =
                post.academy?.name ??
                post.authorName ??
                (post.academy_id == null ? "커뮤니티" : "학원 정보 없음");
              
              return (
                <PostListTile
                  key={post.id}
                  header={
                    <div className="flex items-center justify-between">
                      <AppTag tone={config.tone} className="gap-1 py-[3px] text-caption-ss">
                        <TypeIcon className="h-3 w-3" />
                        {config.label}
                      </AppTag>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label="게시물 삭제"
                        className={`-my-2 -mr-2 shrink-0 ${B_SUPER_DANGER_ICON_BUTTON_CLASS}`}
                        onClick={() => setDeletePostId(post.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  }
                  title={post.title}
                  titleMaxLines={1}
                  meta={
                    <PostMetaRow
                      texts={[
                        sourceLabel,
                        format(new Date(post.created_at), "M/d HH:mm", { locale: ko }),
                      ]}
                      likeCount={post.like_count}
                      showCommentCount={false}
                    />
                  }
                />
              );
            })}
          </div>
        )}
      </main>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deletePostId} onOpenChange={() => setDeletePostId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>게시물 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              이 게시물을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeletePost} className="bg-app-error-bg text-app-error">
              삭제
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default SuperAdminPostsPage;
