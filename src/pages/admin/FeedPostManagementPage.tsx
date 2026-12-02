import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import AdminBottomNavigation from "@/components/AdminBottomNavigation";
import CreatePostDialog from "@/components/CreatePostDialog";
import AppHeader from "@/components/app/AppHeader";
import AppTag from "@/components/app/AppTag";
import EmptyState from "@/components/app/EmptyState";
import MaskIcon from "@/components/app/community/MaskIcon";
import { PostListTile, PostMetaRow } from "@/components/app/community/PostListTile";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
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
import { Loader2, Plus } from "lucide-react";
import menuIcon from "@/assets/app/common/menu.png";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { ko } from "date-fns/locale";

interface FeedPost {
  id: string;
  type: string;
  title: string;
  body: string | null;
  image_url: string | null;
  like_count: number;
  created_at: string;
  seminar_id: string | null;
}

const typeLabels: Record<string, string> = {
  notice: '공지',
  seminar: '설명회',
  event: '이벤트',
};

const MENU_ITEM_CLASS = "flex h-14 w-full items-center px-5 text-left text-title-md";

const FeedPostManagementPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [academyId, setAcademyId] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<FeedPost | null>(null);
  const [deletePostId, setDeletePostId] = useState<string | null>(null);
  const [menuPost, setMenuPost] = useState<FeedPost | null>(null);

  useEffect(() => {
    const fetchAcademyAndPosts = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        const redirect = window.location.pathname + window.location.search;
        navigate(`/auth?redirect=${encodeURIComponent(redirect)}`);
        return;
      }

      // Check if user has approved academy membership
      const { data: memberData } = await supabase
        .from("academy_members")
        .select("academy_id")
        .eq("user_id", session.user.id)
        .eq("status", "approved")
        .maybeSingle();

      let academyData = memberData?.academy_id ? { id: memberData.academy_id } : null;

      if (!academyData) {
        // Fallback: check if user is owner
        const { data: ownerData } = await supabase
          .from("academies")
          .select("id")
          .eq("owner_id", session.user.id)
          .maybeSingle();
        academyData = ownerData;
      }

      if (!academyData) {
        toast({ title: "학원 등록 필요", description: "먼저 학원을 등록해주세요", variant: "destructive" });
        navigate("/academy/setup");
        return;
      }

      setAcademyId(academyData.id);
      await fetchPosts(academyData.id);
    };

    fetchAcademyAndPosts();
  }, [navigate, toast]);

  const fetchPosts = async (academyId: string) => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("feed_posts")
        .select("*")
        .eq("academy_id", academyId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setPosts(data || []);
    } catch (error) {
      console.error("Error fetching posts:", error);
      toast({ title: "오류", description: "소식을 불러오지 못했습니다", variant: "destructive" });
    } finally {
      setLoading(false);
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
      toast({ title: "삭제 완료", description: "소식이 삭제되었습니다" });
    } catch (error) {
      console.error("Error deleting post:", error);
      toast({ title: "오류", description: "삭제에 실패했습니다", variant: "destructive" });
    } finally {
      setDeletePostId(null);
    }
  };

  const handlePostSuccess = () => {
    setIsDialogOpen(false);
    setEditingPost(null);
    if (academyId) {
      fetchPosts(academyId);
    }
    toast({ title: editingPost ? "수정 완료" : "등록 완료", description: editingPost ? "소식이 수정되었습니다" : "소식이 등록되었습니다" });
  };

  const handleEditPost = (post: FeedPost) => {
    setEditingPost(post);
    setIsDialogOpen(true);
  };

  const handleNewPost = () => {
    setEditingPost(null);
    setIsDialogOpen(true);
  };

  const getImageUrl = (imageUrl: string | null) => {
    if (!imageUrl) return null;
    try {
      const parsed = JSON.parse(imageUrl);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed[0] : imageUrl;
    } catch {
      return imageUrl;
    }
  };

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <AppHeader title="내 소식 관리" onBack={() => navigate("/admin/home")} />

      <main className="mx-auto max-w-lg">
        <div className="px-5 pb-2 pt-4">
          <Button onClick={handleNewPost} size="lg" className="w-full gap-2">
            <Plus className="h-4 w-4" />
            새 소식 작성
          </Button>
        </div>

        {loading ? (
          <div className="flex justify-center py-24">
            <Loader2 className="h-7 w-7 animate-spin text-app-green2" />
          </div>
        ) : posts.length === 0 ? (
          <EmptyState message="아직 작성한 소식이 없어요" className="py-[120px] [&>p]:text-title-md" />
        ) : (
          <div className="divide-y divide-app-gray-100 border-b border-app-gray-100 pt-2">
            {posts.map((post) => {
              const typeLabel = typeLabels[post.type] || typeLabels.notice;
              const displayImage = getImageUrl(post.image_url);

              return (
                <PostListTile
                  key={post.id}
                  header={
                    <div className="flex items-center justify-between">
                      <AppTag className="px-2 py-[3px] text-caption-ss font-medium text-app-gray-700">
                        {typeLabel}
                      </AppTag>
                      <button
                        type="button"
                        aria-label="소식 메뉴 열기"
                        onClick={() => setMenuPost(post)}
                        className="-my-1.5 -mr-2 flex h-8 w-8 items-center justify-center"
                      >
                        <MaskIcon src={menuIcon} size={16} className="bg-app-gray-500" />
                      </button>
                    </div>
                  }
                  title={post.title}
                  preview={post.body}
                  previewMaxLines={displayImage ? 2 : 4}
                  meta={
                    <PostMetaRow
                      texts={[
                        formatDistanceToNow(new Date(post.created_at), {
                          addSuffix: true,
                          locale: ko,
                        }),
                      ]}
                      likeCount={post.like_count}
                      showCommentCount={false}
                    />
                  }
                  thumbnail={
                    displayImage ? (
                      <img
                        src={displayImage}
                        alt={post.title}
                        className="h-[92px] w-[92px] rounded-lg bg-app-gray-100 object-cover"
                      />
                    ) : undefined
                  }
                />
              );
            })}
          </div>
        )}
      </main>

      {/* 소식 메뉴 (수정 / 삭제) */}
      <Drawer open={!!menuPost} onOpenChange={(open) => { if (!open) setMenuPost(null); }}>
        <DrawerContent
          overlayClassName="bg-black/50"
          className="mx-auto max-w-lg rounded-t-2xl border-0 bg-white pb-[env(safe-area-inset-bottom)] [&>div:first-child]:hidden"
        >
          <DrawerTitle className="sr-only">소식 메뉴</DrawerTitle>
          <div className="py-2">
            <button
              type="button"
              className={`${MENU_ITEM_CLASS} text-app-gray-800`}
              onClick={() => {
                if (menuPost) handleEditPost(menuPost);
                setMenuPost(null);
              }}
            >
              수정
            </button>
            <button
              type="button"
              className={`${MENU_ITEM_CLASS} text-app-error`}
              onClick={() => {
                if (menuPost) setDeletePostId(menuPost.id);
                setMenuPost(null);
              }}
            >
              삭제
            </button>
          </div>
        </DrawerContent>
      </Drawer>

      {/* Create/Edit Dialog */}
      {academyId && (
        <CreatePostDialog
          open={isDialogOpen}
          onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) setEditingPost(null);
          }}
          academyId={academyId}
          onSuccess={handlePostSuccess}
          editingPost={editingPost}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deletePostId} onOpenChange={() => setDeletePostId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>소식 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              이 소식을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.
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

      <AdminBottomNavigation />
    </div>
  );
};

export default FeedPostManagementPage;
