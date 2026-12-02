import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import AdminBottomNavigation from "@/components/AdminBottomNavigation";
import ImageUpload from "@/components/ImageUpload";
import AppHeader from "@/components/app/AppHeader";
import AppTag from "@/components/app/AppTag";
import EmptyState from "@/components/app/EmptyState";
import { PostListTile, PostMetaRow } from "@/components/app/community/PostListTile";
import {
  ACADEMY_FIELD_CLASS,
  ACADEMY_TEXTAREA_CLASS,
  AcademyFormSection,
  AcademySaveButton,
  AcademyTintedIcon,
} from "@/components/app/academy-seminar/AcademyUi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Bell, Megaphone, PartyPopper, Loader2 } from "lucide-react";
import editIcon from "@/assets/app/academy/seminar_edit.png";
import deleteIcon from "@/assets/app/academy/seminar_delete.png";
import { toast } from "sonner";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import { logError } from "@/lib/errorLogger";
import { postSchema, validateInput } from "@/lib/validation";

interface Post {
  id: string;
  title: string;
  content: string | null;
  image_url: string | null;
  category: string;
  created_at: string;
}

const categoryOptions = [
  { value: "notice", label: "공지", icon: Bell },
  { value: "news", label: "소식", icon: Megaphone },
  { value: "event", label: "이벤트", icon: PartyPopper },
];

const PostManagementPage = () => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [academyId, setAcademyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("news");
  const [imageUrl, setImageUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchAcademyAndPosts();
  }, []);

  const fetchAcademyAndPosts = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: academy } = await supabase
        .from("academies")
        .select("id")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (academy) {
        setAcademyId(academy.id);
        
        const { data: postsData } = await supabase
          .from("posts")
          .select("*")
          .eq("academy_id", academy.id)
          .order("created_at", { ascending: false });
        
        setPosts(postsData || []);
      }
    } catch (error) {
      logError("fetch-posts", error);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setTitle("");
    setContent("");
    setCategory("news");
    setImageUrl("");
    setEditingPost(null);
  };

  const openEditDialog = (post: Post) => {
    setEditingPost(post);
    setTitle(post.title);
    setContent(post.content || "");
    setCategory(post.category);
    setImageUrl(post.image_url || "");
    setIsDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!academyId) {
      toast.error("학원 정보를 찾을 수 없습니다");
      return;
    }

    // Validate input
    const validation = validateInput(postSchema, {
      title,
      content: content || null,
      category: category as "news" | "notice" | "event" | "review",
      image_url: imageUrl || null,
    });

    if (!validation.success) {
      toast.error((validation as { success: false; error: string }).error);
      return;
    }

    const validatedData = (validation as { success: true; data: { title: string; content?: string | null; category: string; image_url?: string | null } }).data;

    setSubmitting(true);
    try {
      if (editingPost) {
        const { error } = await supabase
          .from("posts")
          .update({
            title: validatedData.title,
            content: validatedData.content,
            category: validatedData.category,
            image_url: validatedData.image_url,
          })
          .eq("id", editingPost.id);

        if (error) throw error;
        toast.success("소식이 수정되었습니다");
      } else {
        const { error } = await supabase.from("posts").insert({
          academy_id: academyId,
          title: validatedData.title,
          content: validatedData.content,
          category: validatedData.category,
          image_url: validatedData.image_url,
        });

        if (error) throw error;
        toast.success("소식이 등록되었습니다");
      }

      setIsDialogOpen(false);
      resetForm();
      fetchAcademyAndPosts();
    } catch (error) {
      logError("save-post", error);
      toast.error("저장에 실패했습니다");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (postId: string) => {
    if (!confirm("정말 삭제하시겠습니까?")) return;

    try {
      const { error } = await supabase
        .from("posts")
        .delete()
        .eq("id", postId);

      if (error) throw error;
      toast.success("소식이 삭제되었습니다");
      fetchAcademyAndPosts();
    } catch (error) {
      logError("delete-post", error);
      toast.error("삭제에 실패했습니다");
    }
  };

  const getCategoryConfig = (cat: string) => {
    return categoryOptions.find(c => c.value === cat) || categoryOptions[1];
  };

  return (
    <div className="min-h-screen bg-app-shell pb-28">
      <AppHeader
        title="학원 소식 관리"
        showBack={false}
        showLogo
        trailing={<AppTag tone="mint" className="mr-3">소식 관리</AppTag>}
      />

      <main className="max-w-lg mx-auto">
        <div className="px-5 pb-2 pt-4">
          <Dialog open={isDialogOpen} onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) resetForm();
          }}>
            <DialogTrigger asChild>
              <Button size="lg" className="w-full gap-2">
                <Plus className="w-4 h-4" />
                새 소식
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-left text-[16px] font-bold leading-[22px] text-app-text">
                  {editingPost ? "소식 수정" : "새 소식 작성"}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-[18px]">
                <AcademyFormSection title="카테고리">
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categoryOptions.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          <div className="flex items-center gap-2">
                            <opt.icon className="w-4 h-4" />
                            {opt.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </AcademyFormSection>

                <AcademyFormSection title="제목 *" htmlFor="post-title">
                  <Input
                    id="post-title"
                    placeholder="소식 제목을 입력하세요"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className={ACADEMY_FIELD_CLASS}
                  />
                </AcademyFormSection>

                <AcademyFormSection title="내용" htmlFor="post-content">
                  <Textarea
                    id="post-content"
                    placeholder="소식 내용을 입력하세요"
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    rows={5}
                    className={ACADEMY_TEXTAREA_CLASS}
                  />
                </AcademyFormSection>

                <AcademyFormSection title="이미지">
                  <ImageUpload
                    value={imageUrl}
                    onChange={setImageUrl}
                    folder="posts"
                  />
                </AcademyFormSection>

                <AcademySaveButton
                  className="h-[52px] text-[16px] font-bold"
                  onClick={handleSubmit}
                  disabled={submitting}
                >
                  {submitting ? "저장 중..." : editingPost ? "수정 완료" : "등록하기"}
                </AcademySaveButton>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="flex justify-center py-24">
            <Loader2 className="h-7 w-7 animate-spin text-app-green2" />
          </div>
        ) : posts.length === 0 ? (
          <EmptyState
            title="등록된 소식이 없습니다"
            message="새 소식을 작성해보세요"
            className="py-[120px]"
          />
        ) : (
          <div className="divide-y divide-app-gray-100 border-b border-app-gray-100 pt-2">
            {posts.map((post) => {
              const catConfig = getCategoryConfig(post.category);
              const CatIcon = catConfig.icon;

              return (
                <PostListTile
                  key={post.id}
                  header={
                    <div className="flex items-center justify-between">
                      <AppTag className="gap-1 px-2 py-[3px] text-caption-ss font-medium text-app-gray-700">
                        <CatIcon className="h-3 w-3" />
                        {catConfig.label}
                      </AppTag>
                      <div className="-my-1.5 -mr-2 flex items-center">
                        <button
                          type="button"
                          aria-label="소식 수정"
                          className="flex h-8 w-8 items-center justify-center text-app-gray-700"
                          onClick={() => openEditDialog(post)}
                        >
                          <AcademyTintedIcon src={editIcon} size={18} />
                        </button>
                        <button
                          type="button"
                          aria-label="소식 삭제"
                          className="flex h-8 w-8 items-center justify-center text-app-error"
                          onClick={() => handleDelete(post.id)}
                        >
                          <AcademyTintedIcon src={deleteIcon} size={18} />
                        </button>
                      </div>
                    </div>
                  }
                  title={post.title}
                  titleMaxLines={1}
                  preview={post.content}
                  previewMaxLines={post.image_url ? 2 : 4}
                  meta={
                    <PostMetaRow
                      texts={[format(new Date(post.created_at), "M월 d일", { locale: ko })]}
                    />
                  }
                  thumbnail={
                    post.image_url ? (
                      <img
                        src={post.image_url}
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

      <AdminBottomNavigation />
    </div>
  );
};

export default PostManagementPage;
