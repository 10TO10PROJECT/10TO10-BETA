import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import AppTag from "@/components/app/AppTag";
import { format } from "date-fns";
import { ko } from "date-fns/locale";

interface Post {
  id: string;
  title: string;
  content: string | null;
  category: string;
  image_url: string | null;
  created_at: string;
  academy: {
    id: string;
    name: string;
    profile_image: string | null;
  };
}

interface PostDetailDialogProps {
  post: Post | null;
  open: boolean;
  onClose: () => void;
}

type CategoryTone = "gray" | "mint" | "purple";

const categoryConfig: Record<string, { label: string; tone: CategoryTone }> = {
  notice: { label: "공지", tone: "mint" },
  news: { label: "소식", tone: "gray" },
  event: { label: "이벤트", tone: "purple" },
};

const PostDetailDialog = ({ post, open, onClose }: PostDetailDialogProps) => {
  if (!post) return null;

  const config = categoryConfig[post.category] || categoryConfig.news;
  const getImageUrls = (): string[] => {
    if (!post.image_url) return [];
    try {
      const parsed = JSON.parse(post.image_url);
      if (Array.isArray(parsed)) return parsed.filter((url) => typeof url === "string");
      return [post.image_url];
    } catch {
      return [post.image_url];
    }
  };
  const imageUrls = getImageUrls();

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto rounded-[20px] p-5">
        <DialogHeader>
          <div className="mb-3 flex items-center gap-3">
            <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-app-mint">
              {post.academy.profile_image ? (
                <img 
                  src={post.academy.profile_image} 
                  alt={post.academy.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-body-md font-semibold text-app-gray-700">
                  {post.academy.name.charAt(0)}
                </div>
              )}
            </div>
            <div className="min-w-0 text-left">
              <p className="truncate text-body-md font-semibold text-app-gray-900">{post.academy.name}</p>
              <p className="text-body-sm text-app-gray-500">
                {format(new Date(post.created_at), "yyyy년 M월 d일 HH:mm", { locale: ko })}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <AppTag tone={config.tone}>{config.label}</AppTag>
          </div>
          <DialogTitle className="text-left text-[18px] leading-[26px] tracking-[-0.4px] font-semibold text-app-gray-900">{post.title}</DialogTitle>
        </DialogHeader>
        
        {imageUrls.length > 0 && (
          <div className="overflow-hidden rounded-lg">
            <img 
              src={imageUrls[0]} 
              alt={post.title}
              className="h-auto w-full object-cover"
            />
          </div>
        )}
        
        <div className="whitespace-pre-wrap text-body-md text-app-gray-800">
          {post.content || "내용이 없습니다."}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PostDetailDialog;
