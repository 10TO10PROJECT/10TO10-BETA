import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useSuperAdmin } from "@/hooks/useSuperAdmin";
import AppHeader from "@/components/app/AppHeader";
import AppTag from "@/components/app/AppTag";
import EmptyState from "@/components/app/EmptyState";
import { PostListTile, PostMetaRow } from "@/components/app/community/PostListTile";
import {
  B_SUPER_DANGER_ICON_BUTTON_CLASS,
  B_SUPER_DIALOG_CONTENT_CLASS,
  B_SUPER_ICON_BUTTON_CLASS,
  BSuperAccessDenied,
  BSuperLoading,
} from "@/components/app/super/BSuperParts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import MultiImageUpload from "@/components/MultiImageUpload";
import { 
  Loader2,
  Plus,
  Calendar,
  PartyPopper,
  GraduationCap,
  Megaphone,
  Trash2,
  Edit
} from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ko } from "date-fns/locale";
import { cn } from "@/lib/utils";

const FIELD_LABEL_CLASS = "text-caption-lg font-medium text-app-text-sub";
const FIELD_HELPER_CLASS = "text-body-sm text-app-gray-500";

interface FeedPost {
  id: string;
  academy_id: string | null;
  type: string;
  title: string;
  body: string | null;
  image_url: string | null;
  created_at: string;
  author_id: string | null;
  author?: {
    user_name: string | null;
  };
  academy?: {
    id: string;
    name: string;
    profile_image: string | null;
  } | null;
}

interface AcademyOption {
  id: string;
  name: string;
  profile_image: string | null;
}

const postTypes = [
  { value: 'notice', label: '학원 소식', icon: Megaphone },
  { value: 'admission', label: '입시 정보', icon: GraduationCap },
  { value: 'seminar', label: '설명회', icon: Calendar },
  { value: 'event', label: '이벤트', icon: PartyPopper },
];

const SuperAdminCommunityPage = () => {
  const navigate = useNavigate();
  const { isSuperAdmin, loading } = useSuperAdmin();
  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingPost, setEditingPost] = useState<FeedPost | null>(null);
  const [academyOptions, setAcademyOptions] = useState<AcademyOption[]>([]);
  const [academySearch, setAcademySearch] = useState("");
  const [selectedAcademyId, setSelectedAcademyId] = useState<string>("");
  
  // Form state
  const [type, setType] = useState('notice');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && isSuperAdmin) {
      fetchInitialData();
    }
  }, [loading, isSuperAdmin]);

  const fetchInitialData = async () => {
    await Promise.all([fetchPosts(), fetchAcademies()]);
  };

  const fetchPosts = async () => {
    try {
      const { data, error } = await supabase
        .from('feed_posts')
        .select(`
          *,
          academy:academies(id, name, profile_image)
        `)
        .not('academy_id', 'is', null)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch author names
      const authorIds = [...new Set((data || []).filter(p => p.author_id).map(p => p.author_id))];
      let authorsMap: Record<string, string> = {};
      
      if (authorIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, user_name')
          .in('id', authorIds);
        
        if (profiles) {
          authorsMap = profiles.reduce((acc, p) => {
            acc[p.id] = p.user_name || '운영자';
            return acc;
          }, {} as Record<string, string>);
        }
      }

      setPosts((data || []).map(post => ({
        ...post,
        author: { user_name: post.author_id ? (authorsMap[post.author_id] || null) : null },
      })));
    } catch (error) {
      console.error('Error fetching posts:', error);
      toast.error('게시물을 불러오는데 실패했습니다');
    } finally {
      setPostsLoading(false);
    }
  };

  const fetchAcademies = async () => {
    try {
      const { data, error } = await supabase
        .from("academies")
        .select("id, name, profile_image")
        .order("name", { ascending: true });

      if (error) throw error;
      setAcademyOptions((data || []) as AcademyOption[]);
    } catch (error) {
      console.error("Error fetching academies:", error);
      toast.error("학원 목록을 불러오는데 실패했습니다");
    }
  };

  const resetForm = () => {
    setType('notice');
    setTitle('');
    setBody('');
    setImageUrls([]);
    setAcademySearch("");
    setSelectedAcademyId("");
    setEditingPost(null);
  };

  const handleOpenDialog = (post?: FeedPost) => {
    if (post) {
      setEditingPost(post);
      setType(post.type);
      setTitle(post.title);
      setBody(post.body || '');
      setSelectedAcademyId(post.academy_id || "");
      setAcademySearch("");
      if (post.image_url) {
        try {
          const parsed = JSON.parse(post.image_url);
          setImageUrls(Array.isArray(parsed) ? parsed : [post.image_url]);
        } catch {
          setImageUrls(post.image_url ? [post.image_url] : []);
        }
      } else {
        setImageUrls([]);
      }
    } else {
      resetForm();
    }
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      toast.error('제목을 입력해주세요');
      return;
    }
    if (!body.trim()) {
      toast.error("내용을 입력해주세요");
      return;
    }
    if (!selectedAcademyId) {
      toast.error("게시할 학원을 선택해주세요");
      return;
    }

    setSubmitting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) {
        toast.error('로그인이 필요합니다');
        return;
      }

      const postData = {
        type,
        title: title.trim(),
        body: body.trim() || null,
        image_url: JSON.stringify(imageUrls),
        author_id: session.user.id,
        academy_id: selectedAcademyId,
        target_regions: [],
        updated_at: new Date().toISOString(),
      };

      if (editingPost) {
        const { error } = await supabase
          .from('feed_posts')
          .update(postData)
          .eq('id', editingPost.id);

        if (error) throw error;
        toast.success('게시물이 수정되었습니다');
      } else {
        const { error } = await supabase
          .from('feed_posts')
          .insert(postData);

        if (error) throw error;
        toast.success('게시물이 등록되었습니다');
      }

      setDialogOpen(false);
      resetForm();
      fetchPosts();
    } catch (error) {
      console.error('Error saving post:', error);
      toast.error('게시물 저장에 실패했습니다');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (postId: string) => {
    if (!confirm('이 게시물을 삭제하시겠습니까?')) return;

    try {
      const { error } = await supabase
        .from('feed_posts')
        .delete()
        .eq('id', postId);

      if (error) throw error;
      toast.success('게시물이 삭제되었습니다');
      fetchPosts();
    } catch (error) {
      console.error('Error deleting post:', error);
      toast.error('게시물 삭제에 실패했습니다');
    }
  };

  const getTypeConfig = (typeValue: string) => {
    return postTypes.find(t => t.value === typeValue) || postTypes[0];
  };

  const filteredAcademies = academyOptions.filter((academy) =>
    academy.name.toLowerCase().includes(academySearch.trim().toLowerCase())
  );
  const selectedAcademy =
    academyOptions.find((academy) => academy.id === selectedAcademyId) || null;

  if (loading) {
    return <BSuperLoading />;
  }

  if (!isSuperAdmin) {
    return <BSuperAccessDenied actionLabel="돌아가기" onAction={() => navigate('/admin/home')} />;
  }

  return (
    <div className="min-h-screen bg-app-shell pb-10">
      <AppHeader title="커뮤니티 게시물 관리" onBack={() => navigate('/admin/super')} showLogo />

      <main className="mx-auto max-w-lg">
        {/* Add Button */}
        <div className="px-5 pb-2 pt-4">
          <Button onClick={() => handleOpenDialog()} size="lg" className="w-full gap-2">
            <Plus className="h-4 w-4" />
            새 게시물 등록
          </Button>
        </div>

        {/* Posts List */}
        {postsLoading ? (
          <div className="flex justify-center py-24">
            <Loader2 className="h-7 w-7 animate-spin text-app-green2" />
          </div>
        ) : posts.length === 0 ? (
          <EmptyState message="등록된 게시물이 없습니다" className="py-[120px] [&>p]:text-title-md" />
        ) : (
          <div className="divide-y divide-app-gray-100 border-b border-app-gray-100 pt-2">
            {posts.map((post) => {
              const config = getTypeConfig(post.type);
              const Icon = config.icon;
              return (
                <PostListTile
                  key={post.id}
                  header={
                    <div className="flex items-center justify-between">
                      <AppTag className="gap-1 py-[3px] text-caption-ss">
                        <Icon className="h-3 w-3 shrink-0 text-app-primary-dark" />
                        {config.label}
                      </AppTag>
                      <div className="-my-2 -mr-2 flex shrink-0 items-center">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="게시물 수정"
                          className={B_SUPER_ICON_BUTTON_CLASS}
                          onClick={() => handleOpenDialog(post)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="게시물 삭제"
                          className={B_SUPER_DANGER_ICON_BUTTON_CLASS}
                          onClick={() => handleDelete(post.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  }
                  title={post.title}
                  titleMaxLines={1}
                  meta={
                    <PostMetaRow
                      texts={[
                        post.academy?.name || "학원 정보 없음",
                        `게시자 ${post.author?.user_name || '운영자'}`,
                        format(new Date(post.created_at), 'M/d HH:mm', { locale: ko }),
                      ]}
                    />
                  }
                />
              );
            })}
          </div>
        )}
      </main>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className={cn(B_SUPER_DIALOG_CONTENT_CLASS, "max-w-md gap-0")}>
          <DialogHeader className="flex h-9 justify-center space-y-0 text-center sm:text-center">
            <DialogTitle className="text-title-md font-semibold text-app-gray-900">
              {editingPost ? '게시물 수정' : '새 게시물 등록'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-5 pt-4">
            <div className="space-y-2">
              <p className={FIELD_LABEL_CLASS}>유형 *</p>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {postTypes.map((pt) => {
                    const Icon = pt.icon;
                    return (
                      <SelectItem key={pt.value} value={pt.value}>
                        <div className="flex items-center gap-2">
                          <Icon className="h-4 w-4 text-app-gray-600" />
                          <span>{pt.label}</span>
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <p className={FIELD_LABEL_CLASS}>게시할 학원 선택 *</p>
              <Input
                placeholder="학원명 검색"
                value={academySearch}
                onChange={(e) => setAcademySearch(e.target.value)}
                className="h-11"
              />
              <Select value={selectedAcademyId} onValueChange={setSelectedAcademyId}>
                <SelectTrigger>
                  <SelectValue placeholder="학원을 선택하세요" />
                </SelectTrigger>
                <SelectContent>
                  {filteredAcademies.map((academy) => (
                    <SelectItem key={academy.id} value={academy.id}>
                      {academy.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedAcademy && (
                <div className="flex items-center gap-3 rounded-lg border border-app-gray-100 p-2.5">
                  <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-app-gray-100">
                    {selectedAcademy.profile_image ? (
                      <img
                        src={selectedAcademy.profile_image}
                        alt={selectedAcademy.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-body-md font-semibold text-app-gray-600">
                        {selectedAcademy.name.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-body-md font-medium text-app-text">{selectedAcademy.name}</p>
                    <p className={FIELD_HELPER_CLASS}>선택된 게시 학원</p>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-end justify-between">
                <p className={FIELD_LABEL_CLASS}>제목 *</p>
                <p className={FIELD_HELPER_CLASS}>{title.length}/100</p>
              </div>
              <Input
                placeholder="게시물 제목"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={100}
                className="h-11"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-end justify-between">
                <p className={FIELD_LABEL_CLASS}>내용 *</p>
                <p className={FIELD_HELPER_CLASS}>{body.length}/2000</p>
              </div>
              <Textarea
                placeholder="게시물 내용"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={4}
                maxLength={2000}
                className="h-40 resize-none py-3 leading-[21px]"
              />
            </div>

            <div className="space-y-2">
              <p className={FIELD_LABEL_CLASS}>
                이미지
                <span className="text-body-sm font-normal text-app-gray-500">{"  |  "}선택, 최대 5장</span>
              </p>
              <MultiImageUpload
                values={imageUrls}
                onChange={setImageUrls}
                folder="feed-posts"
                maxImages={5}
              />
            </div>

            <Button
              size="lg"
              className="h-14 w-full rounded-lg bg-app-main text-title-lg font-semibold hover:bg-app-main/90 disabled:bg-app-gray-100 disabled:text-app-gray-500 disabled:opacity-100"
              onClick={handleSubmit}
              disabled={submitting || !title.trim() || !body.trim() || !selectedAcademyId}
            >
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {submitting ? '저장 중...' : editingPost ? '수정' : '등록'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SuperAdminCommunityPage;
